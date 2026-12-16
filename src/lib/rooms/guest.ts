import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "dz_guest";
const KEY_RE = /^[A-Za-z0-9_-]{22,64}$/;

/**
 * Anonymous guest id for party rooms (no account needed to request or vote).
 * httpOnly + SameSite=Lax, so other sites can't read it or vote with it.
 * Only call `getOrCreateGuestKey` from a route handler or server action (it may set a cookie).
 */
export async function getGuestKey(): Promise<string | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  return v && KEY_RE.test(v) ? v : null;
}

export async function getOrCreateGuestKey(): Promise<string> {
  const existing = await getGuestKey();
  if (existing) return existing;
  const key = randomBytes(18).toString("base64url"); // 24 chars
  (await cookies()).set(COOKIE, key, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return key;
}
