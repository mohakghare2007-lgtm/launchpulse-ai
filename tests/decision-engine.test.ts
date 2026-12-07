import assert from "node:assert/strict";
import test from "node:test";
import { runDecisionEngine, simulateWhatIf } from "../src/lib/decision-engine.ts";
import { buildUtmUrl, calendarToCsv, strategyToMarkdown } from "../src/lib/utm.ts";
import {
  CritiqueRequestSchema,
  FounderProfileSchema,
  STARTUP_PRESETS,
} from "../src/lib/validation.ts";

test("Decision Engine enforces RULE_MIN_PAID_BUDGET below ₹8,000 and sums channels to 100%", () => {
  const d2cLowBudget = STARTUP_PRESETS[0].data; // ₹4,000/mo
  const report = runDecisionEngine(d2cLowBudget);

  const metaAds = report.channelAllocations.find((c) => c.id === "meta_paid_ads");
  const googleAds = report.channelAllocations.find((c) => c.id === "google_search_ads");
  assert.equal(metaAds?.sharePct, 0);
  assert.equal(metaAds?.blockedByRule, true);
  assert.equal(googleAds?.sharePct, 0);
  assert.equal(googleAds?.blockedByRule, true);

  const totalPct = report.channelAllocations.reduce((sum, ch) => sum + ch.sharePct, 0);
  assert.equal(totalPct, 100);
  assert.ok(
    report.guardrailsTriggered.some((g) => g.code === "RULE_MIN_PAID_BUDGET"),
    "Expected RULE_MIN_PAID_BUDGET guardrail to trigger"
  );
});

test("Decision Engine detects OFFER_CONVERSION_TRUST bottleneck when visit-to-lead < 3%", () => {
  const b2bSaas = STARTUP_PRESETS[1].data; // 2400 visitors, 36 leads = 1.5%
  const report = runDecisionEngine(b2bSaas);

  assert.equal(report.funnelDiagnosis.bottleneck, "OFFER_CONVERSION_TRUST");
  assert.equal(report.funnelDiagnosis.visitToLeadPct, 1.5);
  assert.ok(
    report.guardrailsTriggered.some((g) => g.code === "RULE_FIX_LEAK_BEFORE_SCALE"),
    "Expected RULE_FIX_LEAK_BEFORE_SCALE guardrail"
  );

  // LinkedIn should lead for B2B SaaS
  assert.equal(report.channelAllocations[0].id, "linkedin_authority");
});

test("Decision Engine freezes paid ads in IDEA_PRELAUNCH regardless of budget", () => {
  const prelaunchHighBudget = {
    ...STARTUP_PRESETS[1].data,
    stage: "IDEA_PRELAUNCH" as const,
    monthlyBudget: 50000,
  };
  const report = runDecisionEngine(prelaunchHighBudget);

  const metaAds = report.channelAllocations.find((c) => c.id === "meta_paid_ads");
  const googleAds = report.channelAllocations.find((c) => c.id === "google_search_ads");
  assert.equal(metaAds?.sharePct, 0);
  assert.equal(googleAds?.sharePct, 0);
  assert.ok(report.guardrailsTriggered.some((g) => g.code === "RULE_PRELAUNCH_NO_ADS"));
});

test("Validation rejects negative budget, invalid margin, and overly short copy", () => {
  const invalidProfile = FounderProfileSchema.safeParse({
    ...STARTUP_PRESETS[0].data,
    monthlyBudget: -500,
    grossMarginPct: 99,
  });
  assert.equal(invalidProfile.success, false);

  const invalidCritique = CritiqueRequestSchema.safeParse({
    profile: STARTUP_PRESETS[0].data,
    channel: "LinkedIn Post",
    draftCopy: "hi",
  });
  assert.equal(invalidCritique.success, false);
});

test("What-If simulator and UTM builder produce valid tracked outputs", () => {
  const profile = STARTUP_PRESETS[0].data;
  const report = runDecisionEngine(profile);
  const sim = simulateWhatIf(profile, report, 2.0, 8000);

  assert.ok(sim.effectiveCac < report.unitEconomics.estimatedBlendedCac);
  assert.ok(sim.projectedCustomers > 0);

  const utm = buildUtmUrl({
    baseUrl: "beansprint.in",
    source: "Instagram Reels",
    medium: "Organic Video",
    campaign: "Launch Week 1",
    content: "Hook A",
  });
  assert.equal(
    utm,
    "https://beansprint.in/?utm_source=instagram_reels&utm_medium=organic_video&utm_campaign=launch_week_1&utm_content=hook_a"
  );

  const csv = calendarToCsv([
    {
      day: 1,
      channel: "Instagram Reels",
      format: "Reel",
      hook: 'Save "50%" today',
      body: "Demo body",
      cta: "Tap link",
      bestTimeIst: "7:00 PM IST",
      kpiToTrack: "CTR",
    },
  ]);
  assert.ok(csv.includes('"Save ""50%"" today"'));

  const md = strategyToMarkdown(profile, report, {
    engineMode: "DETERMINISTIC_FALLBACK",
    positioningStatement: "Test positioning",
    primaryAngle: "Test angle",
    abHeadlines: ["H1"],
    sevenDayCalendar: [],
    quickWins48h: ["Q1"],
  });
  assert.ok(md.includes("BeanSprint"));
});
