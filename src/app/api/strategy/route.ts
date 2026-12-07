import { NextRequest, NextResponse } from "next/server";
import { runDecisionEngine } from "@/lib/decision-engine";
import { generateContextAwareStrategy } from "@/lib/gemini-service";
import { checkRateLimit } from "@/lib/rate-limit";
import { FounderProfileSchema } from "@/lib/validation";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = checkRateLimit(`strategy:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429 }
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

  const report = runDecisionEngine(parsed.data);
  const strategy = await generateContextAwareStrategy(parsed.data, report);

  return NextResponse.json({
    report,
    strategy,
  });
}
