import type { DecisionReport } from "../decision-engine.ts";
import { sanitizeUserText, type CritiqueRequestInput } from "../validation.ts";
import { callGeminiJson, getGeminiClient } from "./gemini-client.ts";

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

/**
 * Deterministic copy scorer & rewriter used when Gemini API is absent or unavailable.
 */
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

/**
 * Evaluates a marketing draft across 4 rubric criteria and generates a channel-tailored rewrite.
 */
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
