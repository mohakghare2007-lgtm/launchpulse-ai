import { NextRequest, NextResponse } from "next/server";
import { stableCacheKey, TtlCache } from "@/lib/cache";
import { runDecisionEngine } from "@/lib/decision-engine";
import { answerFounderQuestion, type ChatReply } from "@/lib/gemini-service";
import { checkRateLimit } from "@/lib/rate-limit";
import { ChatRequestSchema } from "@/lib/validation";

export const maxDuration = 60;

const chatCache = new TtlCache<ChatReply>(100, 5 * 60_000);

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = checkRateLimit(`chat:${clientIp}`, 35, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many chat requests. Please wait a moment." },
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

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please enter a valid question (2–600 characters).",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { question, profile } = parsed.data;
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
