import type {
  BusinessModel,
  FounderProfileInput,
  PrimaryGoal,
  StartupStage,
} from "./validation.ts";

export type ChannelId =
  | "short_form_video"
  | "linkedin_authority"
  | "whatsapp_community"
  | "micro_creators"
  | "meta_paid_ads"
  | "google_search_ads";

export interface ChannelAllocation {
  id: ChannelId;
  name: string;
  sharePct: number;
  monthlySpend: number;
  estimatedCac: number;
  role: string;
  reasoning: string;
  blockedByRule: boolean;
}

export interface GuardrailAlert {
  code: string;
  severity: "CRITICAL" | "WARNING" | "INFO";
  title: string;
  detail: string;
}

export interface UnitEconomics {
  grossProfitPerOrder: number;
  annualLtv: number;
  maxAffordableCac: number;
  breakEvenOrders: number;
  estimatedBlendedCac: number;
  projectedNewCustomers: number;
  projectedMonthlyGrossProfit: number;
  projectedNetRoiPct: number;
  healthStatus: "HEALTHY" | "TIGHT" | "CRITICAL";
}

export type BottleneckType =
  | "NO_BASELINE_DATA"
  | "TOP_OF_FUNNEL_REACH"
  | "OFFER_CONVERSION_TRUST"
  | "SALES_FOLLOWUP_CLOSE"
  | "HEALTHY_FUNNEL";

export interface FunnelDiagnosis {
  visitToLeadPct: number;
  leadToCustomerPct: number;
  overallConvPct: number;
  bottleneck: BottleneckType;
  headline: string;
  actionDirective: string;
  consistencyWarning: string | null;
}

export interface DecisionReport {
  unitEconomics: UnitEconomics;
  funnelDiagnosis: FunnelDiagnosis;
  channelAllocations: ChannelAllocation[];
  guardrailsTriggered: GuardrailAlert[];
  readinessScore: number; // 0 - 100 GTM Readiness Index
  priorityFocus: string;
}

interface ChannelMeta {
  id: ChannelId;
  name: string;
  baseCac: number;
  role: string;
}

const CHANNEL_CATALOG: Record<ChannelId, ChannelMeta> = {
  short_form_video: {
    id: "short_form_video",
    name: "Instagram Reels & YT Shorts",
    baseCac: 140,
    role: "Organic Discovery & Hook Testing",
  },
  linkedin_authority: {
    id: "linkedin_authority",
    name: "LinkedIn Founder Authority",
    baseCac: 260,
    role: "High-Trust B2BInbound & Warm DMs",
  },
  whatsapp_community: {
    id: "whatsapp_community",
    name: "WhatsApp Loops & Referrals",
    baseCac: 75,
    role: "Zero-Leak Nurturing & Repeat Orders",
  },
  micro_creators: {
    id: "micro_creators",
    name: "Micro-Creators & Campus Seeds",
    baseCac: 185,
    role: "Credible Social Proof via Barter/Small Deals",
  },
  meta_paid_ads: {
    id: "meta_paid_ads",
    name: "Meta Performance Ads",
    baseCac: 480,
    role: "Scalable Retargeting & Lookalike Reach",
  },
  google_search_ads: {
    id: "google_search_ads",
    name: "Google High-Intent Search",
    baseCac: 690,
    role: "Capturing Active Buyer Searches",
  },
};

const MODEL_WEIGHTS: Record<BusinessModel, Record<ChannelId, number>> = {
  D2C_ECOMMERCE: {
    short_form_video: 34,
    whatsapp_community: 20,
    micro_creators: 22,
    meta_paid_ads: 16,
    google_search_ads: 5,
    linkedin_authority: 3,
  },
  B2B_SAAS: {
    linkedin_authority: 38,
    google_search_ads: 22,
    whatsapp_community: 14,
    short_form_video: 10,
    meta_paid_ads: 10,
    micro_creators: 6,
  },
  LOCAL_SERVICE: {
    whatsapp_community: 36,
    short_form_video: 28,
    micro_creators: 16,
    google_search_ads: 12,
    meta_paid_ads: 6,
    linkedin_authority: 2,
  },
  EDTECH_CREATOR: {
    short_form_video: 36,
    whatsapp_community: 24,
    micro_creators: 18,
    linkedin_authority: 12,
    meta_paid_ads: 7,
    google_search_ads: 3,
  },
};

