import type { Metadata } from "next";
import Link from "next/link";

import { getGenreSongCounts, getGenreTree } from "@/lib/queries/genres";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Genres — Bollywood, Punjabi, Hip-Hop, Folk & more",
  description:
    "Explore Indian music by genre: Bollywood, Punjabi, Indian hip-hop, electronic, devotional, folk, South Indian, wedding and festival music.",
  alternates: { canonical: "/genres" },
};

export default async function GenresPage() {
  const [tree, counts] = await Promise.all([getGenreTree(), getGenreSongCounts()]);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10">
      <h1 className="text-6xl md:text-7xl">
        <span className="text-neon-gradient">Genres</span>
      </h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        From bhangra to Bollywood EDM — dive into a sound, then play it as a set.
      </p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tree.map((g) => (
          <li key={g.slug}>
            <article
              className="relative h-full overflow-hidden rounded-xl border border-border bg-card p-5 transition-transform duration-300 hover:-translate-y-1"
              style={{ backgroundImage: `linear-gradient(135deg, ${g.color}40, transparent 60%)` }}
            >
              <h2 className="text-3xl leading-none">
                <Link href={`/genres/${g.slug}`} className="after:absolute after:inset-0">
                  {g.name}
                </Link>
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {counts[g.slug] ?? 0} songs · {g.children.length} styles
              </p>
              {/* sub-genre links sit above the card's stretched link */}
              <ul className="relative z-10 mt-4 flex flex-wrap gap-1.5">
                {g.children.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/genres/${c.slug}`}
                      className="block rounded-full border border-border bg-background/60 px-2.5 py-1 text-xs hover:border-foreground/50"
                    >
                      {c.name}
                      {(counts[c.slug] ?? 0) > 0 && (
                        <span className="ml-1 text-muted-foreground">{counts[c.slug]}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
