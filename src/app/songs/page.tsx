import type { Metadata } from "next";
import { Suspense } from "react";

import { SetCard } from "@/components/sets/set-card";
import { SongBrowser } from "@/components/songs/song-browser";
import { db } from "@/lib/db";
import { getGenreTree } from "@/lib/queries/genres";
import { getAllSets } from "@/lib/queries/lists";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Party sets — Bollywood & Punjabi song lists",
  description:
    "Non-stop Bollywood and Punjabi party sets: Hindi dance, Punjabi bangers, wedding sangeet, gym, road trip and more. Search every song by title, artist or movie.",
  alternates: { canonical: "/songs" },
};

export default async function SongsPage() {
  const [sets, genres, occasions] = await Promise.all([
    getAllSets(),
    getGenreTree(),
    db.occasion.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);
  const curated = sets.filter((s) => s.kind === "curated");
  const smart = sets.filter((s) => s.kind === "smart" && s.songCount > 0);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10">
      <h1 className="text-6xl md:text-7xl">
        Party <span className="text-neon-gradient">sets</span>
      </h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Pick a set and hit play — every song starts at its hook and flows into the next.
      </p>

      <section aria-labelledby="curated-sets" className="mt-8">
        <h2 id="curated-sets" className="sr-only">
          Curated sets
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {curated.map((s) => (
            <SetCard key={s.slug} set={s} />
          ))}
        </div>
      </section>

      {smart.length > 0 && (
        <section aria-labelledby="auto-mixes" className="mt-12">
          <h2 id="auto-mixes" className="text-4xl">
            Auto mixes
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Built automatically from genre, mood and occasion tags.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
            {smart.map((s) => (
              <SetCard key={s.slug} set={s} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-16">
        <Suspense fallback={<p className="text-muted-foreground">Loading songs…</p>}>
          <SongBrowser genres={genres} occasions={occasions} />
        </Suspense>
      </div>
    </div>
  );
}
