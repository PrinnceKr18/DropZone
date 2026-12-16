"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";

import { signIn, signOut } from "@/auth";
import { safeCallbackUrl } from "@/lib/auth-guards";

const emailSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  callbackUrl: z.string().optional(),
});

export async function signInWithEmail(formData: FormData) {
  const parsed = emailSchema.safeParse({
    email: formData.get("email"),
    callbackUrl: formData.get("callbackUrl") ?? undefined,
  });
  const back = safeCallbackUrl(parsed.success ? parsed.data.callbackUrl : null);
  if (!parsed.success)
    redirect(`/signin?error=InvalidEmail&callbackUrl=${encodeURIComponent(back)}`);
  try {
    await signIn("resend", { email: parsed.data.email, redirectTo: back });
  } catch (e) {
    if (e instanceof AuthError)
      redirect(`/signin?error=${e.type}&callbackUrl=${encodeURIComponent(back)}`);
    throw e; // NEXT_REDIRECT must propagate
  }
}

export async function signInWithGoogle(formData: FormData) {
  const back = safeCallbackUrl(String(formData.get("callbackUrl") ?? ""));
  await signIn("google", { redirectTo: back });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
