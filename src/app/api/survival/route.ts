import { NextRequest, NextResponse } from "next/server";
import { stableCacheKey, TtlCache } from "@/lib/cache";
import { runDecisionEngine } from "@/lib/decision-engine";
import { generateSurvivalAiSummary } from "@/lib/gemini-service";
import { checkRateLimit } from "@/lib/rate-limit";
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
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = checkRateLimit(`survival:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload received." },
      { status: 400 }
    );
  }

  const parsed = SurvivalRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted survival input fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { profile, cashOnHand, monthlyFixedCosts, monthlyGrowthRatePct, competitorsText } =
    parsed.data;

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
