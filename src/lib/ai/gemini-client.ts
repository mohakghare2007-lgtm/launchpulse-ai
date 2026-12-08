import { GoogleGenAI } from "@google/genai";

export interface GeminiCallOutcome<T> {
  data: T | null;
  modelUsed?: string;
  reason: string;
}

let cachedWorkingModel: string | null = null;

/**
 * Instantiates the official Google GenAI SDK client when GEMINI_API_KEY is configured.
 */
export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

/**
 * Strips any API key substrings and normalizes SDK errors into safe, bounded tags.
 */
export function sanitizeErrorReason(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown error");
  const safe = raw.replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED_KEY]");
  if (/API_KEY_INVALID|API key not valid/i.test(safe)) return "API_KEY_INVALID";
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(safe)) return "QUOTA_EXCEEDED";
  if (/403|PERMISSION_DENIED/i.test(safe)) return "PERMISSION_DENIED";
  if (/404|NOT_FOUND/i.test(safe)) return "MODEL_NOT_FOUND";
  return safe.slice(0, 80);
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function withTimeout<R>(promise: Promise<R>, ms = 12000): Promise<R> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("TIMEOUT")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function discoverCandidateModels(client: GoogleGenAI): Promise<string[]> {
  const discovered: string[] = [];
  try {
    const pager = await client.models.list({ config: { pageSize: 50 } });
    for await (const model of pager) {
      const id = (model.name ?? "").replace(/^models\//, "");
      const actions = model.supportedActions ?? [];
      const isGen = actions.length === 0 || actions.includes("generateContent");
      const isTextGemini =
        id.includes("gemini") &&
        !/embedding|imagen|veo|tts|audio|robotics|computer-use|aqa/i.test(id);
      if (id && isGen && isTextGemini) {
        discovered.push(id);
      }
    }
  } catch {
    // Ignore discovery failure; static candidates remain
  }
  return discovered.sort((a, b) => {
    const aFlash = a.includes("flash") ? 0 : 1;
    const bFlash = b.includes("flash") ? 0 : 1;
    return aFlash - bFlash;
  });
}

/**
 * Executes a structured JSON Gemini generation with bounded timeout and transient 503 retry.
 */
export async function callGeminiJson<T>(
  client: GoogleGenAI,
  prompt: string,
  temperature: number
): Promise<GeminiCallOutcome<T>> {
  const staticCandidates = [
    ...(cachedWorkingModel ? [cachedWorkingModel] : []),
    "gemini-flash-lite-latest",
    "gemini-2.0-flash",
    "gemini-flash-latest",
    "gemini-2.0-flash-lite",
  ];
  const tried = new Set<string>();
  const errors: string[] = [];

  const tryModel = async (model: string): Promise<GeminiCallOutcome<T> | null> => {
    if (tried.has(model)) return null;
    tried.add(model);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await withTimeout(
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              temperature,
            },
          }),
          12000
        );
        const rawText = response.text?.trim() ?? "";
        if (!rawText) {
          errors.push(`${model}:EMPTY`);
          return null;
        }
        cachedWorkingModel = model;
        return {
          data: JSON.parse(extractJsonObject(rawText)) as T,
          modelUsed: model,
          reason: `Live ${model}`,
        };
      } catch (err) {
        const reason = sanitizeErrorReason(err);
        errors.push(`${model}:${reason}`);
        if (attempt === 0 && /503|high demand|UNAVAILABLE/i.test(reason)) {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        return null;
      }
    }
    return null;
  };

  for (const model of staticCandidates) {
    const ok = await tryModel(model);
    if (ok) return ok;
  }

  const dynamicModels = await discoverCandidateModels(client);
  for (const model of dynamicModels.slice(0, 2)) {
    const ok = await tryModel(model);
    if (ok) return ok;
  }

  return {
    data: null,
    reason: errors.slice(0, 3).join(" | ").slice(0, 180) || "GEMINI_UNAVAILABLE",
  };
}

/**
 * Executes a plain-text Gemini generation for conversational and CFO advisor replies.
 */
export async function callGeminiText(
  client: GoogleGenAI,
  prompt: string,
  temperature = 0.4,
  maxOutputTokens = 240
): Promise<{ text: string | null; reason: string }> {
  const candidates = [
    ...(cachedWorkingModel ? [cachedWorkingModel] : []),
    "gemini-flash-lite-latest",
    "gemini-2.0-flash",
    "gemini-flash-latest",
  ];
  const seen = new Set<string>();
  const errors: string[] = [];

  for (const model of candidates) {
    if (seen.has(model)) continue;
    seen.add(model);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await withTimeout(
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              temperature,
              maxOutputTokens,
            },
          }),
          10000
        );
        const text = response.text?.trim() ?? "";
        if (text) {
          cachedWorkingModel = model;
          return { text, reason: `Live ${model}` };
        }
        errors.push(`${model}:EMPTY`);
        break;
      } catch (err) {
        const reason = sanitizeErrorReason(err);
        errors.push(`${model}:${reason}`);
        if (attempt === 0 && /503|high demand|QUOTA/i.test(reason)) {
          await new Promise((r) => setTimeout(r, 250));
          continue;
        }
        break;
      }
    }
  }

  return {
    text: null,
    reason: errors.slice(0, 3).join(" | ").slice(0, 180) || "GEMINI_UNAVAILABLE",
  };
}

/**
 * Health check probe verifying whether Google Gemini is configured and reachable.
 */
export async function probeGeminiHealth(): Promise<{
  configured: boolean;
  reachable: boolean;
  detail: string;
}> {
  const client = getGeminiClient();
  if (!client) {
    return { configured: false, reachable: false, detail: "GEMINI_API_KEY missing" };
  }
  const outcome = await callGeminiJson<{ ok?: boolean }>(
    client,
    'Return ONLY JSON: {"ok": true}',
    0
  );
  return {
    configured: true,
    reachable: Boolean(outcome.data?.ok),
    detail: outcome.reason,
  };
}
