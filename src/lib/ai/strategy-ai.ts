import type { DecisionReport } from "../decision-engine.ts";
import type { DayPlanItem, GeneratedStrategy } from "../utm.ts";
import { sanitizeUserText, type FounderProfileInput } from "../validation.ts";
import { callGeminiJson, getGeminiClient } from "./gemini-client.ts";

/**
 * Builds a deterministic, context-grounded 7-day execution calendar when Gemini is unavailable.
 */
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
      format: "Value Breakdown Carousel / Thread",
      hook: `3 costly mistakes ${target} make before switching to ${profile.startupName}:`,
      body: `We audited real workflows and built ${profile.startupName} to deliver measurable savings from day one (${report.funnelDiagnosis.headline}).`,
      cta: `Save this post and click our bio link to test the starter tier.`,
      bestTimeIst: "6:30 PM IST",
      kpiToTrack: "Saves & Inbound DMs",
    },
    {
      day: 4,
      channel: top1,
      format: "Behind-The-Scenes Demo",
      hook: `Watch ${profile.startupName} deliver real results in under 30 seconds.`,
      body: `No steep learning curve: designed specifically for ${target} with a unit price of ${priceStr} and ${profile.grossMarginPct}% sustainable margin.`,
      cta: `Tap the tracked UTM link in bio to claim today's slot.`,
      bestTimeIst: "8:00 PM IST",
      kpiToTrack: "Visit-to-Lead Conversion (%)",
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

/**
 * Generates a context-aware 7-day go-to-market calendar using Gemini grounded by rule-engine constraints.
 */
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
