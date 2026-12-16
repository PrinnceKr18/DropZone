import type { Metadata } from "next";
import Link from "next/link";
import { PartyPopper, QrCode, Vote } from "lucide-react";

import { startRoomFromForm } from "@/app/actions/rooms";
import { JoinForm } from "@/components/rooms/join-form";
import { Button } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth-guards";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: "Party Room — let your guests request songs",
  description:
    "Start a party room, put the QR code on screen and let everyone request and vote for the next song.",
  alternates: { canonical: "/room" },
};

// depends on who is signed in (resume hosting)
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function RoomLandingPage({ searchParams }: Props) {
  const { error } = await searchParams;
  const user = await getSessionUser();
  const hosting = user
    ? await db.room.findFirst({
        where: { hostId: user.id, isActive: true, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
        select: { code: true, title: true },
      })
    : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:py-16">
      <p className="text-sm tracking-widest text-neon-cyan uppercase">Party Room</p>
      <h1 className="mt-1 text-5xl md:text-7xl">
        The crowd picks <span className="text-neon-gradient">the next banger</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
        Guests scan a QR code, request songs from the DROPZONE catalogue and vote. You stay in
        charge: play the top requests next, or skip them.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="join" className="rounded-2xl border border-border bg-card/60 p-6">
          <h2 id="join" className="text-3xl">
            Join a party
          </h2>
          <p className="mt-1 mb-4 text-muted-foreground">
            Got a code from the host? No account needed.
          </p>
          <JoinForm />
        </section>

        <section aria-labelledby="host" className="rounded-2xl border border-border bg-card/60 p-6">
          <h2 id="host" className="text-3xl">
            Host a party
          </h2>
          {hosting ? (
            <div className="mt-3 space-y-3">
              <p className="text-muted-foreground">
                You&apos;re hosting <strong className="text-foreground">{hosting.title}</strong>{" "}
                (code {hosting.code}).
              </p>
              <Button asChild variant="neon" size="lg">
                <Link href={`/room/${hosting.code}/host`}>Open host view</Link>
              </Button>
            </div>
          ) : null}
          <form action={startRoomFromForm} className="mt-4 space-y-3">
            <label htmlFor="room-title" className="text-sm text-muted-foreground">
              {hosting
                ? "Or start a new room (this ends the current one)"
                : "Party name (optional)"}
            </label>
            <input
              id="room-title"
              name="title"
              maxLength={40}
              placeholder="Riya's Sangeet"
              className="h-12 w-full rounded-xl border border-border bg-background px-4 outline-none focus:border-accent"
            />
            <Button type="submit" variant={hosting ? "outline" : "neon"} size="lg">
              <PartyPopper aria-hidden /> {user ? "Start a party room" : "Sign in to host"}
            </Button>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error === "rate_limited"
                  ? "Too many tries — wait a minute and try again."
                  : "Couldn't start the room. Try again."}
              </p>
            )}
          </form>
        </section>
      </div>

      <ol className="mt-12 grid gap-4 text-sm text-muted-foreground sm:grid-cols-3">
        <li className="flex gap-3">
          <PartyPopper className="size-5 shrink-0 text-neon-pink" aria-hidden />
          Start a room and play any set in party mode.
        </li>
        <li className="flex gap-3">
          <QrCode className="size-5 shrink-0 text-neon-pink" aria-hidden />
          Guests scan the QR code — no app or account needed.
        </li>
        <li className="flex gap-3">
          <Vote className="size-5 shrink-0 text-neon-pink" aria-hidden />
          Requests with the most votes rise to the top. Rooms close after 12 hours.
        </li>
      </ol>
    </div>
  );
}
