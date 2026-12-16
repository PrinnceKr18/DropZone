import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck } from "lucide-react";

export const metadata: Metadata = { title: "Check your email", robots: { index: false } };

export default function CheckEmailPage() {
  return (
    <div className="mx-auto max-w-md px-4 pt-20 text-center">
      <MailCheck className="mx-auto size-12 text-neon-cyan" aria-hidden />
      <h1 className="mt-4 text-5xl">Check your email</h1>
      <p className="mt-3 text-muted-foreground">
        We sent you a sign-in link. It works once and expires in 24 hours. Didn’t get it? Check
        spam, or{" "}
        <Link href="/signin" className="text-neon-cyan hover:underline">
          try again
        </Link>
        .
      </p>
    </div>
  );
}
