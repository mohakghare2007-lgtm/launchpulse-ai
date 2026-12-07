import assert from "node:assert/strict";
import test from "node:test";
import { runDecisionEngine, simulateWhatIf } from "../src/lib/decision-engine.ts";
import { STARTUP_PRESETS } from "../src/lib/validation.ts";

test("RULE_MIN_PAID_BUDGET blocks paid ads below ₹8,000 and sums allocations to 100%", () => {
  const report = runDecisionEngine(STARTUP_PRESETS[0].data); // ₹4,000/mo

  const metaAds = report.channelAllocations.find((c) => c.id === "meta_paid_ads");
  const googleAds = report.channelAllocations.find((c) => c.id === "google_search_ads");
  assert.equal(metaAds?.sharePct, 0);
  assert.equal(metaAds?.blockedByRule, true);
  assert.equal(googleAds?.sharePct, 0);
  assert.equal(googleAds?.blockedByRule, true);

  const totalPct = report.channelAllocations.reduce((sum, ch) => sum + ch.sharePct, 0);
  assert.equal(totalPct, 100);
  assert.ok(report.guardrailsTriggered.some((g) => g.code === "RULE_MIN_PAID_BUDGET"));
});

test("Detects OFFER_CONVERSION_TRUST bottleneck when visit-to-lead < 3%", () => {
  const report = runDecisionEngine(STARTUP_PRESETS[1].data); // 2400 visitors, 36 leads = 1.5%
  assert.equal(report.funnelDiagnosis.bottleneck, "OFFER_CONVERSION_TRUST");
  assert.equal(report.funnelDiagnosis.visitToLeadPct, 1.5);
  assert.ok(report.guardrailsTriggered.some((g) => g.code === "RULE_FIX_LEAK_BEFORE_SCALE"));
  assert.equal(report.channelAllocations[0].id, "linkedin_authority");
});

test("Freezes paid ads in IDEA_PRELAUNCH regardless of high budget", () => {
  const report = runDecisionEngine({
    ...STARTUP_PRESETS[1].data,
    stage: "IDEA_PRELAUNCH",
    monthlyBudget: 50000,
  });

  const metaAds = report.channelAllocations.find((c) => c.id === "meta_paid_ads");
  const googleAds = report.channelAllocations.find((c) => c.id === "google_search_ads");
  assert.equal(metaAds?.sharePct, 0);
  assert.equal(googleAds?.sharePct, 0);
  assert.ok(report.guardrailsTriggered.some((g) => g.code === "RULE_PRELAUNCH_NO_ADS"));
});

test("Detects TOP_OF_FUNNEL_REACH when monthly visitors < 500", () => {
  const report = runDecisionEngine({
    ...STARTUP_PRESETS[2].data, // 350 visitors
    stage: "EARLY_TRACTION",
  });
  assert.equal(report.funnelDiagnosis.bottleneck, "TOP_OF_FUNNEL_REACH");
});

test("Detects SALES_FOLLOWUP_CLOSE when visit-to-lead >= 3% but lead-to-close < 15%", () => {
  const report = runDecisionEngine({
    ...STARTUP_PRESETS[0].data,
    monthlyVisitors: 1000,
    monthlyLeads: 100, // 10%
    monthlyCustomers: 5, // 5% close rate
    monthlyBudget: 12000,
  });
  assert.equal(report.funnelDiagnosis.bottleneck, "SALES_FOLLOWUP_CLOSE");
  assert.ok(report.guardrailsTriggered.some((g) => g.code === "RULE_FIX_LEAK_BEFORE_SCALE"));
});

test("Handles zero baseline funnel data and zero marketing budget gracefully", () => {
  const report = runDecisionEngine({
    ...STARTUP_PRESETS[0].data,
    monthlyBudget: 0,
    monthlyVisitors: 0,
    monthlyLeads: 0,
    monthlyCustomers: 0,
  });

  assert.equal(report.funnelDiagnosis.bottleneck, "NO_BASELINE_DATA");
  assert.equal(report.unitEconomics.breakEvenOrders, 0);
  assert.ok(report.unitEconomics.projectedNewCustomers > 0);
});

test("What-If simulator improves effective CAC and customer count with conversion lift", () => {
  const profile = STARTUP_PRESETS[0].data;
  const report = runDecisionEngine(profile);
  const sim = simulateWhatIf(profile, report, 2.0, 8000);

  assert.ok(sim.effectiveCac < report.unitEconomics.estimatedBlendedCac);
  assert.ok(sim.projectedCustomers > 0);
});
