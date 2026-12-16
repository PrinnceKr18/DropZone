import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ConcertBrowser } from "@/components/concerts/concert-browser";
import { ConcertListFallback } from "@/components/concerts/concert-list-fallback";
import { RememberCity } from "@/components/concerts/remember-city";
import { FollowButton } from "@/components/library/follow-button";
import { JsonLd } from "@/components/seo/json-ld";
import { CITIES, cityBySlug } from "@/lib/concerts/cities";
import { VENUE_TYPE_LABELS } from "@/lib/concerts/types";
import { getUpcomingConcerts, getVenuesInCity } from "@/lib/queries/concerts";
import { getGenreTree } from "@/lib/queries/genres";
import { siteConfig } from "@/lib/site";

export const revalidate = 3600;
export const dynamicParams = false; // only the cities we cover

type Props = { params: Promise<{ city: string }> };

export function generateStaticParams() {
  return CITIES.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: slug } = await params;
  const city = cityBySlug(slug);
  if (!city) return {};
  return {
    title: `Concerts in ${city.name} — upcoming gigs, DJ nights & fests`,
    description: `Upcoming Bollywood, Punjabi and DJ concerts in ${city.name}. Dates, venues, ticket prices and links to official sellers.`,
    alternates: { canonical: `/concerts/city/${city.slug}` },
  };
}

export default async function CityConcertsPage({ params }: Props) {
  const { city: slug } = await params;
  const city = cityBySlug(slug);
  if (!city) notFound();

  const [concerts, venues, genres] = await Promise.all([
    getUpcomingConcerts({ city: city.name }),
    getVenuesInCity(city.name),
    getGenreTree(),
  ]);
  const artists = [...new Map(concerts.flatMap((c) => c.artists).map((a) => [a.slug, a])).values()];
  const realEvents = concerts.filter((c) => !c.isDemo && c.status !== "CANCELLED");

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10">
      {realEvents.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: `Concerts in ${city.name}`,
            itemListElement: realEvents.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${siteConfig.url}/concerts/${c.slug}`,
            })),
          }}
        />
      )}
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/concerts" className="hover:text-foreground">
          Concerts
        </Link>{" "}
        / <span>{city.name}</span>
      </nav>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-6xl leading-[0.9] md:text-8xl">
          Concerts in <span className="text-neon-gradient">{city.name}</span>
        </h1>
        <div className="flex flex-wrap gap-2">
          <RememberCity slug={city.slug} name={city.name} />
          <FollowButton city={city.slug} name={city.name} />
        </div>
      </div>
      <p className="mt-3 max-w-xl text-muted-foreground">
        {concerts.length > 0
          ? `${concerts.length} upcoming ${concerts.length === 1 ? "event" : "events"} in ${city.name} — Bollywood nights, Punjabi gigs, club takeovers and college fests.`
          : `No upcoming concerts in ${city.name} yet. Tap “Notify me” to get an email when one is announced.`}
      </p>

      {concerts.length > 0 && (
        <div className="mt-8">
          <Suspense fallback={<ConcertListFallback concerts={concerts} />}>
            <ConcertBrowser
              concerts={concerts}
              genres={genres}
              artists={artists}
              lockedCity={city.slug}
            />
          </Suspense>
        </div>
      )}

      {venues.length > 0 && (
        <section aria-labelledby="venues" className="mt-16">
          <h2 id="venues" className="text-3xl">
            Venues in {city.name}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {venues.map((v) => (
              <li key={v.id} className="rounded-xl border border-border bg-card p-4">
                <p className="font-semibold">{v.name}</p>
                <p className="text-sm text-muted-foreground">
                  {VENUE_TYPE_LABELS[v.type]}
                  {v.capacity && ` · ${v.capacity.toLocaleString("en-IN")} capacity`}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{v.address}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav aria-labelledby="other-cities" className="mt-16">
        <h2 id="other-cities" className="text-3xl">
          Other cities
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {CITIES.filter((c) => c.slug !== city.slug).map((c) => (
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