function diagnoseFunnel(profile: FounderProfileInput): FunnelDiagnosis {
  const { monthlyVisitors, monthlyLeads, monthlyCustomers } = profile;

  let consistencyWarning: string | null = null;
  if (monthlyVisitors > 0 && monthlyLeads > monthlyVisitors) {
    consistencyWarning =
      "Leads exceed website visitors; assuming offline or direct DM leads are included.";
  } else if (monthlyLeads > 0 && monthlyCustomers > monthlyLeads) {
    consistencyWarning =
      "Customers exceed tracked leads; check CRM tracking for direct walk-in/checkout sales.";
  }

  if (monthlyVisitors === 0 && monthlyLeads === 0 && monthlyCustomers === 0) {
    return {
      visitToLeadPct: 0,
      leadToCustomerPct: 0,
      overallConvPct: 0,
      bottleneck: "NO_BASELINE_DATA",
      headline: "Zero Baseline Traffic — Focus 100% on First 100 Eyeballs & Validation",
      actionDirective:
        "Skip paid ads and automation complexity. Ship 5 founder-led demos and direct outreach conversations before scaling.",
      consistencyWarning,
    };
  }

  const safeVisitors = Math.max(monthlyVisitors, monthlyLeads, 1);
  const safeLeads = Math.max(monthlyLeads, monthlyCustomers, 1);

  const visitToLeadPct = Number(((monthlyLeads / safeVisitors) * 100).toFixed(2));
  const leadToCustomerPct = Number(((monthlyCustomers / safeLeads) * 100).toFixed(2));
  const overallConvPct = Number(((monthlyCustomers / safeVisitors) * 100).toFixed(2));

  // Diagnostic Decision Tree
  if (monthlyVisitors < 500) {
    return {
      visitToLeadPct,
      leadToCustomerPct,
      overallConvPct,
      bottleneck: "TOP_OF_FUNNEL_REACH",
      headline: "Top-of-Funnel Reach Shortage (< 500 monthly visitors)",
      actionDirective:
        "Your conversion math cannot stabilize until reach crosses 1,500+ targeted impressions/month. Prioritize high-frequency Reels, LinkedIn hooks, and micro-seeding.",
      consistencyWarning,
    };
  }

  if (visitToLeadPct < 3.0) {
    return {
      visitToLeadPct,
      leadToCustomerPct,
      overallConvPct,
      bottleneck: "OFFER_CONVERSION_TRUST",
      headline: `Landing / Offer Leak (${visitToLeadPct}% visit-to-lead, benchmark ≥ 3%)`,
      actionDirective:
        "Traffic is arriving, but visitors aren't inquiring. Do NOT increase ad spend yet — rewrite your above-the-fold headline, add buyer proof, and shorten your CTA.",
      consistencyWarning,
    };
  }

  if (leadToCustomerPct < 15.0) {
    return {
      visitToLeadPct,
      leadToCustomerPct,
      overallConvPct,
      bottleneck: "SALES_FOLLOWUP_CLOSE",
      headline: `Follow-Up & Closing Leak (${leadToCustomerPct}% lead-to-close, benchmark ≥ 15%)`,
      actionDirective:
        "People are showing interest, but deals stall before payment. Shift priority to WhatsApp 24-hour follow-up scripts, objection handling, and limited-time starter offers.",
      consistencyWarning,
    };
  }

  return {
    visitToLeadPct,
    leadToCustomerPct,
    overallConvPct,
    bottleneck: "HEALTHY_FUNNEL",
    headline: `Healthy Conversion Funnel (${visitToLeadPct}% lead rate • ${leadToCustomerPct}% close rate)`,
    actionDirective:
      "Funnel leaks are under control. You can safely compound reach on your top-performing channel while monitoring CAC.",
    consistencyWarning,
  };
}

