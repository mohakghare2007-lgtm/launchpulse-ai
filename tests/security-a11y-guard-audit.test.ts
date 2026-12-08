import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { resetRateLimitsForTest } from "../src/lib/rate-limit.ts";
import { guardAndValidateJson } from "../src/lib/request-guard.ts";
import { FounderProfileSchema, STARTUP_PRESETS } from "../src/lib/validation.ts";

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
  assert.ok(pageTsx.includes("Skip to main content"));
  assert.ok(pageTsx.includes('role="tablist"'));
  assert.ok(pageTsx.includes('role="tabpanel"'));

  const landingTsx = fs.readFileSync(path.join(ROOT, "src/components/LandingHero.tsx"), "utf8");
  assert.ok(!/<div[^>]*onClick=/i.test(landingTsx), "LandingHero must use semantic buttons, not div onClick");
});
