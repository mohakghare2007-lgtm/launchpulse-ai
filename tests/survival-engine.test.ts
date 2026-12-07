import assert from "node:assert/strict";
import test from "node:test";
import { runDecisionEngine } from "../src/lib/decision-engine.ts";
import { buildFallbackChatReply } from "../src/lib/gemini-service.ts";
import { runSurvivalEngine } from "../src/lib/survival-engine.ts";
import { STARTUP_PRESETS, SurvivalRequestSchema } from "../src/lib/validation.ts";

test("Survival Predictor computes 3, 6, 12-month forecasts with Best >= Normal >= Worst", () => {
  const profile = STARTUP_PRESETS[0].data;
  const report = runDecisionEngine(profile);
  const survival = runSurvivalEngine(profile, report, {
    cashOnHand: 250000,
    monthlyFixedCosts: 30000,
    monthlyGrowthRatePct: 12,
  });

  assert.equal(survival.forecasts.best.monthlyCashPoints.length, 13);
  assert.ok(survival.forecasts.best.month12Cash >= survival.forecasts.normal.month12Cash);
  assert.ok(survival.forecasts.normal.month12Cash >= survival.forecasts.worst.month12Cash);
  assert.ok(survival.breakEvenMonthlyOrders > 0);
});

test("Survival Predictor detects RISK_CRITICAL_RUNWAY when cash runway < 3 months", () => {
  const profile = {
    ...STARTUP_PRESETS[0].data,
    monthlyCustomers: 2, // tiny revenue
    monthlyBudget: 15000,
  };
  const report = runDecisionEngine(profile);
  const survival = runSurvivalEngine(profile, report, {
    cashOnHand: 80000,
    monthlyFixedCosts: 40000,
    monthlyGrowthRatePct: 2,
  });

  assert.ok(survival.baseRunwayMonths !== null && survival.baseRunwayMonths < 3);
  assert.ok(survival.risks.some((r) => r.code === "RISK_CRITICAL_RUNWAY"));
  assert.ok(survival.recoveryRecommendations.length >= 2);
});

test("Survival Predictor marks profitable cashflow-positive startups as RESILIENT", () => {
  const profile = {
    ...STARTUP_PRESETS[1].data, // high margin SaaS
    monthlyCustomers: 50, // ₹124,950 revenue * 82% = ~₹102k gross profit
    monthlyBudget: 20000,
  };
  const report = runDecisionEngine(profile);
  const survival = runSurvivalEngine(profile, report, {
    cashOnHand: 500000,
    monthlyFixedCosts: 30000,
    monthlyGrowthRatePct: 15,
  });

  assert.ok(survival.netMonthlyBurn <= 0);
  assert.equal(survival.baseRunwayMonths, null);
  assert.equal(survival.healthBadge, "RESILIENT");
});

test("Competitor Benchmark compares user startup against industry peers and custom competitors", () => {
  const profile = STARTUP_PRESETS[0].data;
  const report = runDecisionEngine(profile);
  const survival = runSurvivalEngine(profile, report, {
    cashOnHand: 250000,
    monthlyFixedCosts: 30000,
    monthlyGrowthRatePct: 12,
    competitorsText: "Blue Tokai, Sleepy Owl",
  });

  assert.deepEqual(survival.competitorBenchmark.referenceCompetitors, [
    "Blue Tokai",
    "Sleepy Owl",
  ]);
  assert.equal(survival.competitorBenchmark.metrics.length, 5);
  assert.ok(
    survival.competitorBenchmark.metrics.some((m) => m.metric === "Blended CAC")
  );
  assert.ok(survival.competitorBenchmark.competitiveScore >= 20);
});

test("SurvivalRequestSchema rejects negative cash or extreme growth rates", () => {
  const bad = SurvivalRequestSchema.safeParse({
    profile: STARTUP_PRESETS[0].data,
    cashOnHand: -100,
    monthlyFixedCosts: 20000,
    monthlyGrowthRatePct: 10,
  });
  assert.equal(bad.success, false);
});

test("PulseBot respects 'in short' and responds naturally to casual greetings", () => {
  const profile = STARTUP_PRESETS[0].data;
  const report = runDecisionEngine(profile);

  const hi = buildFallbackChatReply("hi", profile, report);
  assert.ok(hi.answer.toLowerCase().includes("hi"));

  const shortReply = buildFallbackChatReply("explain survival runway in short", profile, report);
  assert.ok(shortReply.answer.length <= 185);
});