function normalizeWeights(raw: Record<ChannelId, number>): Record<ChannelId, number> {
  const keys = Object.keys(raw) as ChannelId[];
  const sum = keys.reduce((acc, k) => acc + Math.max(0, raw[k]), 0);
  if (sum <= 0) {
    return {
      short_form_video: 40,
      whatsapp_community: 30,
      linkedin_authority: 15,
      micro_creators: 15,
      meta_paid_ads: 0,
      google_search_ads: 0,
    };
  }

  const normalized: Record<ChannelId, number> = { ...raw };
  let allocated = 0;
  let largestKey: ChannelId = keys[0];

  for (const k of keys) {
    const val = Math.round((Math.max(0, raw[k]) / sum) * 100);
    normalized[k] = val;
    allocated += val;
    if (val > normalized[largestKey]) largestKey = k;
  }

  // Ensure exact 100% sum
  const diff = 100 - allocated;
  normalized[largestKey] = Math.max(0, normalized[largestKey] + diff);
  return normalized;
}

export function runDecisionEngine(profile: FounderProfileInput): DecisionReport {
  const grossProfitPerOrder = Number(
    (profile.productPrice * (profile.grossMarginPct / 100)).toFixed(2)
  );
  const annualLtv = Number((grossProfitPerOrder * profile.repeatOrdersPerYear).toFixed(2));
  const maxAffordableCac = Math.max(1, Math.round(annualLtv / 3)); // 3:1 LTV:CAC guardrail
  const breakEvenOrders =
    profile.monthlyBudget > 0
      ? Math.ceil(profile.monthlyBudget / Math.max(grossProfitPerOrder, 1))
      : 0;

  const funnelDiagnosis = diagnoseFunnel(profile);
  const guardrails: GuardrailAlert[] = [];

  // Clone base business-model weights
  const weights: Record<ChannelId, number> = { ...MODEL_WEIGHTS[profile.businessModel] };
  const reasons: Record<ChannelId, string> = {
    short_form_video: "Builds organic discovery and rapid hook testing without high CPC.",
    linkedin_authority: "Establishes founder credibility and direct decision-maker access.",
    whatsapp_community: "Drives low-CAC referrals, follow-ups, and repeat purchases.",
    micro_creators: "Borrows niche trust from micro-audiences at low fixed cost.",
    meta_paid_ads: "Scales winning creative hooks once organic engagement proves resonance.",
    google_search_ads: "Captures active high-intent buyer searches.",
  };
  const blocked: Record<ChannelId, boolean> = {
    short_form_video: false,
    linkedin_authority: false,
    whatsapp_community: false,
    micro_creators: false,
    meta_paid_ads: false,
    google_search_ads: false,
  };

  // Apply Goal Alignment Adjustments before hard guardrails
  applyGoalWeights(profile.primaryGoal, weights);

  // RULE 1: Pre-launch stage blocks paid ad spend
  if (profile.stage === "IDEA_PRELAUNCH") {
    weights.meta_paid_ads = 0;
    weights.google_search_ads = 0;
    blocked.meta_paid_ads = true;
    blocked.google_search_ads = true;
    weights.whatsapp_community += 14;
    weights.short_form_video += 8;
    reasons.meta_paid_ads = "Blocked during Idea/Pre-Launch to avoid paying for unvalidated messaging.";
    reasons.google_search_ads = "Blocked during Idea/Pre-Launch until offer conversion is validated.";
    guardrails.push({
      code: "RULE_PRELAUNCH_NO_ADS",
      severity: "WARNING",
      title: "Pre-Launch Ad Freeze Active",
      detail:
        "Paid ads are blocked at Idea/Pre-Launch stage. Validate willingness-to-pay organically first.",
    });
  }

  // RULE 2: Minimum ₹8,000 budget threshold for Paid Ads
  if (profile.monthlyBudget < 8000 && profile.stage !== "IDEA_PRELAUNCH") {
    weights.meta_paid_ads = 0;
    weights.google_search_ads = 0;
    blocked.meta_paid_ads = true;
    blocked.google_search_ads = true;
    weights.short_form_video += 12;
    weights.whatsapp_community += 10;
    reasons.meta_paid_ads = `Blocked: ₹${profile.monthlyBudget.toLocaleString("en-IN")}/mo is below the ₹8,000 learning-phase floor.`;
    reasons.google_search_ads = `Blocked: ₹${profile.monthlyBudget.toLocaleString("en-IN")}/mo cannot sustain profitable search CPC clicks.`;
    guardrails.push({
      code: "RULE_MIN_PAID_BUDGET",
      severity: "CRITICAL",
      title: "Paid Ads Blocked Below ₹8,000/mo",
      detail: `At ₹${profile.monthlyBudget.toLocaleString("en-IN")}/month, Meta/Google ad algorithms starve before exiting learning mode. Budget is routed 100% to Organic Video, WhatsApp Referrals & Micro-Seeding.`,
    });
  }

  // RULE 3: Low Max-CAC Guardrail (< ₹250) caps expensive search ads
  if (maxAffordableCac < 250 && !blocked.google_search_ads) {
    weights.google_search_ads = Math.min(weights.google_search_ads, 6);
    weights.meta_paid_ads = Math.min(weights.meta_paid_ads, 12);
    weights.whatsapp_community += 10;
    guardrails.push({
      code: "RULE_LOW_CAC_CEILING",
      severity: "WARNING",
      title: `Tight CAC Ceiling (Max ₹${maxAffordableCac}/customer)`,
      detail:
        "Your unit margin gives a low CAC ceiling. High-CPC search ads are capped so customer acquisition stays profitable.",
    });
  }

  // RULE 4: Funnel Bottleneck Override
  if (
    funnelDiagnosis.bottleneck === "OFFER_CONVERSION_TRUST" ||
    funnelDiagnosis.bottleneck === "SALES_FOLLOWUP_CLOSE"
  ) {
    if (!blocked.meta_paid_ads) weights.meta_paid_ads = Math.round(weights.meta_paid_ads * 0.5);
    if (!blocked.google_search_ads) weights.google_search_ads = Math.round(weights.google_search_ads * 0.6);
    weights.whatsapp_community += 14;
    weights.linkedin_authority += 6;
    guardrails.push({
      code: "RULE_FIX_LEAK_BEFORE_SCALE",
      severity: "WARNING",
      title: "Paid Scaling Throttled Until Funnel Leak Is Fixed",
      detail: funnelDiagnosis.actionDirective,
    });
  }

  if (funnelDiagnosis.consistencyWarning) {
    guardrails.push({
      code: "RULE_FUNNEL_CONSISTENCY",
      severity: "INFO",
      title: "Funnel Tracking Note",
      detail: funnelDiagnosis.consistencyWarning,
    });
  }

  // Enforce hard channel blocks
  if (blocked.meta_paid_ads) weights.meta_paid_ads = 0;
  if (blocked.google_search_ads) weights.google_search_ads = 0;

  const normalized = normalizeWeights(weights);
  const channelOrder: ChannelId[] = [
    "short_form_video",
    "whatsapp_community",
    "linkedin_authority",
    "micro_creators",
    "meta_paid_ads",
    "google_search_ads",
  ];

  const channelAllocations: ChannelAllocation[] = channelOrder
    .map((id) => {
      const meta = CHANNEL_CATALOG[id];
      const pct = normalized[id];
      const spend = Math.round((profile.monthlyBudget * pct) / 100);
      // Slight scale adjustment for CAC efficiency based on business model
      const modelFactor = profile.businessModel === "B2B_SAAS" ? 1.35 : 0.95;
      const estimatedCac = Math.max(45, Math.round(meta.baseCac * modelFactor));
      return {
        id,
        name: meta.name,
        sharePct: pct,
        monthlySpend: spend,
        estimatedCac,
        role: meta.role,
        reasoning: reasons[id],
        blockedByRule: blocked[id],
      };
    })
    .sort((a, b) => b.sharePct - a.sharePct);

  // Compute blended CAC from active allocation weights
  const blendedCac = Math.max(
    50,
    Math.round(
      channelAllocations.reduce((sum, ch) => sum + (ch.estimatedCac * ch.sharePct) / 100, 0)
    )
  );

  // Even at ₹0 budget, organic hustle delivers baseline reach; with budget, divide by blended CAC + organic lift
  const organicBaselineCustomers = profile.stage === "IDEA_PRELAUNCH" ? 4 : 8;
  const paidOrToolCustomers =
    profile.monthlyBudget > 0 ? Math.floor(profile.monthlyBudget / blendedCac) : 0;
  const projectedNewCustomers = paidOrToolCustomers + organicBaselineCustomers;
  const projectedMonthlyGrossProfit = Math.round(projectedNewCustomers * grossProfitPerOrder);
  const projectedNetRoiPct =
    profile.monthlyBudget > 0
      ? Math.round(((projectedMonthlyGrossProfit - profile.monthlyBudget) / profile.monthlyBudget) * 100)
      : 100;

  let healthStatus: UnitEconomics["healthStatus"] = "HEALTHY";
  if (blendedCac > maxAffordableCac * 1.15 || grossProfitPerOrder < 100) {
    healthStatus = "CRITICAL";
    guardrails.push({
      code: "RULE_UNIT_ECONOMICS_RISK",
      severity: "CRITICAL",
      title: "Unit Economics Warning: Blended CAC Exceeds Safe 3:1 Limit",
      detail: `Estimated blended CAC (₹${blendedCac}) is higher than your max affordable CAC (₹${maxAffordableCac}). Increase price, bundle orders, or raise repeat frequency before spending on ads.`,
    });
  } else if (blendedCac > maxAffordableCac * 0.85) {
    healthStatus = "TIGHT";
  }

  // Readiness Score (0 - 100)
  let readinessScore = 68;
  if (healthStatus === "HEALTHY") readinessScore += 14;
  if (healthStatus === "CRITICAL") readinessScore -= 18;
  if (funnelDiagnosis.bottleneck === "HEALTHY_FUNNEL") readinessScore += 12;
  if (funnelDiagnosis.bottleneck === "OFFER_CONVERSION_TRUST") readinessScore -= 10;
  if (profile.websiteUrl.trim().length > 0) readinessScore += 6;
  readinessScore = Math.max(25, Math.min(98, readinessScore));

  const topChannel = channelAllocations[0];
  const priorityFocus = `${topChannel.name} (${topChannel.sharePct}%) — ${funnelDiagnosis.headline}`;

  return {
    unitEconomics: {
      grossProfitPerOrder,
      annualLtv,
      maxAffordableCac,
      breakEvenOrders,
      estimatedBlendedCac: blendedCac,
      projectedNewCustomers,
      projectedMonthlyGrossProfit,
      projectedNetRoiPct,
      healthStatus,
    },
    funnelDiagnosis,
    channelAllocations,
    guardrailsTriggered: guardrails,
    readinessScore,
    priorityFocus,
  };
}

