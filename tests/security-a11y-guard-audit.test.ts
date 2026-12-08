import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { resetRateLimitsForTest } from "../src/lib/rate-limit.ts";
import { guardAndValidateJson } from "../src/lib/request-guard.ts";
import { sanitizeErrorReason } from "../src/lib/gemini-service.ts";
import { runDecisionEngine } from "../src/lib/decision-engine.ts";
import { runSurvivalEngine } from "../src/lib/survival-engine.ts";
import { buildUtmUrl } from "../src/lib/utm.ts";
import {
  FounderProfileSchema,
  STARTUP_PRESETS,
  type BusinessModel,
} from "../src/lib/validation.ts";

const ROOT = process.cwd();

test("guardAndValidateJson enforces 32 KB payload limit with HTTP 413", async () => {
  resetRateLimitsForTest();
  const hugePayload = JSON.stringify({
    ...STARTUP_PRESETS[0].data,
    tagline: "x".repeat(40_000),
  });
  const req = new Request("http://localhost/api/strategy", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.1" },
    body: hugePayload,
  });

  const res = await guardAndValidateJson(req, {
    routePrefix: "guard-413",
    schema: FounderProfileSchema,
    validationErrorMessage: "Invalid fields",
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.status, 413);
});

test("guardAndValidateJson rejects malformed JSON and Zod errors with HTTP 400", async () => {
  resetRateLimitsForTest();
  const badJsonReq = new Request("http://localhost/api/strategy", {
    method: "POST",
    headers: { "x-forwarded-for": "10.0.0.2" },
    body: "{bad-json",
  });
  const badJsonRes = await guardAndValidateJson(badJsonReq, {
    routePrefix: "guard-json",
    schema: FounderProfileSchema,
    validationErrorMessage: "Invalid fields",
  });
  assert.equal(badJsonRes.ok, false);
  if (!badJsonRes.ok) assert.equal(badJsonRes.status, 400);

  const invalidSchemaReq = new Request("http://localhost/api/strategy", {
    method: "POST",
    headers: { "x-forwarded-for": "10.0.0.3" },
    body: JSON.stringify({ ...STARTUP_PRESETS[0].data, monthlyBudget: -10 }),
  });
  const invalidSchemaRes = await guardAndValidateJson(invalidSchemaReq, {
    routePrefix: "guard-zod",
    schema: FounderProfileSchema,
    validationErrorMessage: "Invalid fields",
  });
  assert.equal(invalidSchemaRes.ok, false);
  if (!invalidSchemaRes.ok) {
    assert.equal(invalidSchemaRes.status, 400);
    assert.ok(invalidSchemaRes.body.fieldErrors?.monthlyBudget);
  }
});

test("guardAndValidateJson enforces per-IP rate limiting (429) and accepts valid payloads", async () => {
  resetRateLimitsForTest();
  const makeValidReq = () =>
    new Request("http://localhost/api/strategy", {
      method: "POST",
      headers: { "x-forwarded-for": "10.0.0.4" },
      body: JSON.stringify(STARTUP_PRESETS[0].data),
    });

  const okRes = await guardAndValidateJson(makeValidReq(), {
    routePrefix: "guard-rate",
    rateLimitMax: 2,
    schema: FounderProfileSchema,
    validationErrorMessage: "Invalid fields",
  });
  assert.equal(okRes.ok, true);

  await guardAndValidateJson(makeValidReq(), {
    routePrefix: "guard-rate",
    rateLimitMax: 2,
    schema: FounderProfileSchema,
    validationErrorMessage: "Invalid fields",
  });

  const limitedRes = await guardAndValidateJson(makeValidReq(), {
    routePrefix: "guard-rate",
    rateLimitMax: 2,
    schema: FounderProfileSchema,
    validationErrorMessage: "Invalid fields",
  });
  assert.equal(limitedRes.ok, false);
  if (!limitedRes.ok) {
    assert.equal(limitedRes.status, 429);
    assert.ok(Number(limitedRes.headers?.["Retry-After"]) >= 1);
  }
  resetRateLimitsForTest();
});

