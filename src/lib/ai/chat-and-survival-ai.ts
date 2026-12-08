import type { DecisionReport } from "../decision-engine.ts";
import type { SurvivalReport } from "../survival-engine.ts";
import { sanitizeUserText, type FounderProfileInput } from "../validation.ts";
import { callGeminiText, getGeminiClient } from "./gemini-client.ts";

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

/**
 * Rule-based conversational fallback for PulseBot answering founder, metric, and UI queries.
 */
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
      `Hi! I'm PulseBot, your LaunchPulse AI growth & survival assistant. Tell me any question about ${profile?.startupName ?? "your startup"}, marketing metrics, or our workspaces!`,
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
      "The Startup Survival Predictor (Financials workspace) computes net monthly burn rate, break-even revenue, 3/6/12-month cash runway across Best, Normal, and Worst cases, and surfaces recovery actions before capital depletes.",
      "It projects 3, 6, and 12-month cash runway across Best, Normal, and Worst cases and flags burn-rate risks."
    );
  }

  if (/\b(competitor|compare|benchmark|field|industry|rival)\b/i.test(q)) {
    return replyWith(
      "The Competitor Growth Benchmark inside Growth compares your Visit-to-Lead %, Close Rate, Blended CAC, Margin, and LTV:CAC ratio directly against top peers in your exact industry vertical.",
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

  if (/\b(utm|track|link|simulator|digital twin|what[- ]?if|roi|export|csv|markdown)\b/i.test(q)) {
    return replyWith(
      "Use the Digital Twin Simulator workspace to test Before → After budget, conversion lift, and margin scenarios, save snapshots, build tracked UTM links, or export Markdown/CSV briefs.",
      "Model Before → After scenarios and build tracked UTM links inside the Digital Twin Simulator workspace."
    );
  }

  if (/\b(grow|growth|help|sales|customer|client|scale|startup|business|marketing|promote|strategy|start)\b/i.test(q)) {
    if (profile && report) {
      const top1 = report.channelAllocations[0];
      const top2 = report.channelAllocations[1];
      return replyWith(
        `Yes — LaunchPulse AI grows ${profile.startupName} by focusing on ${top1?.name} (${top1?.sharePct}%) and ${top2?.name} (${top2?.sharePct}%), keeping CAC under ₹${report.unitEconomics.maxAffordableCac}, tracking cash runway in Financials, and executing the 7-Day Plan.`,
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
      "LaunchPulse AI includes Overview, AI Intelligence, Financials (Survival Predictor), Digital Twin Simulator, Growth (7-Day Plan, Copy Scorer & Competitor Benchmark), AI Growth Agent, and Risk Monitor.",
      "It turns your startup metrics into channel guardrails, 3/6/12-month survival forecasts, competitor benchmarks, and a 7-day GTM plan."
    );
  }

  return replyWith(
    `I'm PulseBot, here to help with ${profile?.startupName ?? "your startup"} — feel free to ask any general business question, financial metric, or website feature!`,
    "I'm PulseBot — ask anything about your startup, marketing, runway, or this site!"
  );
}

/**
 * Answers any founder question using sanitized active startup metrics via Gemini + fallback.
 */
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

/**
 * Generates an executive CFO and competitive growth advisory summary for Survival Predictor.
 */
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
