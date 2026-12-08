import { NextRequest, NextResponse } from "next/server";
import { stableCacheKey, TtlCache } from "@/lib/cache";
import { runDecisionEngine } from "@/lib/decision-engine";
import { answerFounderQuestion, type ChatReply } from "@/lib/gemini-service";
import { guardAndValidateJson } from "@/lib/request-guard";
import { ChatRequestSchema } from "@/lib/validation";

export const maxDuration = 60;

const chatCache = new TtlCache<ChatReply>(100, 5 * 60_000);

export async function POST(request: NextRequest) {
  const guard = await guardAndValidateJson(request, {
    routePrefix: "chat",
    rateLimitMax: 35,
    schema: ChatRequestSchema,
    validationErrorMessage: "Please enter a valid question (2–600 characters).",
    rateLimitMessage: "Too many chat requests. Please wait a moment.",
  });

  if (!guard.ok) {
    return NextResponse.json(guard.body, {
      status: guard.status,
      headers: guard.headers,
    });
  }

  const { question, profile } = guard.data;
  const report = profile ? runDecisionEngine(profile) : undefined;
  const cacheKey = stableCacheKey("chat", {
    q: question.trim().toLowerCase(),
    startup: profile?.startupName ?? "",
    budget: profile?.monthlyBudget ?? 0,
    stage: profile?.stage ?? "",
  });

  const cached = chatCache.get(cacheKey);
  if (cached) {
    return NextResponse.json({ reply: cached }, { headers: { "X-Cache": "HIT" } });
  }

  const reply = await answerFounderQuestion(question, profile, report);
  if (reply.engineMode === "GEMINI_LIVE") {
    chatCache.set(cacheKey, reply);
  }

  return NextResponse.json({ reply }, { headers: { "X-Cache": "MISS" } });
}
