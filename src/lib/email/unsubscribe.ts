import { createHmac, timingSafeEqual } from "node:crypto";

// One-click unsubscribe links that work without signing in.
// token = HMAC-SHA256(secret, "unsubscribe:<userId>"), base64url.

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
}

export function unsubscribeToken(userId: string, key = secret()): string {
  return createHmac("sha256", key).update(`unsubscribe:${userId}`).digest("base64url");
}

export function verifyUnsubscribeToken(userId: string, token: string, key = secret()): boolean {
  const expected = Buffer.from(unsubscribeToken(userId, key));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function unsubscribeUrl(siteUrl: string, userId: string, key?: string): string {
  const p = new URLSearchParams({ u: userId, t: unsubscribeToken(userId, key) });
  return `${siteUrl}/api/unsubscribe?${p.toString()}`;
}
