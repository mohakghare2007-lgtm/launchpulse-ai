import { NextRequest, NextResponse } from "next/server";
import { stableCacheKey, TtlCache } from "@/lib/cache";
import { runDecisionEngine } from "@/lib/decision-engine";
import { generateSurvivalAiSummary } from "@/lib/gemini-service";
import { guardAndValidateJson } from "@/lib/request-guard";
import { runSurvivalEngine, type SurvivalReport } from "@/lib/survival-engine";
import { SurvivalRequestSchema } from "@/lib/validation";

export const maxDuration = 60;

interface CachedSurvivalResponse {
  survival: SurvivalReport;
  aiAdvisorNote: string;
  engineMode: "GEMINI_LIVE" | "DETERMINISTIC_FALLBACK";
}

const survivalCache = new TtlCache<CachedSurvivalResponse>(100, 5 * 60_000);

export async function POST(request: NextRequest) {
  const guard = await guardAndValidateJson(request, {
    routePrefix: "survival",
    rateLimitMax: 30,
    schema: SurvivalRequestSchema,
    validationErrorMessage: "Please fix the highlighted survival input fields.",
    rateLimitMessage: "Too many requests. Please wait a moment.",
  });

  if (!guard.ok) {
    return NextResponse.json(guard.body, {
      status: guard.status,
      headers: guard.headers,
    });
  }

  const { profile, cashOnHand, monthlyFixedCosts, monthlyGrowthRatePct, competitorsText } =
    guard.data;

  const cacheKey = stableCacheKey("survival", {
    startup: profile.startupName,
    model: profile.businessModel,
    budget: profile.monthlyBudget,
    price: profile.productPrice,
    margin: profile.grossMarginPct,
    customers: profile.monthlyCustomers,
    cashOnHand,
    monthlyFixedCosts,
    monthlyGrowthRatePct,
    competitorsText,
  });

  const cached = survivalCache.get(cacheKey);
  if (cached) {
    return NextResponse.json(cached, { headers: { "X-Cache": "HIT" } });
  }

  const decisionReport = runDecisionEngine(profile);
  const survival = runSurvivalEngine(profile, decisionReport, {
    cashOnHand,
    monthlyFixedCosts,
    monthlyGrowthRatePct,
    competitorsText,
  });

  const aiOutcome = await generateSurvivalAiSummary(profile, survival);
  const responsePayload: CachedSurvivalResponse = {
    survival,
    aiAdvisorNote: aiOutcome.note,
    engineMode: aiOutcome.engineMode,
  };

  if (aiOutcome.engineMode === "GEMINI_LIVE") {
    survivalCache.set(cacheKey, responsePayload);
  }

  return NextResponse.json(responsePayload, { headers: { "X-Cache": "MISS" } });
}
