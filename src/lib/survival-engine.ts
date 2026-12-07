import type { DecisionReport } from "./decision-engine.ts";
import type { BusinessModel, FounderProfileInput } from "./validation.ts";

export type ScenarioStatus = "SURVIVES" | "AT_RISK" | "DEPLETED";

export interface ScenarioForecast {
  label: "Best Case" | "Normal Case" | "Worst Case";
  monthlyGrowthPct: number;
  expenseMultiplier: number;
  month3Cash: number;
  month6Cash: number;
  month12Cash: number;
  monthsSurvived: number; // 0..12
  status: ScenarioStatus;
  monthlyCashPoints: number[]; // Month 0 through Month 12 (13 values)
}

export interface SurvivalRisk {
  code: string;
  severity: "CRITICAL" | "WARNING" | "SAFE";
  title: string;
  detail: string;
}

export interface CompetitorMetricComparison {
  metric: string;
  unit: string;
  yours: number;
  industryAvg: number;
  topCompetitors: number;
  higherIsBetter: boolean;
  verdict: "LEADING" | "COMPETITIVE" | "BEHIND";
  gapNote: string;
}

export interface CompetitorBenchmarkReport {
  fieldLabel: string;
  referenceCompetitors: string[];
  competitiveScore: number; // 0-100
  metrics: CompetitorMetricComparison[];
  edgeSummary: string;
  catchUpPriority: string;
}

export interface SurvivalReport {
  currentMonthlyRevenue: number;
  currentMonthlyGrossProfit: number;
  totalMonthlyBurnOutflow: number;
  netMonthlyBurn: number; // >0 means burning cash; <=0 means profitable
  baseRunwayMonths: number | null; // null = profitable / self-sustaining
  breakEvenMonthlyRevenue: number;
  breakEvenMonthlyOrders: number;
  monthlyOrderGap: number;
  survivalScore: number; // 0-100
  healthBadge: "RESILIENT" | "CAUTION" | "CRITICAL_RISK";
  forecasts: {
    best: ScenarioForecast;
    normal: ScenarioForecast;
    worst: ScenarioForecast;
  };
  risks: SurvivalRisk[];
  recoveryRecommendations: string[];
  competitorBenchmark: CompetitorBenchmarkReport;
}

function simulateScenario(
  label: ScenarioForecast["label"],
  cashOnHand: number,
  startingRevenue: number,
  grossMarginPct: number,
  totalBaseCosts: number,
  monthlyGrowthPct: number,
  expenseMultiplier: number
): ScenarioForecast {
  const marginRatio = grossMarginPct / 100;
  const fixedAdjustedCost = totalBaseCosts * expenseMultiplier;
  let cash = cashOnHand;
  let revenue = startingRevenue;
  const points: number[] = [Math.round(cash)];
  let monthsSurvived = 0;

  for (let m = 1; m <= 12; m++) {
    revenue = Math.max(0, revenue * (1 + monthlyGrowthPct / 100));
    const grossProfit = revenue * marginRatio;
    const netCashFlow = grossProfit - fixedAdjustedCost;
    cash = cash + netCashFlow;
    if (cash > 0) {
      monthsSurvived = m;
    }
    points.push(Math.round(cash));
  }

  const month3Cash = points[3];
  const month6Cash = points[6];
  const month12Cash = points[12];

  let status: ScenarioStatus = "SURVIVES";
  if (month12Cash <= 0 || monthsSurvived < 12) {
    status = monthsSurvived < 6 ? "DEPLETED" : "AT_RISK";
  } else if (month12Cash < totalBaseCosts * 2) {
    status = "AT_RISK";
  }

  return {
    label,
    monthlyGrowthPct: Number(monthlyGrowthPct.toFixed(1)),
    expenseMultiplier,
    month3Cash,
    month6Cash,
    month12Cash,
    monthsSurvived,
    status,
    monthlyCashPoints: points,
  };
}

interface IndustryBenchmarkSpec {
  fieldLabel: string;
  peers: string[];
  visitToLeadAvg: number;
  visitToLeadTop: number;
  leadToCloseAvg: number;
  leadToCloseTop: number;
  blendedCacAvg: number;
  blendedCacTop: number;
  marginAvg: number;
  marginTop: number;
}

