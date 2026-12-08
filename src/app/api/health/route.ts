import { NextRequest, NextResponse } from "next/server";
import { probeGeminiHealth } from "@/lib/gemini-service";

export async function GET(request: NextRequest) {
  const shouldProbe = request.nextUrl.searchParams.get("probe") === "1";
  const geminiProbe = shouldProbe ? await probeGeminiHealth() : undefined;

  return NextResponse.json({
    status: "ok",
    service: "LaunchPulse AI",
    vertical: "Industries",
    googleServices: [
      "@google/genai",
      "gemini-flash-lite-latest",
      "gemini-2.0-flash",
      "gemini-flash-latest",
    ],
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    ...(geminiProbe ? { geminiProbe } : {}),
    timestamp: new Date().toISOString(),
  });
}