function applyGoalWeights(goal: PrimaryGoal, weights: Record<ChannelId, number>) {
  switch (goal) {
    case "FIRST_CUSTOMERS":
      weights.whatsapp_community += 8;
      weights.micro_creators += 6;
      break;
    case "LEAD_GENERATION":
      weights.linkedin_authority += 8;
      weights.google_search_ads += 6;
      break;
    case "REPEAT_RETENTION":
      weights.whatsapp_community += 18;
      weights.meta_paid_ads = Math.max(0, weights.meta_paid_ads - 8);
      break;
    case "BRAND_AWARENESS":
      weights.short_form_video += 12;
      weights.micro_creators += 8;
      break;
  }
}

export function simulateWhatIf(
  profile: FounderProfileInput,
  report: DecisionReport,
  multiplierConv: number, // e.g., 1.0 to 2.5
  simulatedBudget: number
) {
  const effectiveCac = Math.max(
    40,
    Math.round(report.unitEconomics.estimatedBlendedCac / Math.max(0.5, multiplierConv))
  );
  const organic = profile.stage === "IDEA_PRELAUNCH" ? 4 : 8;
  const projectedCustomers =
    (simulatedBudget > 0 ? Math.floor(simulatedBudget / effectiveCac) : 0) +
    Math.round(organic * multiplierConv);
  const projectedGrossProfit = Math.round(
    projectedCustomers * report.unitEconomics.grossProfitPerOrder
  );
  const netGain = projectedGrossProfit - simulatedBudget;
  return {
    effectiveCac,
    projectedCustomers,
    projectedGrossProfit,
    netGain,
  };
}
