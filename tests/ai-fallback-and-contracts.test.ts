import assert from "node:assert/strict";
import test from "node:test";
import { runDecisionEngine } from "../src/lib/decision-engine.ts";
import {
  answerFounderQuestion,
  buildFallbackChatReply,
  buildFallbackCritique,
  buildFallbackStrategy,
  generateContextAwareStrategy,
  probeGeminiHealth,
} from "../src/lib/gemini-service.ts";
import { strategyToMarkdown } from "../src/lib/utm.ts";
import { ChatRequestSchema, STARTUP_PRESETS } from "../src/lib/validation.ts";

test("Fallback strategy produces 7 grounded days referencing active channels", () => {
  const profile = STARTUP_PRESETS[0].data;
  const report = runDecisionEngine(profile);
  const strategy = buildFallbackStrategy(profile, report, "Test mode");

  assert.equal(strategy.engineMode, "DETERMINISTIC_FALLBACK");
  assert.equal(strategy.sevenDayCalendar.length, 7);
  assert.equal(strategy.abHeadlines.length, 3);
  assert.ok(strategy.positioningStatement.includes(profile.startupName));
});

test("generateContextAwareStrategy gracefully falls back when GEMINI_API_KEY is unset", async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const profile = STARTUP_PRESETS[1].data;
    const report = runDecisionEngine(profile);
    const strategy = await generateContextAwareStrategy(profile, report);

    assert.equal(strategy.engineMode, "DETERMINISTIC_FALLBACK");
    assert.equal(strategy.engineReason, "GEMINI_API_KEY not set");
    assert.equal(strategy.sevenDayCalendar.length, 7);
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});

test("probeGeminiHealth reports unconfigured cleanly without throwing", async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const probe = await probeGeminiHealth();
    assert.equal(probe.configured, false);
    assert.equal(probe.reachable, false);
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});

test("Copy scorer scores specific persona + numbers + CTA draft higher than vague draft", () => {
  const profile = STARTUP_PRESETS[0].data;
  const report = runDecisionEngine(profile);

  const weak = buildFallbackCritique(
    {
      profile,
      channel: "Instagram Reels / Shorts",
      draftCopy: "We launched a great new startup product recently and everyone loves our awesome brand very much indeed!",
    },
    report
  );

  const strong = buildFallbackCritique(
    {
      profile,
      channel: "Instagram Reels / Shorts",
      draftCopy: "Hostel students in Pune: save ₹100 on zero-sugar cold brew in 2 minutes. Tap link to order today!",
    },
    report
  );

  assert.ok(strong.totalScore > weak.totalScore);
  assert.ok(weak.issuesDetected.length >= 2);
  assert.ok(strong.rewrittenCopy.includes(profile.startupName));
});

test("strategyToMarkdown exports all required brief sections", () => {
  const profile = STARTUP_PRESETS[0].data;
  const report = runDecisionEngine(profile);
  const strategy = buildFallbackStrategy(profile, report);
  const md = strategyToMarkdown(profile, report, strategy);

  assert.ok(md.includes("## 1. Unit Economics & Guardrails"));
  assert.ok(md.includes("## 2. Channel Allocation Plan"));
  assert.ok(md.includes("## 3. Positioning & A/B Headlines"));
  assert.ok(md.includes("## 4. 7-Day Execution Calendar"));
  assert.ok(md.includes(profile.startupName));
});

test("Rule engine produces consistent funnel warning when leads exceed visitors", () => {
  const report = runDecisionEngine({
    ...STARTUP_PRESETS[0].data,
    monthlyVisitors: 50,
    monthlyLeads: 120,
    monthlyCustomers: 20,
  });

  assert.ok(report.funnelDiagnosis.consistencyWarning !== null);
  assert.ok(report.guardrailsTriggered.some((g) => g.code === "RULE_FUNNEL_CONSISTENCY"));
});

test("PulseBot fallback answers unit economics and guardrail questions using startup context", () => {
  const profile = STARTUP_PRESETS[0].data;
  const report = runDecisionEngine(profile);

  const cacReply = buildFallbackChatReply("What is my 3:1 LTV:CAC and break-even?", profile, report);
  assert.ok(cacReply.answer.includes(profile.startupName));
  assert.ok(cacReply.answer.includes(`₹${report.unitEconomics.maxAffordableCac}`));

  const adsReply = buildFallbackChatReply("Why are paid ads blocked?", profile, report);
  assert.ok(adsReply.answer.includes("RULE_MIN_PAID_BUDGET"));

  const growReply = buildFallbackChatReply("can it help me to grow my business", profile, report);
  assert.ok(growReply.answer.toLowerCase().includes("yes"));
  assert.ok(growReply.answer.includes(report.channelAllocations[0].name));
});

test("answerFounderQuestion falls back cleanly when GEMINI_API_KEY is unset", async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const profile = STARTUP_PRESETS[1].data;
    const report = runDecisionEngine(profile);
    const reply = await answerFounderQuestion("Explain UTM links", profile, report);
    assert.equal(reply.engineMode, "DETERMINISTIC_FALLBACK");
    assert.ok(reply.answer.toLowerCase().includes("utm"));
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});

test("ChatRequestSchema rejects empty or 1-char questions", () => {
  assert.equal(ChatRequestSchema.safeParse({ question: "a" }).success, false);
  assert.equal(
    ChatRequestSchema.safeParse({ question: "What does CAC mean?" }).success,
    true
  );
});
