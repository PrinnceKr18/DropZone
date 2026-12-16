import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { type DefaultSession } from "next-auth";
import type { Provider } from "next-auth/providers";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";

import { db } from "@/lib/db";
import { magicLinkEmail } from "@/lib/email/templates";

type Role = "USER" | "ADMIN";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: Role; city: string | null } & DefaultSession["user"];
  }
}

export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
const resendKey = process.env.RESEND_API_KEY;
/** Without Resend in local dev, magic links are printed to the server console instead of emailed. */
export const devMagicLinks = !resendKey && process.env.NODE_ENV !== "production";

const providers: Provider[] = [
  Resend({
    apiKey: resendKey,
    from: process.env.EMAIL_FROM ?? "DROPZONE <onboarding@resend.dev>",
    maxAge: 24 * 60 * 60,
    async sendVerificationRequest({ identifier: to, url, provider }) {
      const { host } = new URL(url);
      if (devMagicLinks) {
        console.info(`\n[auth] Magic sign-in link for ${to}:\n${url}\n`);
        return;
      }
      if (!provider.apiKey) throw new Error("RESEND_API_KEY is not set");
      const mail = magicLinkEmail(url, host);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${provider.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: provider.from,
          to,
          subject: mail.subject,
          html: mail.html,
          text: mail.text,
        }),
      });
      if (!res.ok) throw new Error(`Resend error ${res.status}`);
    },
  }),
];

if (googleEnabled) {
  providers.unshift(
    // Google verifies email ownership, so linking to an existing email-link account is safe here.
    Google({ allowDangerousEmailAccountLinking: true }),
  );
}

const nextAuth = NextAuth({
  adapter: PrismaAdapter(db),
  // Database sessions: role changes and sign-outs take effect immediately.
  session: { strategy: "database", maxAge: 30 * 24 * 60 * 60 },
  providers,
  pages: { signIn: "/signin", verifyRequest: "/signin/check-email", error: "/signin" },
  trustHost: true,
  callbacks: {
    session({ session, user }) {
      const u = user as typeof user & { role?: Role; city?: string | null };
      session.user.id = user.id;
      session.user.role = u.role ?? "USER";
      session.user.city = u.city ?? null;
      return session;
    },
  },
});

export const { auth, signIn, signOut } = nextAuth;
export const { GET, POST } = nextAuth.handlers;