const INDUSTRY_BENCHMARKS: Record<BusinessModel, IndustryBenchmarkSpec> = {
  D2C_ECOMMERCE: {
    fieldLabel: "Indian D2C Consumer Brands",
    peers: ["Sleepy Owl", "Blue Tokai", "Rage Coffee", "Snitch"],
    visitToLeadAvg: 3.2,
    visitToLeadTop: 6.5,
    leadToCloseAvg: 18,
    leadToCloseTop: 32,
    blendedCacAvg: 420,
    blendedCacTop: 220,
    marginAvg: 52,
    marginTop: 65,
  },
  B2B_SAAS: {
    fieldLabel: "SMB B2B SaaS & Workflow Copilots",
    peers: ["Zoho Books", "Khatabook", "myBillBook", "Freshworks"],
    visitToLeadAvg: 2.4,
    visitToLeadTop: 4.8,
    leadToCloseAvg: 16,
    leadToCloseTop: 28,
    blendedCacAvg: 680,
    blendedCacTop: 360,
    marginAvg: 75,
    marginTop: 85,
  },
  LOCAL_SERVICE: {
    fieldLabel: "Hyperlocal & Artisanal Services",
    peers: ["Urban Company", "Bakingo", "Local Boutique Chains"],
    visitToLeadAvg: 4.5,
    visitToLeadTop: 8.5,
    leadToCloseAvg: 24,
    leadToCloseTop: 42,
    blendedCacAvg: 240,
    blendedCacTop: 110,
    marginAvg: 45,
    marginTop: 58,
  },
  EDTECH_CREATOR: {
    fieldLabel: "EdTech & Cohort Learning Platforms",
    peers: ["GrowthSchool", "Scaler", "Unacademy Micro-Cohorts"],
    visitToLeadAvg: 3.8,
    visitToLeadTop: 7.2,
    leadToCloseAvg: 14,
    leadToCloseTop: 26,
    blendedCacAvg: 520,
    blendedCacTop: 250,
    marginAvg: 68,
    marginTop: 82,
  },
};

function buildCompetitorBenchmark(
  profile: FounderProfileInput,
  report: DecisionReport,
  customCompetitorsText: string
): CompetitorBenchmarkReport {
  const spec = INDUSTRY_BENCHMARKS[profile.businessModel];
  const customList = customCompetitorsText
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const referenceCompetitors = customList.length > 0 ? customList : spec.peers;

  const userV2L = report.funnelDiagnosis.visitToLeadPct;
  const userL2C = report.funnelDiagnosis.leadToCustomerPct;
  const userCac = report.unitEconomics.estimatedBlendedCac;
  const userMargin = profile.grossMarginPct;
  const userLtvCac = Number(
    (report.unitEconomics.annualLtv / Math.max(userCac, 1)).toFixed(2)
  );

  const compare = (
    metric: string,
    unit: string,
    yours: number,
    industryAvg: number,
    topCompetitors: number,
    higherIsBetter: boolean
  ): CompetitorMetricComparison => {
    let verdict: CompetitorMetricComparison["verdict"] = "COMPETITIVE";
    if (higherIsBetter) {
      if (yours >= topCompetitors) verdict = "LEADING";
      else if (yours < industryAvg) verdict = "BEHIND";
    } else {
      if (yours <= topCompetitors) verdict = "LEADING";
      else if (yours > industryAvg) verdict = "BEHIND";
    }

    const gapNote =
      verdict === "LEADING"
        ? "Outperforming top category competitors"
        : verdict === "COMPETITIVE"
          ? "Above industry average; room to reach top quartile"
          : higherIsBetter
            ? `Below category average (${industryAvg}${unit})`
            : `Higher cost than category average (${unit}${industryAvg})`;

    return {
      metric,
      unit,
      yours,
      industryAvg,
      topCompetitors,
      higherIsBetter,
      verdict,
      gapNote,
    };
  };

  const metrics: CompetitorMetricComparison[] = [
    compare("Visit-to-Lead Conv.", "%", userV2L, spec.visitToLeadAvg, spec.visitToLeadTop, true),
    compare("Lead-to-Close Rate", "%", userL2C, spec.leadToCloseAvg, spec.leadToCloseTop, true),
    compare("Blended CAC", "₹", userCac, spec.blendedCacAvg, spec.blendedCacTop, false),
    compare("Gross Margin", "%", userMargin, spec.marginAvg, spec.marginTop, true),
    compare("LTV : CAC Ratio", "x", userLtvCac, 3.0, 4.5, true),
  ];

  const points = metrics.reduce(
    (sum, m) => sum + (m.verdict === "LEADING" ? 20 : m.verdict === "COMPETITIVE" ? 14 : 6),
    0
  );
  const competitiveScore = Math.max(20, Math.min(98, points));

  const leadingList = metrics.filter((m) => m.verdict === "LEADING").map((m) => m.metric);
  const behindList = metrics.filter((m) => m.verdict === "BEHIND").map((m) => m.metric);

  const edgeSummary =
    leadingList.length > 0
      ? `Beats ${referenceCompetitors.slice(0, 2).join(" & ")} benchmarks on: ${leadingList.join(", ")}.`
      : `Matches ${spec.fieldLabel} average on core economics; optimize conversion to take the lead.`;

  const catchUpPriority =
    behindList.length > 0
      ? `Primary competitive gap: ${behindList.join(", ")}. Closing this unlocks top-25% category unit economics.`
      : "No major competitive gaps detected — focus on compounding organic distribution.";

  return {
    fieldLabel: spec.fieldLabel,
    referenceCompetitors,
    competitiveScore,
    metrics,
    edgeSummary,
    catchUpPriority,
  };
}

