import { GoogleGenAI } from "@google/genai";
import type { DecisionReport } from "./decision-engine.ts";
import type { SurvivalReport } from "./survival-engine.ts";
import type { DayPlanItem, GeneratedStrategy } from "./utm.ts";
import {
  sanitizeUserText,
  type CritiqueRequestInput,
  type FounderProfileInput,
} from "./validation.ts";

export interface CritiqueBreakdown {
  hookStrength: number; // 0-25
  clarity: number; // 0-25
  personaFit: number; // 0-25
  ctaPower: number; // 0-25
}

export interface CritiqueResult {
  engineMode: "GEMINI_LIVE" | "DETERMINISTIC_FALLBACK";
  engineReason?: string;
  totalScore: number; // 0-100
  breakdown: CritiqueBreakdown;
  issuesDetected: string[];
  strengths: string[];
  rewrittenCopy: string;
  whyItWorksBetter: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

function sanitizeErrorReason(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown error");
  // Redact any Google API key pattern if ever present in an error string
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

interface GeminiCallOutcome<T> {
  data: T | null;
  modelUsed?: string;
  reason: string;
}

let cachedWorkingModel: string | null = null;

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
  // Prefer flash models first for speed
  return discovered.sort((a, b) => {
    const aFlash = a.includes("flash") ? 0 : 1;
    const bFlash = b.includes("flash") ? 0 : 1;
    return aFlash - bFlash;
  });
}

async function callGeminiJson<T>(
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

  const withTimeout = async <R,>(promise: Promise<R>, ms = 12000): Promise<R> => {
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
  };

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

  // Fallback: try at most 2 discovered models to keep tail latency tightly bounded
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

async function callGeminiText(
  client: GoogleGenAI,
  prompt: string,
  temperature = 0.4,
  maxOutputTokens = 240
): Promise<{ text: string | null; reason: string }> {
  const candidates = [
    ...(cachedWorkingModel ? [cachedWorkingModel] : []),
    "gemini-flash-lite-latest",
    "gemini-flash-latest",
    "gemini-2.5-flash",
  ];
  const seen = new Set<string>();
  const errors: string[] = [];

  for (const model of candidates) {
    if (seen.has(model)) continue;
    seen.add(model);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: prompt,
          config: {
            temperature,
            maxOutputTokens,
          },
        });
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
        // Retry once only on transient 503/quota spikes, then move to next model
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

export function buildFallbackStrategy(
  profile: FounderProfileInput,
  report: DecisionReport,
  reason = "Deterministic Rule Engine"
): GeneratedStrategy {
  const activeChannels = report.channelAllocations.filter((c) => c.sharePct > 0);
  const top1 = activeChannels[0]?.name ?? "Instagram Reels & YT Shorts";
  const top2 = activeChannels[1]?.name ?? "WhatsApp Loops & Referrals";
  const top3 = activeChannels[2]?.name ?? top1;
  const priceStr = `₹${profile.productPrice.toLocaleString("en-IN")}`;
  const target = profile.targetAudience;

  const calendar: DayPlanItem[] = [
    {
      day: 1,
      channel: top1,
      format: "Problem-First Hook Video / Post",
      hook: `Stop overpaying or wasting hours — here is how ${target} fix it in 60 seconds.`,
      body: `Built ${profile.startupName} after seeing ${target} struggle daily. ${profile.tagline}. Starting at ${priceStr} with zero lock-in.`,
      cta: `Comment "START" or tap the tracked link to try ${profile.startupName} today.`,
      bestTimeIst: "7:30 PM IST",
      kpiToTrack: "Profile Click-Through Rate (> 2.5%)",
    },
    {
      day: 2,
      channel: top2,
      format: "Founder Validation / Warm Outreach",
      hook: `Quick question for ${target}: what takes the longest in your workflow right now?`,
      body: `We opened 15 early-bird spots for ${profile.startupName} (${priceStr}) — focused specifically on ${profile.tagline}.`,
      cta: `Reply "YES" for a 2-minute live walkthrough link.`,
      bestTimeIst: "11:00 AM IST",
      kpiToTrack: "Reply Rate (> 18%)",
    },
    {
      day: 3,
      channel: top3,
      format: "Behind-the-Scenes Build Proof",
      hook: `How we engineered ${profile.startupName} to beat slow legacy alternatives.`,
      body: `Instead of generic fluff, here is a live screen walkthrough showing how ${profile.startupName} solves the exact pain for ${target}.`,
      cta: `Test the live link in bio — valid while this week's batch is open.`,
      bestTimeIst: "6:30 PM IST",
      kpiToTrack: "Saves & Shares",
    },
    {
      day: 4,
      channel: top1,
      format: "Myth vs. Reality Carousel / Reel",
      hook: `3 costly mistakes ${target} make before trying ${profile.startupName}.`,
      body: `Mistake #1: Guessing instead of measuring results. Mistake #2: Overpaying middlemen. Here is how ${profile.startupName} simplifies everything at ${priceStr}.`,
      cta: `Save this checklist & DM us "PLAN" for your setup.`,
      bestTimeIst: "8:00 PM IST",
      kpiToTrack: "Saves per Impression",
    },
    {
      day: 5,
      channel: top2,
      format: "Social Proof & Referral Push",
      hook: `Why early users in ${target} are switching to ${profile.startupName}.`,
      body: `Real feedback from our first customers + a referral perk: bring 1 peer and unlock an exclusive starter bonus on ${profile.startupName}.`,
      cta: `Forward this message to 1 friend who needs this.`,
      bestTimeIst: "5:00 PM IST",
      kpiToTrack: "Referred Leads / CAC <= ₹" + report.unitEconomics.maxAffordableCac,
    },
    {
      day: 6,
      channel: top3,
      format: "Objection-Busting FAQ Post",
      hook: `"Is ${profile.startupName} actually worth ${priceStr}?" — Let's do the math.`,
      body: `Break-even math + step-by-step onboarding guarantee so ${target} know exactly what happens in the first 48 hours.`,
      cta: `Book or order via the tracked UTM link before Sunday midnight.`,
      bestTimeIst: "12:30 PM IST",
      kpiToTrack: "Lead-to-Customer Close Rate",
    },
    {
      day: 7,
      channel: top1,
      format: "Weekly Offer Recap & Urgency",
      hook: `Last 12 hours for ${profile.startupName}'s launch-week starter batch.`,
      body: `Recap of everything ${profile.startupName} delivers (${profile.tagline}) — tailored directly for ${target}.`,
      cta: `Claim your spot using the link below before prices reset.`,
      bestTimeIst: "7:00 PM IST",
      kpiToTrack: "Net Orders vs. Break-Even (" + report.unitEconomics.breakEvenOrders + ")",
    },
  ];

  return {
    engineMode: "DETERMINISTIC_FALLBACK",
    engineReason: reason,
    positioningStatement: `${profile.startupName} helps ${profile.targetAudience} solve their core bottleneck through ${profile.tagline} — priced cleanly at ${priceStr} with a disciplined max CAC ceiling of ₹${report.unitEconomics.maxAffordableCac}.`,
    primaryAngle: `Focus 100% on ${top1} (${activeChannels[0]?.sharePct ?? 40}%) + ${top2} (${activeChannels[1]?.sharePct ?? 25}%), prioritizing: ${report.funnelDiagnosis.headline}.`,
    abHeadlines: [
      `${profile.startupName}: Built specifically for ${profile.targetAudience} — start at ${priceStr}.`,
      `Tired of slow workarounds? Try ${profile.startupName} (${profile.tagline.slice(0, 70)}).`,
      `How ${profile.targetAudience} get faster results without agency costs.`,
    ],
    sevenDayCalendar: calendar,
    quickWins48h: [
      `Set up UTM-tagged links pointing to ${profile.websiteUrl || "your landing/WhatsApp form"} so every click from ${top1} is measurable.`,
      `Keep acquisition cost strictly below ₹${report.unitEconomics.maxAffordableCac} per customer (break-even target: ${report.unitEconomics.breakEvenOrders} orders/month).`,
      report.funnelDiagnosis.actionDirective,
    ],
  };
}

export async function generateContextAwareStrategy(
  profile: FounderProfileInput,
  report: DecisionReport
): Promise<GeneratedStrategy> {
  const client = getGeminiClient();
  if (!client) {
    return buildFallbackStrategy(profile, report, "GEMINI_API_KEY not set");
  }

  const safeStartup = sanitizeUserText(profile.startupName, 80);
  const safeTagline = sanitizeUserText(profile.tagline, 220);
  const safeAudience = sanitizeUserText(profile.targetAudience, 160);
  const activeChannelList = report.channelAllocations
    .filter((c) => c.sharePct > 0)
    .map((c) => `${c.name} (${c.sharePct}%, ₹${c.monthlySpend}/mo)`)
    .join("; ");

  const prompt = `You are a sharp Startup CMO & Unit-Economics Strategist.
Generate a concrete, non-generic 7-day go-to-market execution plan strictly grounded in the computed financial constraints below.

STARTUP PROFILE:
- Name: ${safeStartup}
- Offer: ${safeTagline}
- Business Model: ${profile.businessModel}
- Stage: ${profile.stage}
- Primary Goal: ${profile.primaryGoal}
- Target Audience: ${safeAudience}
- Price: ₹${profile.productPrice} | Margin: ${profile.grossMarginPct}%
- Max Affordable CAC (3:1 Guardrail): ₹${report.unitEconomics.maxAffordableCac}
- Break-even Orders Needed: ${report.unitEconomics.breakEvenOrders}
- Funnel Bottleneck: ${report.funnelDiagnosis.headline}
- Rule Directive: ${report.funnelDiagnosis.actionDirective}
- Allowed Channels & Weights: ${activeChannelList}

Return ONLY valid JSON matching this exact shape:
{
  "positioningStatement": "1-2 sentences",
  "primaryAngle": "1 sentence explaining the strategic focus",
  "abHeadlines": ["headline A", "headline B", "headline C"],
  "quickWins48h": ["action 1", "action 2", "action 3"],
  "sevenDayCalendar": [
    {
      "day": 1,
      "channel": "must come from Allowed Channels",
      "format": "Reel / Carousel / Text Post / WhatsApp Script / DM",
      "hook": "attention-grabbing first line",
      "body": "specific 2-3 sentence ready-to-post draft",
      "cta": "clear single call to action",
      "bestTimeIst": "e.g. 7:30 PM IST",
      "kpiToTrack": "exact metric"
    }
  ]
}
Ensure sevenDayCalendar has exactly 7 items (day 1 through 7).`;

  const outcome = await callGeminiJson<Omit<GeneratedStrategy, "engineMode">>(
    client,
    prompt,
    0.65
  );
  const parsed = outcome.data;

  if (
    !parsed ||
    !parsed.positioningStatement ||
    !Array.isArray(parsed.sevenDayCalendar) ||
    parsed.sevenDayCalendar.length < 5
  ) {
    return buildFallbackStrategy(profile, report, outcome.reason);
  }

  return {
    engineMode: "GEMINI_LIVE",
    engineReason: outcome.reason,
    positioningStatement: parsed.positioningStatement,
    primaryAngle: parsed.primaryAngle || report.priorityFocus,
    abHeadlines: Array.isArray(parsed.abHeadlines) ? parsed.abHeadlines.slice(0, 3) : [],
    quickWins48h: Array.isArray(parsed.quickWins48h) ? parsed.quickWins48h.slice(0, 3) : [],
    sevenDayCalendar: parsed.sevenDayCalendar.slice(0, 7).map((item, index) => ({
      day: item.day ?? index + 1,
      channel: item.channel || activeChannelList.split(";")[0],
      format: item.format || "Post",
      hook: item.hook || "",
      body: item.body || "",
      cta: item.cta || "",
      bestTimeIst: item.bestTimeIst || "7:00 PM IST",
      kpiToTrack: item.kpiToTrack || "Click-through rate",
    })),
  };
}

export function buildFallbackCritique(
  input: CritiqueRequestInput,
  report: DecisionReport,
  reason = "Heuristic + Rule Scorer"
): CritiqueResult {
  const copy = input.draftCopy.trim();
  const firstLine = copy.split(/\n|[.!?]/)[0]?.trim() ?? "";
  const lower = copy.toLowerCase();

  const hasNumberOrProof = /\d+|%|₹|\$|free|save|minute|hour|day/i.test(copy);
  const hasCta = /(dm|comment|reply|click|tap|link|book|try|claim|order|visit|sign up|join)/i.test(
    lower
  );
  const hasQuestionOrHook = firstLine.includes("?") || firstLine.length <= 75;
  const mentionsAudienceHint = input.profile.targetAudience
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .some((w) => lower.includes(w));

  const hookStrength = Math.min(25, (hasQuestionOrHook ? 14 : 8) + (hasNumberOrProof ? 8 : 3));
  const clarity = Math.min(25, copy.length >= 40 && copy.length <= 420 ? 20 : 13);
  const personaFit = Math.min(25, mentionsAudienceHint ? 21 : 12);
  const ctaPower = Math.min(25, hasCta ? 21 : 8);
  const totalScore = hookStrength + clarity + personaFit + ctaPower;

  const issues: string[] = [];
  const strengths: string[] = [];

  if (!hasNumberOrProof) {
    issues.push("Missing concrete proof, timeframe, or pricing anchor (numbers boost trust).");
  } else {
    strengths.push("Includes concrete numbers or specific outcome cues.");
  }
  if (!hasCta) {
    issues.push("No clear Call-To-Action — readers won't know what single step to take next.");
  } else {
    strengths.push("Contains an actionable Call-To-Action.");
  }
  if (!mentionsAudienceHint) {
    issues.push(
      `Doesn't directly call out your buyer persona (${input.profile.targetAudience.slice(0, 60)}).`
    );
  } else {
    strengths.push("Directly addresses the target buyer context.");
  }
  if (firstLine.length > 85) {
    issues.push("Opening hook is too long (> 85 chars) — mobile feeds truncate after ~2 lines.");
  } else {
    strengths.push("Concise opening line suited for mobile feed previews.");
  }

  const rewrittenCopy =
    `Attention ${input.profile.targetAudience}: tired of the old workaround?\n\n` +
    `${input.profile.startupName} delivers ${input.profile.tagline} — starting at ₹${input.profile.productPrice.toLocaleString("en-IN")}.\n\n` +
    `Designed to beat ${report.funnelDiagnosis.bottleneck === "OFFER_CONVERSION_TRUST" ? "buyer skepticism with fast proof" : "wasted time"}.\n\n` +
    `👉 Tap our link or reply "DEMO" on ${input.channel} to get started today.`;

  return {
    engineMode: "DETERMINISTIC_FALLBACK",
    engineReason: reason,
    totalScore,
    breakdown: {
      hookStrength,
      clarity,
      personaFit,
      ctaPower,
    },
    issuesDetected: issues.length > 0 ? issues : ["Minor polish possible on urgency and specificity."],
    strengths: strengths.length > 0 ? strengths : ["Clear product intent."],
    rewrittenCopy,
    whyItWorksBetter: `Targets "${input.profile.targetAudience}" in line 1, anchors value at ₹${input.profile.productPrice}, and uses one unambiguous CTA tailored for ${input.channel}.`,
  };
}

export async function critiqueAndRewriteCopy(
  input: CritiqueRequestInput,
  report: DecisionReport
): Promise<CritiqueResult> {
  const client = getGeminiClient();
  if (!client) {
    return buildFallbackCritique(input, report, "GEMINI_API_KEY not set");
  }

  const safeCopy = sanitizeUserText(input.draftCopy, 2000);
  const prompt = `You are a Conversion Copywriter evaluating a startup founder's draft marketing copy.

CONTEXT:
- Startup: ${sanitizeUserText(input.profile.startupName, 80)} (${sanitizeUserText(input.profile.tagline, 200)})
- Target Buyer: ${sanitizeUserText(input.profile.targetAudience, 160)}
- Channel: ${input.channel}
- Price: ₹${input.profile.productPrice}
- Funnel Bottleneck: ${report.funnelDiagnosis.headline}

DRAFT COPY TO EVALUATE:
"""
${safeCopy}
"""

Score honestly (do NOT inflate scores for weak drafts) and return ONLY valid JSON:
{
  "breakdown": {
    "hookStrength": 0-25,
    "clarity": 0-25,
    "personaFit": 0-25,
    "ctaPower": 0-25
  },
  "issuesDetected": ["specific flaw 1", "specific flaw 2"],
  "strengths": ["strength 1"],
  "rewrittenCopy": "complete high-converting rewrite ready for ${input.channel}",
  "whyItWorksBetter": "1-2 sentence explanation"
}`;

  const outcome = await callGeminiJson<{
    breakdown?: Partial<CritiqueBreakdown>;
    issuesDetected?: string[];
    strengths?: string[];
    rewrittenCopy?: string;
    whyItWorksBetter?: string;
  }>(client, prompt, 0.45);
  const parsed = outcome.data;

  if (!parsed || !parsed.rewrittenCopy) {
    return buildFallbackCritique(input, report, outcome.reason);
  }

  const clamp25 = (n: unknown) =>
    Math.max(0, Math.min(25, Math.round(Number(n ?? 12) || 12)));

  const breakdown: CritiqueBreakdown = {
    hookStrength: clamp25(parsed.breakdown?.hookStrength),
    clarity: clamp25(parsed.breakdown?.clarity),
    personaFit: clamp25(parsed.breakdown?.personaFit),
    ctaPower: clamp25(parsed.breakdown?.ctaPower),
  };
  const totalScore =
    breakdown.hookStrength +
    breakdown.clarity +
    breakdown.personaFit +
    breakdown.ctaPower;

  return {
    engineMode: "GEMINI_LIVE",
    engineReason: outcome.reason,
    totalScore,
    breakdown,
    issuesDetected: Array.isArray(parsed.issuesDetected) ? parsed.issuesDetected.slice(0, 4) : [],
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 3) : [],
    rewrittenCopy: parsed.rewrittenCopy,
    whyItWorksBetter: parsed.whyItWorksBetter || "Sharper hook, persona targeting, and explicit CTA.",
  };
}

export interface ChatReply {
  engineMode: "GEMINI_LIVE" | "DETERMINISTIC_FALLBACK";
  engineReason: string;
  answer: string;
}

function isShortPrompt(q: string): boolean {
  return /\b(in short|short|brief|briefly|1 line|one line|two lines|tldr|tl;dr|quick|summarize|summary)\b/i.test(
    q
  );
}

function makeConcise(text: string, shortMode: boolean): string {
  if (!shortMode) return text;
  const firstSentence = text.split(/(?<=[.!?])\s+/)[0]?.trim() ?? text;
  if (firstSentence.length <= 180) return firstSentence;
  return firstSentence.slice(0, 177).trimEnd() + "...";
}

export function buildFallbackChatReply(
  question: string,
  profile?: FounderProfileInput,
  report?: DecisionReport,
  reason = "Built-in Knowledge Assistant"
): ChatReply {
  const q = question.trim().toLowerCase();
  const shortMode = isShortPrompt(q);
  const startupCtx =
    profile && report
      ? `For ${profile.startupName} (Budget ₹${profile.monthlyBudget.toLocaleString("en-IN")}/mo, Max Safe CAC ₹${report.unitEconomics.maxAffordableCac}, Readiness ${report.readinessScore}/100): `
      : "";

  const replyWith = (fullText: string, shortText?: string): ChatReply => ({
    engineMode: "DETERMINISTIC_FALLBACK",
    engineReason: reason,
    answer: shortMode ? (shortText ?? makeConcise(fullText, true)) : fullText,
  });

  if (/^(hi|hello|hey|hii+|good (morning|afternoon|evening)|namaste)\b[!.? ]*$/i.test(q)) {
    return replyWith(
      `Hi! I'm PulseBot, your LaunchPulse AI growth & survival assistant. Tell me any question about ${profile?.startupName ?? "your startup"}, marketing metrics, or our tabs!`,
      "Hi! I'm PulseBot — how can I help with your startup today?"
    );
  }

  if (/^(thanks|thank you|thx|ok|okay|cool|nice|great)\b[!.? ]*$/i.test(q)) {
    return replyWith("You're welcome! Let me know anytime if you need help.");
  }

  if (/\b(who are you|your name|what are you)\b/i.test(q)) {
    return replyWith(
      "I'm PulseBot, LaunchPulse AI's built-in business growth, survival, and GTM assistant."
    );
  }

  if (/\b(runway|burn|survival|cash|bank|fail|risk|forecast|3, 6|6 and 12)\b/i.test(q)) {
    return replyWith(
      "The Startup Survival Predictor tab calculates your net monthly burn rate, break-even revenue, 3/6/12-month cash runway across Best, Normal, and Worst cases, and surfaces recovery actions before you run out of cash.",
      "It projects 3, 6, and 12-month cash runway across Best, Normal, and Worst cases and flags burn-rate risks."
    );
  }

  if (/\b(competitor|compare|benchmark|field|industry|rival)\b/i.test(q)) {
    return replyWith(
      "The Competitor Growth Benchmark inside Survival & Benchmarks compares your Visit-to-Lead %, Close Rate, Blended CAC, Margin, and LTV:CAC ratio directly against top competitors in your exact industry vertical.",
      "It benchmarks your conversion rate, CAC, margin, and LTV:CAC against top competitors in your field."
    );
  }

  if (/\b(cac|ltv|3:1|unit economics|margin|break[- ]?even)\b/i.test(q)) {
    const details =
      report && profile
        ? `For ${profile.startupName}, Max Safe CAC (LTV/3) is ₹${report.unitEconomics.maxAffordableCac}, Annual LTV is ₹${report.unitEconomics.annualLtv}, and Break-Even Orders is ${report.unitEconomics.breakEvenOrders}/month.`
        : "Max Safe CAC = (Price × Margin % × Repeat Orders/Yr) / 3 to maintain a 3:1 LTV:CAC ratio.";
    return replyWith(
      `${startupCtx}${details} Break-even orders show monthly sales needed to cover your spend.`,
      details
    );
  }

  if (/\b(block|paid ads?|8000|8,000|guardrail|rule|prelaunch|pre-launch|budget)\b/i.test(q)) {
    const triggered =
      report && report.guardrailsTriggered.length > 0
        ? `Active guardrails: ${report.guardrailsTriggered.map((g) => `${g.code} (${g.title})`).join("; ")}.`
        : "Paid ads are blocked below ₹8,000/mo (RULE_MIN_PAID_BUDGET) or in Pre-Launch (RULE_PRELAUNCH_NO_ADS) so small capital goes to high-ROI organic channels.";
    return replyWith(`${startupCtx}${triggered}`, triggered);
  }

  if (/\b(funnel|bottleneck|conversion|lead|visitor|close|leak|readiness)\b/i.test(q)) {
    const diag = report
      ? `Your funnel is ${report.funnelDiagnosis.visitToLeadPct}% Visit-to-Lead and ${report.funnelDiagnosis.leadToCustomerPct}% Lead-to-Close (${report.funnelDiagnosis.headline}).`
      : "LaunchPulse AI flags Visit-to-Lead <3% as an Offer Trust leak and Lead-to-Close <15% as a Sales Follow-Up leak.";
    return replyWith(
      `${startupCtx}${diag} ${report?.funnelDiagnosis.actionDirective ?? ""}`.trim(),
      diag
    );
  }

  if (/\b(utm|track|link|simulator|what[- ]?if|roi|export|csv|markdown)\b/i.test(q)) {
    return replyWith(
      "UTM parameters (source, medium, campaign, content) track which channel drove real sales. Use 'ROI Simulator & UTM' to test conversion lifts and generate tracked links, or export your calendar as Markdown/CSV.",
      "UTM links track which social channel brings sales; build them in the 'ROI Simulator & UTM' tab."
    );
  }

  if (/\b(grow|growth|help|sales|customer|client|scale|startup|business|marketing|promote|strategy|start)\b/i.test(q)) {
    if (profile && report) {
      const top1 = report.channelAllocations[0];
      const top2 = report.channelAllocations[1];
      return replyWith(
        `Yes — LaunchPulse AI grows ${profile.startupName} by focusing on ${top1?.name} (${top1?.sharePct}%) and ${top2?.name} (${top2?.sharePct}%), keeping CAC under ₹${report.unitEconomics.maxAffordableCac}, tracking cash runway in Survival Predictor, and executing the 7-Day Plan.`,
        `Yes — focus ${top1?.sharePct}% on ${top1?.name}, keep CAC under ₹${report.unitEconomics.maxAffordableCac}, and follow your 7-Day Plan.`
      );
    }
    return replyWith(
      "Yes! LaunchPulse AI helps grow your business using safe CAC guardrails, funnel diagnostics, survival runway forecasts, competitor benchmarks, a 7-day plan, and a copy scorer.",
      "Yes — it pairs safe CAC math, competitor benchmarks, and Gemini campaigns to grow sustainably."
    );
  }

  if (/\b(score|scorer|copy|pitch|caption|ad|rewrite|tab|how|what does|launchpulse|pulsebot|overview)\b/i.test(q)) {
    return replyWith(
      "LaunchPulse AI includes Overview, Business & Funnel Inputs, Rule-Engine & Channel Allocation, Survival & Competitor Benchmarks, 7-Day Execution Plan, Ad / Pitch Scorer, and ROI Simulator & UTM Builder.",
      "It turns your startup metrics into channel guardrails, 3/6/12-month survival forecasts, competitor benchmarks, and a 7-day GTM plan."
    );
  }

  return replyWith(
    `I'm PulseBot, here to help with ${profile?.startupName ?? "your startup"} — feel free to ask any general business question, financial metric, or website feature!`,
    "I'm PulseBot — ask anything about your startup, marketing, runway, or this site!"
  );
}

export async function answerFounderQuestion(
  question: string,
  profile?: FounderProfileInput,
  report?: DecisionReport
): Promise<ChatReply> {
  const cleanQuestion = sanitizeUserText(question, 600);
  const shortMode = isShortPrompt(cleanQuestion);
  const client = getGeminiClient();
  if (!client) {
    return buildFallbackChatReply(cleanQuestion, profile, report, "GEMINI_API_KEY not set");
  }

  const contextBlock =
    profile && report
      ? `ACTIVE STARTUP CONTEXT ON SCREEN:
- Startup: ${sanitizeUserText(profile.startupName, 80)} (${profile.businessModel}, ${profile.stage})
- Offer: ${sanitizeUserText(profile.tagline, 200)}
- Target Audience: ${sanitizeUserText(profile.targetAudience, 160)}
- Monthly Budget: ₹${profile.monthlyBudget} | Price: ₹${profile.productPrice} | Margin: ${profile.grossMarginPct}%
- GTM Readiness Score: ${report.readinessScore}/100 (${report.unitEconomics.healthStatus})
- Gross Profit/Order: ₹${report.unitEconomics.grossProfitPerOrder} | Annual LTV: ₹${report.unitEconomics.annualLtv} | Max Safe CAC (3:1): ₹${report.unitEconomics.maxAffordableCac} | Blended CAC: ₹${report.unitEconomics.estimatedBlendedCac} | Break-Even Orders: ${report.unitEconomics.breakEvenOrders}/mo
- Funnel: ${report.funnelDiagnosis.visitToLeadPct}% Visit-to-Lead, ${report.funnelDiagnosis.leadToCustomerPct}% Lead-to-Close (${report.funnelDiagnosis.headline})
- Top Channel: ${report.channelAllocations[0]?.name} (${report.channelAllocations[0]?.sharePct}%)
- Triggered Guardrails: ${report.guardrailsTriggered.map((g) => g.code).join(", ") || "None"}`
      : "No custom startup context supplied; answer using LaunchPulse AI platform documentation.";

  const lengthInstruction = shortMode
    ? "CRITICAL LENGTH RULE: The user explicitly asked for a short/brief reply. Reply in AT MOST 1-2 crisp sentences (under 30 words total). No bullets."
    : "Reply naturally and helpfully: 1 short sentence for casual greetings/simple questions, or 2-3 clear sentences for detailed technical/business questions.";

  const prompt = `You are PulseBot, the intelligent AI assistant inside LaunchPulse AI (Industries Vertical — Build Smarter Ecosystems).
You handle EVERYTHING from simple casual messages ("hi", "thanks", "what is this?") to complex startup finance, growth, and marketing questions.
Platform knowledge:
- Workspace Sections: Overview (Startup Health Orb & AI Insight), AI Intelligence (Business & Funnel Inputs + Rule-Engine Channel Allocation), Financials (AI Startup Survival Predictor: 3/6/12-month cash runway, burn rate, break-even, Best/Normal/Worst forecasts), Simulator (Digital Twin Before->After Scenarios & UTM Builder), Growth (7-Day Execution Plan .md/.csv export, Ad/Pitch Copy Scorer, Field Competitor Benchmark), AI Growth Agent (Split View), Risk Monitor, and Ctrl+K Command Palette.
- Formulas: Gross Profit = Price * Margin%; Annual LTV = Gross Profit * Repeat Orders/Yr; Max Safe CAC = Annual LTV / 3 (3:1 LTV:CAC guardrail); Break-Even Orders = ceil(Budget / Gross Profit); Net Burn = Fixed Costs + Marketing - Monthly Gross Profit.
- Guardrail Rules: RULE_PRELAUNCH_NO_ADS, RULE_MIN_PAID_BUDGET (<₹8,000/mo), RULE_LOW_CAC_CEILING (<₹250 Max CAC), RULE_FIX_LEAK_BEFORE_SCALE, RULE_UNIT_ECONOMICS_RISK.

${contextBlock}

USER MESSAGE:
"""
${cleanQuestion}
"""

${lengthInstruction} Plain text only (no markdown code blocks).`;

  const outcome = await callGeminiText(client, prompt, 0.35, shortMode ? 90 : 220);
  if (!outcome.text) {
    return buildFallbackChatReply(cleanQuestion, profile, report, outcome.reason);
  }

  return {
    engineMode: "GEMINI_LIVE",
    engineReason: outcome.reason,
    answer: outcome.text,
  };
}

export async function generateSurvivalAiSummary(
  profile: FounderProfileInput,
  survival: SurvivalReport
): Promise<{
  note: string;
  engineMode: "GEMINI_LIVE" | "DETERMINISTIC_FALLBACK";
}> {
  const fallbackNote = `${survival.recoveryRecommendations[0] ?? ""} ${survival.competitorBenchmark.edgeSummary} ${survival.competitorBenchmark.catchUpPriority}`.trim();

  const client = getGeminiClient();
  if (!client) {
    return { note: fallbackNote, engineMode: "DETERMINISTIC_FALLBACK" };
  }

  const prompt = `You are a Startup CFO & Competitive Growth Advisor.
Give a crisp 3-sentence executive action note for ${sanitizeUserText(profile.startupName, 80)} (${survival.competitorBenchmark.fieldLabel}):
- Net Monthly Burn: ₹${survival.netMonthlyBurn} | Runway: ${survival.baseRunwayMonths === null ? "Cashflow Positive" : `${survival.baseRunwayMonths} months`}
- Break-Even: ₹${survival.breakEvenMonthlyRevenue}/mo (${survival.breakEvenMonthlyOrders} orders; gap: ${survival.monthlyOrderGap})
- 12-Month Forecasts: Best ₹${survival.forecasts.best.month12Cash} | Normal ₹${survival.forecasts.normal.month12Cash} | Worst ₹${survival.forecasts.worst.month12Cash}
- Competitor Peers (${survival.competitorBenchmark.referenceCompetitors.join(", ")}): ${survival.competitorBenchmark.edgeSummary} | ${survival.competitorBenchmark.catchUpPriority}

Focus on preventing failure AND outperforming field competitors. Plain text, 3 concise sentences max.`;

  const outcome = await callGeminiText(client, prompt, 0.35, 200);
  if (!outcome.text) {
    return { note: fallbackNote, engineMode: "DETERMINISTIC_FALLBACK" };
  }
  return { note: outcome.text, engineMode: "GEMINI_LIVE" };
}