test("Security headers and accessibility landmarks/motion rules are present in config and UI", () => {
  const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
  for (const header of [
    "Content-Security-Policy",
    "Strict-Transport-Security",
    "X-Frame-Options",
    "X-Content-Type-Options",
    "Cross-Origin-Opener-Policy",
  ]) {
    assert.ok(nextConfig.includes(header), `Missing security header: ${header}`);
  }

  const globalsCss = fs.readFileSync(path.join(ROOT, "src/app/globals.css"), "utf8");
  assert.ok(globalsCss.includes("prefers-reduced-motion: reduce"));

  const pageTsx = fs.readFileSync(path.join(ROOT, "src/app/page.tsx"), "utf8");
  const sidebarTsx = fs.readFileSync(path.join(ROOT, "src/components/CommandSidebar.tsx"), "utf8");
  assert.ok(pageTsx.includes("Skip to main content"));
  assert.ok(sidebarTsx.includes('role="tablist"'));
  assert.ok(pageTsx.includes('role="tabpanel"'));

  const landingTsx = fs.readFileSync(path.join(ROOT, "src/components/LandingHero.tsx"), "utf8");
  const pillarsTsx = fs.readFileSync(path.join(ROOT, "src/components/LandingPillars.tsx"), "utf8");
  assert.ok(!/<div[^>]*onClick=/i.test(landingTsx) && !/<div[^>]*onClick=/i.test(pillarsTsx), "Landing sections must use semantic buttons, not div onClick");

  const chartTsx = fs.readFileSync(path.join(ROOT, "src/components/RunwayTrajectoryChart.tsx"), "utf8");
  assert.ok(chartTsx.includes("<title") && chartTsx.includes("<desc"), "SVG chart must include accessible title & desc");

  const survivalTsx = fs.readFileSync(path.join(ROOT, "src/components/SurvivalBenchmarkPanel.tsx"), "utf8");
  assert.ok(survivalTsx.includes('<th scope="col"') && survivalTsx.includes("<caption"), "Forecast table must use caption & col scopes");

  const twinTsx = fs.readFileSync(path.join(ROOT, "src/components/DigitalTwinSimulator.tsx"), "utf8");
  assert.ok(twinTsx.includes("aria-valuetext"), "Range sliders must declare aria-valuetext");
});

test("Security & Code Hygiene: zero eslint-disable/ts-ignore, XSS UTM blocked, API keys redacted", () => {
  const walkTs = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walkTs(full) : full.endsWith(".ts") || full.endsWith(".tsx") ? [full] : [];
    });

  for (const file of walkTs(path.join(ROOT, "src"))) {
    const src = fs.readFileSync(file, "utf8");
    assert.ok(!src.includes("eslint-disable"), `Unexpected eslint-disable in ${file}`);
    assert.ok(!src.includes("@ts-ignore"), `Unexpected @ts-ignore in ${file}`);
    assert.ok(!/:\s*any\b|\bas\s+any\b|<any>/.test(src), `Unexpected explicit any in ${file}`);
  }

  const safeUtm = buildUtmUrl({
    baseUrl: "javascript:alert(document.cookie)",
    source: "ig",
    medium: "reel",
    campaign: "test",
  });
  assert.ok(!safeUtm.toLowerCase().startsWith("javascript:"), "javascript: URL must be rejected");
  assert.ok(safeUtm.startsWith("https://"), "Rejected scheme must fall back to https://");

  const redacted = sanitizeErrorReason(new Error("Invalid key AIzaSyD_FakeSecretToken12345"));
  assert.ok(!redacted.includes("AIzaSyD"), "Google API keys must never appear in error strings");
  assert.ok(redacted.includes("[REDACTED_KEY]"));
});

test("Decision & Survival engines support all 4 industry business models accurately", () => {
  const models: BusinessModel[] = ["D2C_ECOMMERCE", "B2B_SAAS", "LOCAL_SERVICE", "EDTECH_CREATOR"];
  for (const model of models) {
    const profile = { ...STARTUP_PRESETS[0].data, businessModel: model };
    const report = runDecisionEngine(profile);
    assert.equal(report.channelAllocations.reduce((s, c) => s + c.sharePct, 0), 100);
    const survival = runSurvivalEngine(profile, report, {
      cashOnHand: 300000,
      monthlyFixedCosts: 25000,
      monthlyGrowthRatePct: 10,
    });
    assert.ok(survival.competitorBenchmark.fieldLabel.length > 0);
    assert.ok(survival.forecasts.best.month12Cash >= survival.forecasts.worst.month12Cash);
  }
});
