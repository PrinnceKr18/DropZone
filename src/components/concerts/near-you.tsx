"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";

import { cityBySlug } from "@/lib/concerts/cities";
import type { ConcertListItem } from "@/lib/concerts/types";
import { hydrateCity, useCity } from "@/stores/city";
import { ConcertCard } from "./concert-card";

/** Home-page section: concerts in the remembered city first, then everything else. */
export function NearYou({ concerts }: { concerts: ConcertListItem[] }) {
  const slug = useCity((s) => s.city);
  useEffect(hydrateCity, []);
  const city = cityBySlug(slug);

  const shown = useMemo(() => {
    const now = Date.now();
    const upcoming = concerts.filter((c) => c.endsAt.getTime() > now);
    if (!city) return upcoming.slice(0, 6);
    const local = upcoming.filter((c) => c.venue.city.toLowerCase() === city.name.toLowerCase());
    const rest = upcoming.filter((c) => !local.includes(c));
    return [...local, ...rest].slice(0, 6);
  }, [concerts, city]);

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 id="concerts" className="text-4xl">
          {city ? (
            <>
              Concerts near <span className="text-neon-cyan">{city.name}</span>
            </>
          ) : (
            "Upcoming concerts"
          )}
        </h2>
        <Link
          href={city ? `/concerts/city/${city.slug}` : "/concerts"}
          className="shrink-0 text-sm font-semibold text-neon-cyan hover:underline"
        >
          See all
        </Link>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          No upcoming concerts.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {shown.map((c) => (
            <ConcertCard key={c.id} concert={c} />
          ))}
        </div>
      )}
    </>
  );
}
