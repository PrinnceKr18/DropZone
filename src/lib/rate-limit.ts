import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

if (!redis && process.env.NODE_ENV === "production") {
  console.warn("[rate-limit] UPSTASH_REDIS_REST_URL/TOKEN not set — rate limiting is DISABLED");
}

function limiter(prefix: string, requests: number, window: `${number} s` | `${number} m`) {
  return redis
    ? new Ratelimit({
        redis,
        prefix: `rl:${prefix}`,
        limiter: Ratelimit.slidingWindow(requests, window),
        analytics: false,
      })
    : null;
}

export const limiters = {
  // instant search fires on every debounced keystroke — generous but bounded
  search: limiter("search", 60, "1 m"),
  plays: limiter("plays", 30, "1 m"),
  // likes / saves / follows, keyed by user id
  actions: limiter("actions", 60, "1 m"),
  // Party rooms. Guests at one venue often share a Wi-Fi IP, so the tight limits are per guest
  // (cookie) and the per-IP ones are loose backstops against cookie-clearing scripts.
  roomRequest: limiter("room-request", 10, "1 m"),
  roomRequestIp: limiter("room-request-ip", 120, "1 m"),
  roomVote: limiter("room-vote", 40, "1 m"),
  roomVoteIp: limiter("room-vote-ip", 400, "1 m"),
  roomRead: limiter("room-read", 120, "1 m"),
  // admin writes, keyed by admin user id (CSV import counts as one)
  admin: limiter("admin", 120, "1 m"),
};

export function clientKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "anon";
}

/** Returns null when allowed, or a 429 Response when the caller is over the limit. */
export async function enforceRateLimit(
  rl: Ratelimit | null,
  key: string,
): Promise<Response | null> {
  if (!rl) return null; // no Redis configured (local dev)
  const { success, reset } = await rl.limit(key);
  if (success) return null;
  const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
  return Response.json(
    { error: "Too many requests" },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}
