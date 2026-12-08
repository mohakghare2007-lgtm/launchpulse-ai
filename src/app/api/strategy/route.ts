import { NextRequest, NextResponse } from "next/server";
import { stableCacheKey, TtlCache } from "@/lib/cache";
import { runDecisionEngine, type DecisionReport } from "@/lib/decision-engine";
import { generateContextAwareStrategy } from "@/lib/gemini-service";
import { guardAndValidateJson } from "@/lib/request-guard";
import type { GeneratedStrategy } from "@/lib/utm";
import { FounderProfileSchema } from "@/lib/validation";

export const maxDuration = 60;

interface CachedStrategyPayload {
  report: DecisionReport;
  strategy: GeneratedStrategy;
}

const strategyCache = new TtlCache<CachedStrategyPayload>(100, 5 * 60_000);

export async function POST(request: NextRequest) {
  const guard = await guardAndValidateJson(request, {
    routePrefix: "strategy",
    rateLimitMax: 30,
    schema: FounderProfileSchema,
    validationErrorMessage: "Please fix the highlighted input fields.",
  });

  if (!guard.ok) {
    return NextResponse.json(guard.body, {
      status: guard.status,
      headers: guard.headers,
    });
  }

  const cacheKey = stableCacheKey("strategy", guard.data);
  const cached = strategyCache.get(cacheKey);
  if (cached) {
    return NextResponse.json(cached, { headers: { "X-Cache": "HIT" } });
  }

  const report = runDecisionEngine(guard.data);
  const strategy = await generateContextAwareStrategy(guard.data, report);
  const result: CachedStrategyPayload = { report, strategy };

  if (strategy.engineMode === "GEMINI_LIVE") {
    strategyCache.set(cacheKey, result);
  }

  return NextResponse.json(result, { headers: { "X-Cache": "MISS" } });
}
