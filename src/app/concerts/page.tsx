import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ConcertBrowser } from "@/components/concerts/concert-browser";
import { ConcertListFallback } from "@/components/concerts/concert-list-fallback";
import { CITIES } from "@/lib/concerts/cities";
import { getUpcomingConcerts } from "@/lib/queries/concerts";
import { getGenreTree } from "@/lib/queries/genres";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Concerts & DJ nights in India — Bollywood, Punjabi & more",
  description:
    "Upcoming Bollywood and Punjabi concerts, DJ nights and college fests in Jaipur, Delhi, Mumbai, Bengaluru, Pune and more. Filter by city, date, genre and price.",
  alternates: { canonical: "/concerts" },
};

export default async function ConcertsPage() {
  const [concerts, genres] = await Promise.all([getUpcomingConcerts(), getGenreTree()]);
  const artists = [
    ...new Map(concerts.flatMap((c) => c.artists).map((a) => [a.slug, a])).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10">
      <h1 className="text-6xl md:text-7xl">
        Live <span className="text-neon-gradient">concerts</span>
      </h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Gigs, DJ nights and college fests near you. Tickets always go through the official seller.
      </p>

      <div className="mt-8">
        <Suspense fallback={<ConcertListFallback concerts={concerts} />}>
          <ConcertBrowser concerts={concerts} genres={genres} artists={artists} />
        </Suspense>
      </div>

      <nav aria-labelledby="by-city" className="mt-16">
        <h2 id="by-city" className="text-3xl">
          Concerts by city
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {CITIES.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/concerts/city/${c.slug}`}
                className="block rounded-full border border-border px-4 py-2 text-sm hover:border-neon-cyan hover:text-neon-cyan"
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
