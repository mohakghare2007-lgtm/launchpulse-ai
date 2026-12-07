import { NextRequest, NextResponse } from "next/server";
import { stableCacheKey, TtlCache } from "@/lib/cache";
import { runDecisionEngine } from "@/lib/decision-engine";
import { critiqueAndRewriteCopy, type CritiqueResult } from "@/lib/gemini-service";
import { checkRateLimit } from "@/lib/rate-limit";
import { CritiqueRequestSchema } from "@/lib/validation";

export const maxDuration = 60;

const critiqueCache = new TtlCache<{ critique: CritiqueResult }>(100, 5 * 60_000);

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = checkRateLimit(`critique:${clientIp}`, 30, 60_000);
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

  const parsed = CritiqueRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please provide valid startup profile details and draft copy (min 12 chars).",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const cacheKey = stableCacheKey("critique", {
    channel: parsed.data.channel,
    draftCopy: parsed.data.draftCopy,
    startupName: parsed.data.profile.startupName,
    targetAudience: parsed.data.profile.targetAudience,
  });
  const cached = critiqueCache.get(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "X-Cache": "HIT" },
    });
  }

  const report = runDecisionEngine(parsed.data.profile);
  const critique = await critiqueAndRewriteCopy(parsed.data, report);
  const payload = { critique };

  if (critique.engineMode === "GEMINI_LIVE") {
    critiqueCache.set(cacheKey, payload);
  }

  return NextResponse.json(payload, {
    headers: { "X-Cache": "MISS" },
  });
}
