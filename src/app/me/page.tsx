import type { Metadata } from "next";
import Link from "next/link";

import { FollowButton } from "@/components/library/follow-button";
import { EmailAlertsToggle } from "@/components/library/email-alerts-toggle";
import { SetCard } from "@/components/sets/set-card";
import { PlaySetButton } from "@/components/songs/play-set-button";
import { SongTable } from "@/components/songs/song-table";
import { Button } from "@/components/ui/button";
import { requireUserPage } from "@/lib/auth-guards";
import { cityBySlug } from "@/lib/concerts/cities";
import { db } from "@/lib/db";
import { getAllSets } from "@/lib/queries/lists";
import { songRowSelect, toSongRow } from "@/lib/queries/songs";
import { signOutAction } from "../signin/actions";

export const metadata: Metadata = { title: "Your library", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MePage() {
  const sessionUser = await requireUserPage("/me");
  const userId = sessionUser.id;

  const [user, likes, saved, recent, follows, sets] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { name: true, email: true, emailAlerts: true },
    }),
    db.like.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { song: { select: songRowSelect } },
    }),
    db.savedSet.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { list: { select: { slug: true } } },
    }),
    // latest play per song, newest first
    db.playEvent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      distinct: ["songId"],
      take: 20,
      select: { song: { select: songRowSelect } },
    }),
    db.follow.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { city: true, artist: { select: { id: true, slug: true, name: true } } },
    }),
    getAllSets(),
  ]);

  const likedSongs = likes.map((l) => toSongRow(l.song));
  const recentSongs = recent.map((r) => toSongRow(r.song));
  const savedSlugs = new Set(saved.map((s) => s.list.slug));
  const savedSets = sets.filter((s) => savedSlugs.has(s.slug));

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-6xl">Your library</h1>
          <p className="mt-1 text-muted-foreground">{user.name ?? user.email}</p>
        </div>
        <form action={signOutAction}>
          <Button type="submit" variant="ghost">
            Sign out
          </Button>
        </form>
      </div>

      <Section
        id="liked"
        title={`Liked songs (${likedSongs.length})`}
        action={
          likedSongs.length > 0 && (
            <PlaySetButton
              songs={likedSongs}
              label="Play liked"
              variant="outline"
              source={{ slug: "me-liked", title: "Liked songs" }}
            />
          )
        }
      >
        {likedSongs.length ? (
          <SongTable
            songs={likedSongs}
            asSet
            label="Liked songs"
            source={{ slug: "me-liked", title: "Liked songs" }}
          />
        ) : (
          <Empty>Tap the heart on any song to save it here.</Empty>
        )}
      </Section>

      <Section id="saved" title="Saved sets">
        {savedSets.length ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {savedSets.map((s) => (
              <SetCard key={s.slug} set={s} />
            ))}
          </div>
        ) : (
          <Empty>
            Save a set from its page.{" "}
            <Link href="/songs" className="text-neon-cyan hover:underline">
              Browse sets
            </Link>
          </Empty>
        )}
      </Section>

      <Section id="recent" title="Recently played">
        {recentSongs.length ? (
          <SongTable songs={recentSongs} label="Recently played" />
        ) : (
          <Empty>Songs you listen to for 10+ seconds show up here.</Empty>
        )}
      </Section>

      <Section id="following" title="Following">
        <div className="space-y-4">
          <EmailAlertsToggle initial={user.emailAlerts} />
          {follows.length ? (
            <ul className="flex flex-wrap gap-2">
              {follows.map((f) =>
                f.artist ? (
                  <li key={f.artist.id}>
                    <FollowButton artistId={f.artist.id} name={f.artist.name} size="sm" />
                  </li>
                ) : f.city ? (
                  <li key={f.city}>
                    <FollowButton
                      city={f.city}
                      name={cityBySlug(f.city)?.name ?? f.city}
                      size="sm"
                    />
                  </li>
                ) : null,
              )}
            </ul>
          ) : (
            <Empty>Follow an artist or a city from a concert page to hear about new shows.</Empty>
          )}
        </div>
      </Section>
    </div>
  );
}

function Section({
  id,
  title,
  action,
  children,
}: {
  id: string;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-12">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id={id} className="text-3xl">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
      {children}
    </p>
  );
}
