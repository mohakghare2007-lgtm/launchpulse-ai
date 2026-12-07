import { NextRequest, NextResponse } from "next/server";
import { stableCacheKey, TtlCache } from "@/lib/cache";
import { runDecisionEngine, type DecisionReport } from "@/lib/decision-engine";
import { generateContextAwareStrategy } from "@/lib/gemini-service";
import { checkRateLimit } from "@/lib/rate-limit";
import type { GeneratedStrategy } from "@/lib/utm";
import { FounderProfileSchema } from "@/lib/validation";

export const maxDuration = 60;

interface CachedStrategyPayload {
  report: DecisionReport;
  strategy: GeneratedStrategy;
}

const strategyCache = new TtlCache<CachedStrategyPayload>(100, 5 * 60_000);

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = checkRateLimit(`strategy:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute and try again." },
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

  const parsed = FounderProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted input fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const cacheKey = stableCacheKey("strategy", parsed.data);
  const cached = strategyCache.get(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "X-Cache": "HIT" },
    });
  }

  const report = runDecisionEngine(parsed.data);
  const strategy = await generateContextAwareStrategy(parsed.data, report);
  const result: CachedStrategyPayload = { report, strategy };

  // Cache live Gemini results; avoid pinning transient fallback errors long-term
  if (strategy.engineMode === "GEMINI_LIVE") {
    strategyCache.set(cacheKey, result);
  }

  return NextResponse.json(result, {
    headers: { "X-Cache": "MISS" },
  });
}
