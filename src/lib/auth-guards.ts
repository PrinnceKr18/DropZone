import "server-only";
import { redirect } from "next/navigation";

import { auth } from "@/auth";

export async function getSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}

/** For pages: redirect to sign-in (and back) when signed out. */
export async function requireUserPage(callbackUrl: string) {
  const user = await getSessionUser();
  if (!user) redirect(`/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return user;
}

/** Only same-site relative paths are allowed as post-sign-in redirects (no open redirects). */
export function safeCallbackUrl(raw: string | null | undefined, fallback = "/"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\"))
    return fallback;
  return raw;
}
