import "server-only";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

const environment = process.env.VERCEL_ENV ?? "local";

export const registerRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "10 m"),
  prefix: `saas-dashboard:${environment}:register`,
  timeout: 3000,
});

export const loginIpRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 m"),
  prefix: `saas-dashboard:${environment}:login-ip`,
  timeout: 3000,
});

export const loginAccountRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "10 m"),
  prefix: `saas-dashboard:${environment}:login-account`,
  timeout: 3000,
});

export const passwordChangeRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "10 m"),
  prefix: `saas-dashboard:${environment}:password-change`,
  timeout: 3000,
});

export function getClientIdentifier(request: Request): string {
  if (!process.env.VERCEL_ENV) {
    return "local";
  }

  return (
    request.headers.get("x-vercel-forwarded-for") ??
    request.headers.get("x-forwarded-for") ??
    "unknown"
  );
}

type RateLimitResult =
  { status: "allowed" } | { status: "limited"; retryAfter: number } | { status: "unavailable" };

export async function checkRateLimit(
  limiter: Ratelimit,
  identifier: string
): Promise<RateLimitResult> {
  try {
    const result = await limiter.limit(identifier);

    if (result.reason === "timeout") {
      return { status: "unavailable" };
    }

    if (result.success) {
      return { status: "allowed" };
    }

    return {
      status: "limited",
      retryAfter: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
    };
  } catch {
    console.error("Rate limit check failed.");

    return { status: "unavailable" };
  }
}
