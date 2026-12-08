import { NextRequest, NextResponse } from "next/server";
import { stableCacheKey, TtlCache } from "@/lib/cache";
import { runDecisionEngine } from "@/lib/decision-engine";
import { critiqueAndRewriteCopy, type CritiqueResult } from "@/lib/gemini-service";
import { guardAndValidateJson } from "@/lib/request-guard";
import { CritiqueRequestSchema } from "@/lib/validation";

export const maxDuration = 60;

const critiqueCache = new TtlCache<{ critique: CritiqueResult }>(100, 5 * 60_000);

export async function POST(request: NextRequest) {
  const guard = await guardAndValidateJson(request, {
    routePrefix: "critique",
    rateLimitMax: 30,
    schema: CritiqueRequestSchema,
    validationErrorMessage:
      "Please provide valid startup profile details and draft copy (min 12 chars).",
  });

  if (!guard.ok) {
    return NextResponse.json(guard.body, {
      status: guard.status,
      headers: guard.headers,
    });
  }

  const cacheKey = stableCacheKey("critique", {
    channel: guard.data.channel,
    draftCopy: guard.data.draftCopy,
    startupName: guard.data.profile.startupName,
    targetAudience: guard.data.profile.targetAudience,
  });
  const cached = critiqueCache.get(cacheKey);
  if (cached) {
    return NextResponse.json(cached, { headers: { "X-Cache": "HIT" } });
  }

  const report = runDecisionEngine(guard.data.profile);
  const critique = await critiqueAndRewriteCopy(guard.data, report);
  const payload = { critique };

  if (critique.engineMode === "GEMINI_LIVE") {
    critiqueCache.set(cacheKey, payload);
  }

  return NextResponse.json(payload, { headers: { "X-Cache": "MISS" } });
}
