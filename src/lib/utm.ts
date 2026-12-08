import type { DecisionReport } from "./decision-engine.ts";
import type { FounderProfileInput } from "./validation.ts";

export interface UtmConfig {
  baseUrl: string;
  source: string;
  medium: string;
  campaign: string;
  content?: string;
}

/**
 * Constructs a sanitized campaign attribution URL, rejecting non-HTTP(S) schemes.
 */
export function buildUtmUrl(config: UtmConfig): string {
  const raw = config.baseUrl.trim() || "https://example.com";
  if (/^(javascript|data|vbscript):/i.test(raw)) {
    return "https://example.com";
  }
  const normalized =
    raw.startsWith("http://") || raw.startsWith("https://")
      ? raw
      : `https://${raw}`;
  try {
    const url = new URL(normalized);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "https://example.com";
    }
    const slug = (v: string) =>
      v
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "_")
        .replace(/^_+|_+$/g, "");

    if (config.source) url.searchParams.set("utm_source", slug(config.source));
    if (config.medium) url.searchParams.set("utm_medium", slug(config.medium));
    if (config.campaign) url.searchParams.set("utm_campaign", slug(config.campaign));
    if (config.content) url.searchParams.set("utm_content", slug(config.content));
    return url.toString();
  } catch {
    return "https://example.com";
  }
}

export interface DayPlanItem {
  day: number;
  channel: string;
  format: string;
  hook: string;
  body: string;
  cta: string;
  bestTimeIst: string;
  kpiToTrack: string;
}

export interface GeneratedStrategy {
  engineMode: "GEMINI_LIVE" | "DETERMINISTIC_FALLBACK";
  engineReason?: string;
  positioningStatement: string;
  primaryAngle: string;
  abHeadlines: string[];
  sevenDayCalendar: DayPlanItem[];
  quickWins48h: string[];
}

export function strategyToMarkdown(
  profile: FounderProfileInput,
  report: DecisionReport,
  strategy: GeneratedStrategy
): string {
  const lines: string[] = [
    `# ${profile.startupName} — GTM & Growth Execution Brief`,
    ``,
    `**Tagline:** ${profile.tagline}`,
    `**Business Model:** ${profile.businessModel} | **Stage:** ${profile.stage} | **Goal:** ${profile.primaryGoal}`,
    `**Target Audience:** ${profile.targetAudience}`,
    `**Monthly Budget:** ₹${profile.monthlyBudget.toLocaleString("en-IN")} | **GTM Readiness Score:** ${report.readinessScore}/100`,
    `**Engine Mode:** ${strategy.engineMode === "GEMINI_LIVE" ? "Google Gemini AI + Decision Engine" : "Deterministic Strategy Engine"}`,
    ``,
    `## 1. Unit Economics & Guardrails`,
    `- **Gross Profit / Order:** ₹${report.unitEconomics.grossProfitPerOrder}`,
    `- **Annual LTV:** ₹${report.unitEconomics.annualLtv}`,
    `- **Max Affordable CAC (3:1 Guardrail):** ₹${report.unitEconomics.maxAffordableCac}`,
    `- **Estimated Blended CAC:** ₹${report.unitEconomics.estimatedBlendedCac}`,
    `- **Break-Even Orders Needed:** ${report.unitEconomics.breakEvenOrders}`,
    `- **Funnel Diagnosis:** ${report.funnelDiagnosis.headline}`,
    `- **Action Directive:** ${report.funnelDiagnosis.actionDirective}`,
    ``,
    `## 2. Channel Allocation Plan`,
    ...report.channelAllocations.map(
      (c) =>
        `- **${c.name}** (${c.sharePct}% — ₹${c.monthlySpend.toLocaleString("en-IN")}): ${c.role}. *${c.reasoning}*`
    ),
    ``,
    `## 3. Positioning & A/B Headlines`,
    `> ${strategy.positioningStatement}`,
    ``,
    ...strategy.abHeadlines.map((h, i) => `- Variant ${String.fromCharCode(65 + i)}: ${h}`),
    ``,
    `## 4. 7-Day Execution Calendar`,
    ...strategy.sevenDayCalendar.map(
      (d) =>
        `### Day ${d.day} — ${d.channel} (${d.format}) [${d.bestTimeIst}]\n- **Hook:** ${d.hook}\n- **Draft:** ${d.body}\n- **CTA:** ${d.cta}\n- **Track KPI:** ${d.kpiToTrack}\n`
    ),
  ];

  return lines.join("\n");
}

export function calendarToCsv(calendar: DayPlanItem[]): string {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ["Day", "Channel", "Format", "Best Time (IST)", "Hook", "Body", "CTA", "KPI"].join(",");
  const rows = calendar.map((d) =>
    [
      d.day,
      escape(d.channel),
      escape(d.format),
      escape(d.bestTimeIst),
      escape(d.hook),
      escape(d.body),
      escape(d.cta),
      escape(d.kpiToTrack),
    ].join(",")
  );
  return [header, ...rows].join("\n");
}
