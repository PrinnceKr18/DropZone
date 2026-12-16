import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { devMagicLinks, googleEnabled } from "@/auth";
import { Button } from "@/components/ui/button";
import { getSessionUser, safeCallbackUrl } from "@/lib/auth-guards";
import { signInWithEmail, signInWithGoogle } from "./actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  InvalidEmail: "That doesn't look like an email address.",
  Verification: "That sign-in link has expired or was already used. Get a new one below.",
  OAuthAccountNotLinked: "That email is already linked to another sign-in method.",
  AccessDenied: "Sign-in was cancelled.",
};

type Props = { searchParams: Promise<{ callbackUrl?: string; error?: string }> };

export default async function SignInPage({ searchParams }: Props) {
  const { callbackUrl, error } = await searchParams;
  const back = safeCallbackUrl(callbackUrl);
  if (await getSessionUser()) redirect(back);

  return (
    <div className="mx-auto max-w-md px-4 pt-16">
      <h1 className="text-5xl">Sign in</h1>
      <p className="mt-2 text-muted-foreground">
        Like songs, save sets, and get an email when your artists announce a show.
      </p>

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm"
        >
          {ERRORS[error] ?? "Something went wrong signing you in. Please try again."}
        </p>
      )}

      {googleEnabled && (
        <form action={signInWithGoogle} className="mt-8">
          <input type="hidden" name="callbackUrl" value={back} />
          <Button type="submit" variant="outline" size="lg" className="w-full">
            <svg aria-hidden viewBox="0 0 24 24" className="size-5">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
            Continue with Google
          </Button>
        </form>
      )}

      <form action={signInWithEmail} className="mt-6 space-y-3">
        {googleEnabled && (
          <p className="text-center text-xs tracking-widest text-muted-foreground uppercase">or</p>
        )}
        <input type="hidden" name="callbackUrl" value={back} />
        <label className="block">
          <span className="mb-1 block text-sm">Email</span>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            className="h-12 w-full rounded-xl border border-input bg-card px-4 text-base outline-none focus-visible:border-ring"
          />
        </label>
        <Button type="submit" variant="neon" size="lg" className="w-full">
          Email me a sign-in link
        </Button>
        {devMagicLinks && (
          <p className="text-xs text-amber-200">
            Dev mode: no Resend key, so the link is printed in the server terminal.
          </p>
        )}
      </form>
    </div>
  );
}
