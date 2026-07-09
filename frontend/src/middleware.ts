import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Edge-Compatible In-Memory Rate Limiter
 * Uses a sliding window algorithm to protect sensitive API routes.
 * NOTE: For production at scale, replace the Map with a Redis store (e.g., Upstash).
 */

// Store: Map<ip_route_key, { count: number; windowStart: number }>
const rateLimitStore = new Map<string, { count: number; windowStart: number }>();

const RATE_LIMIT_CONFIG: Record<string, { limit: number; windowMs: number }> = {
  "/api/auth": { limit: 10, windowMs: 60_000 },      // 10 login attempts per minute
  "/api/exam/submit": { limit: 5, windowMs: 60_000 }, // 5 submissions per minute
  "/api/auth/register": { limit: 5, windowMs: 60_000 }, // 5 registrations per minute
  "/api/exam/violation": { limit: 60, windowMs: 60_000 }, // 60 violations per minute
};

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Find the matching rate limit rule
  const matchedRoute = Object.keys(RATE_LIMIT_CONFIG).find((route) =>
    pathname.startsWith(route)
  );

  if (matchedRoute) {
    const config = RATE_LIMIT_CONFIG[matchedRoute];
    const ip = getClientIp(request);
    const key = `${ip}::${matchedRoute}`;
    const now = Date.now();

    const record = rateLimitStore.get(key);

    if (!record || now - record.windowStart > config.windowMs) {
      // Start a new window
      rateLimitStore.set(key, { count: 1, windowStart: now });
    } else {
      record.count++;

      if (record.count > config.limit) {
        console.warn(
          `[SECURITY] Rate limit exceeded for IP ${ip} on ${matchedRoute}. Count: ${record.count}`
        );
        return new NextResponse(
          JSON.stringify({
            error: "Too many requests. Please slow down.",
            retryAfter: Math.ceil((config.windowMs - (now - record.windowStart)) / 1000),
          }),
          {
            status: 429,
            headers: {
              "Content-Type": "application/json",
              "Retry-After": String(
                Math.ceil((config.windowMs - (now - record.windowStart)) / 1000)
              ),
              "X-RateLimit-Limit": String(config.limit),
              "X-RateLimit-Remaining": "0",
            },
          }
        );
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