export function runSurvivalEngine(
  profile: FounderProfileInput,
  report: DecisionReport,
  params: {
    cashOnHand: number;
    monthlyFixedCosts: number;
    monthlyGrowthRatePct: number;
    competitorsText?: string;
  }
): SurvivalReport {
  const currentMonthlyRevenue = profile.monthlyCustomers * profile.productPrice;
  const marginRatio = profile.grossMarginPct / 100;
  const currentMonthlyGrossProfit = Math.round(currentMonthlyRevenue * marginRatio);
  const totalMonthlyBurnOutflow = params.monthlyFixedCosts + profile.monthlyBudget;
  const netMonthlyBurn = totalMonthlyBurnOutflow - currentMonthlyGrossProfit;

  const baseRunwayMonths =
    netMonthlyBurn <= 0
      ? null
      : Number((params.cashOnHand / Math.max(netMonthlyBurn, 1)).toFixed(1));

  const breakEvenMonthlyRevenue = Math.ceil(
    totalMonthlyBurnOutflow / Math.max(marginRatio, 0.05)
  );
  const breakEvenMonthlyOrders = Math.ceil(
    breakEvenMonthlyRevenue / Math.max(profile.productPrice, 1)
  );
  const monthlyOrderGap = Math.max(0, breakEvenMonthlyOrders - profile.monthlyCustomers);

  const baseGrowth = params.monthlyGrowthRatePct;
  const bestGrowth = Math.min(100, Math.max(baseGrowth + 8, baseGrowth * 1.5));
  const worstGrowth = Math.max(-25, Math.min(baseGrowth * 0.35, 2));

  const best = simulateScenario(
    "Best Case",
    params.cashOnHand,
    currentMonthlyRevenue,
    profile.grossMarginPct,
    totalMonthlyBurnOutflow,
    bestGrowth,
    0.92
  );
  const normal = simulateScenario(
    "Normal Case",
    params.cashOnHand,
    currentMonthlyRevenue,
    profile.grossMarginPct,
    totalMonthlyBurnOutflow,
    baseGrowth,
    1.0
  );
  const worst = simulateScenario(
    "Worst Case",
    params.cashOnHand,
    currentMonthlyRevenue,
    profile.grossMarginPct,
    totalMonthlyBurnOutflow,
    worstGrowth,
    1.12
  );

  const risks: SurvivalRisk[] = [];
  if (baseRunwayMonths !== null && baseRunwayMonths < 3) {
    risks.push({
      code: "RISK_CRITICAL_RUNWAY",
      severity: "CRITICAL",
      title: `Critical Runway Alert (${baseRunwayMonths} months left)`,
      detail: `At ₹${netMonthlyBurn.toLocaleString("en-IN")}/mo net burn, cash runs out within 90 days unless burn is cut or revenue accelerates immediately.`,
    });
  } else if (baseRunwayMonths !== null && baseRunwayMonths < 6) {
    risks.push({
      code: "RISK_SHORT_RUNWAY",
      severity: "WARNING",
      title: `Tight Cash Runway (${baseRunwayMonths} months)`,
      detail:
        "Under 6 months runway leaves minimal buffer for sales cycles or product pivots.",
    });
  }

  if (worst.monthsSurvived < 6) {
    risks.push({
      code: "RISK_WORST_CASE_DEPLETION",
      severity: "WARNING",
      title: `Worst-Case Depletion in Month ${worst.monthsSurvived + 1}`,
      detail:
        "If revenue stagnates and costs rise 12%, cash depletes before Month 6.",
    });
  }

  if (
    totalMonthlyBurnOutflow > 0 &&
    profile.monthlyBudget / totalMonthlyBurnOutflow > 0.5 &&
    netMonthlyBurn > 0
  ) {
    risks.push({
      code: "RISK_MARKETING_OVERBURN",
      severity: "WARNING",
      title: "Marketing Exceeds 50% of Cash Burn",
      detail:
        "Marketing spend dominates total outflow while net burn is positive. Shift weight toward zero-CAC referral loops.",
    });
  }

  if (risks.length === 0) {
    risks.push({
      code: "RISK_RUNWAY_HEALTHY",
      severity: "SAFE",
      title:
        netMonthlyBurn <= 0
          ? "Cashflow Positive Operations"
          : `Healthy ${baseRunwayMonths}+ Month Cash Buffer`,
      detail:
        "No immediate insolvency risks detected across 3, 6, and 12-month projections.",
    });
  }

  const recoveryRecommendations: string[] = [];
  if (netMonthlyBurn > 0) {
    const targetSafeBurn = Math.floor(params.cashOnHand / 12);
    const neededCut = Math.max(0, netMonthlyBurn - targetSafeBurn);
    if (neededCut > 0) {
      recoveryRecommendations.push(
        `Trim ₹${neededCut.toLocaleString("en-IN")}/mo in fixed/low-ROI spend (or add ${Math.ceil(neededCut / Math.max(report.unitEconomics.grossProfitPerOrder, 1))} extra orders/mo) to lock in a full 12-month safety runway.`
      );
    }
  }
  if (monthlyOrderGap > 0) {
    recoveryRecommendations.push(
      `Add +${monthlyOrderGap} monthly orders (reaching ${breakEvenMonthlyOrders} total/mo) to hit cashflow break-even at ₹${breakEvenMonthlyRevenue.toLocaleString("en-IN")}/mo revenue.`
    );
  }
  recoveryRecommendations.push(
    `Double down on ${report.channelAllocations[0].name} (${report.channelAllocations[0].sharePct}%) where estimated CAC (~₹${report.channelAllocations[0].estimatedCac}) preserves cash runway.`
  );

  let survivalScore = 62;
  if (netMonthlyBurn <= 0) survivalScore = 94;
  else if (baseRunwayMonths !== null) {
    if (baseRunwayMonths >= 12) survivalScore += 22;
    else if (baseRunwayMonths >= 6) survivalScore += 8;
    else if (baseRunwayMonths < 3) survivalScore -= 28;
    else survivalScore -= 12;
  }
  if (worst.status === "SURVIVES") survivalScore += 8;
  if (worst.status === "DEPLETED") survivalScore -= 10;
  survivalScore = Math.max(15, Math.min(98, survivalScore));

  const healthBadge: SurvivalReport["healthBadge"] =
    survivalScore >= 75 ? "RESILIENT" : survivalScore >= 48 ? "CAUTION" : "CRITICAL_RISK";

  const competitorBenchmark = buildCompetitorBenchmark(
    profile,
    report,
    params.competitorsText ?? ""
  );

  return {
    currentMonthlyRevenue,
    currentMonthlyGrossProfit,
    totalMonthlyBurnOutflow,
    netMonthlyBurn,
    baseRunwayMonths,
    breakEvenMonthlyRevenue,
    breakEvenMonthlyOrders,
    monthlyOrderGap,
    survivalScore,
    healthBadge,
    forecasts: { best, normal, worst },
    risks,
    recoveryRecommendations,
    competitorBenchmark,
  };
}
