import type { ZodType, ZodTypeDef } from "zod";
import { checkRateLimit } from "./rate-limit.ts";

const MAX_JSON_BODY_BYTES = 32_768; // 32 KB ceiling prevents oversized payload DoS

export type GuardResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      status: 400 | 413 | 429;
      body: {
        error: string;
        fieldErrors?: Record<string, string[] | undefined>;
      };
      headers?: Record<string, string>;
    };

/**
 * Shared API security boundary for all POST endpoints:
 * enforces per-IP rate limiting, payload size caps, safe JSON decoding, and Zod validation.
 */
export async function guardAndValidateJson<T>(
  request: Request,
  options: {
    routePrefix: string;
    rateLimitMax?: number;
    schema: ZodType<T, ZodTypeDef, unknown>;
    validationErrorMessage: string;
    rateLimitMessage?: string;
  }
): Promise<GuardResult<T>> {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = checkRateLimit(
    `${options.routePrefix}:${clientIp}`,
    options.rateLimitMax ?? 30,
    60_000
  );

  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      body: {
        error:
          options.rateLimitMessage ??
          "Too many requests. Please wait a minute and try again.",
      },
      headers: { "Retry-After": String(rate.retryAfterSeconds) },
    };
  }

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
    return {
      ok: false,
      status: 413,
      body: { error: "Request payload exceeds 32 KB safety limit." },
    };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      status: 400,
      body: { error: "Unable to read request payload." },
    };
  }

  if (rawText.length > MAX_JSON_BODY_BYTES) {
    return {
      ok: false,
      status: 413,
      body: { error: "Request payload exceeds 32 KB safety limit." },
    };
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      status: 400,
      body: { error: "Invalid JSON payload received." },
    };
  }

  const parsed = options.schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      body: {
        error: options.validationErrorMessage,
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
    };
  }

  return { ok: true, data: parsed.data };
}
