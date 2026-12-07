import { GoogleGenAI } from "@google/genai";
import type { DecisionReport } from "./decision-engine.ts";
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
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
  ];
  const tried = new Set<string>();
  const errors: string[] = [];

  const tryModel = async (model: string): Promise<GeminiCallOutcome<T> | null> => {
    if (tried.has(model)) return null;
    tried.add(model);
    try {
      const response = await client.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature,
        },
      });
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
      errors.push(`${model}:${sanitizeErrorReason(err)}`);
      return null;
    }
  };

  for (const model of staticCandidates) {
    const ok = await tryModel(model);
    if (ok) return ok;
  }

  // Fallback: dynamically list models enabled for this API key
  const dynamicModels = await discoverCandidateModels(client);
  for (const model of dynamicModels.slice(0, 4)) {
    const ok = await tryModel(model);
    if (ok) return ok;
  }

  return {
    data: null,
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
