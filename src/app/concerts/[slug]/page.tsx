import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, MapPin, Ticket } from "lucide-react";

import { ConcertCard } from "@/components/concerts/concert-card";
import { ConcertMap } from "@/components/concerts/concert-map";
import { ConcertPoster } from "@/components/concerts/concert-poster";
import { Countdown } from "@/components/concerts/countdown";
import { EventActions } from "@/components/concerts/event-actions";
import { StatusBadges } from "@/components/concerts/status-badges";
import { FollowButton } from "@/components/library/follow-button";
import { JsonLd } from "@/components/seo/json-ld";
import { PlaySetButton } from "@/components/songs/play-set-button";
import { citySlug } from "@/lib/concerts/cities";
import { formatEventDate, formatEventTime } from "@/lib/concerts/dates";
import { googleCalendarUrl } from "@/lib/concerts/ics";
import { VENUE_TYPE_LABELS } from "@/lib/concerts/types";
import {
  getConcertBySlug,
  getUpcomingConcerts,
  getUpcomingConcertSlugs,
  getWarmupSongs,
  type ConcertDetail,
} from "@/lib/queries/concerts";
import { siteConfig } from "@/lib/site";
import { formatPriceRange } from "@/lib/utils";

export const revalidate = 3600;
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getUpcomingConcertSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = await getConcertBySlug(slug);
  if (!c) return {};
  const ended = c.endsAt <= new Date();
  const description =
    `${c.artists.map((a) => a.name).join(", ")} live at ${c.venue.name}, ${c.venue.city} on ${formatEventDate.format(c.startsAt)}. ${formatPriceRange(c.priceMin, c.priceMax) ?? ""}`.trim();
  return {
    title: `${c.title} — ${c.venue.city}, ${formatEventDate.format(c.startsAt)}`,
    description,
    alternates: { canonical: `/concerts/${c.slug}` },
    openGraph: {
      title: c.title,
      description,
      url: `/concerts/${c.slug}`,
      ...(c.posterUrl ? { images: [c.posterUrl] } : {}),
    },
    // demo data and finished events must not be indexed as real listings
    robots: c.isDemo || ended ? { index: false, follow: true } : undefined,
  };
}

/** Only real seller links over https are ever shown as a ticket button. */
function ticketState(c: ConcertDetail, ended: boolean): { url: string | null; label: string } {
  if (ended) return { url: null, label: "Event ended" };
  if (c.status === "CANCELLED") return { url: null, label: "Cancelled" };
  if (c.isDemo) return { url: null, label: "Demo event — no tickets" };
  let safe: string | null = null;
  try {
    safe = new URL(c.ticketUrl).protocol === "https:" ? c.ticketUrl : null;
  } catch {
    safe = null;
  }
  return { url: safe, label: c.status === "SOLD_OUT" ? "Sold out — check seller" : "Get tickets" };
}

export default async function ConcertPage({ params }: Props) {
  const { slug } = await params;
  const c = await getConcertBySlug(slug);
  if (!c) notFound();

  const now = new Date();
  const ended = c.endsAt <= now;
  const [warmup, nearby] = await Promise.all([
    getWarmupSongs(c.artists.map((a) => a.id)),
    getUpcomingConcerts({ city: c.venue.city, take: 4, includeCancelled: false }),
  ]);
  const more = nearby.filter((x) => x.id !== c.id).slice(0, 3);
  const url = `${siteConfig.url}/concerts/${c.slug}`;
  const price = formatPriceRange(c.priceMin, c.priceMax);
  const tickets = ticketState(c, ended);
  const artistNames = c.artists.map((a) => a.name);
  const calendar = {
    uid: `${c.id}@dropzone`,
    title: c.title,
    description: `${artistNames.join(", ")} live at ${c.venue.name}.`,
    location: `${c.venue.name}, ${c.venue.address}`,
    url,
    start: c.startsAt,
    end: c.endsAt,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      {!c.isDemo && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "MusicEvent",
            name: c.title,
            startDate: c.startsAt.toISOString(),
            endDate: c.endsAt.toISOString(),
            eventStatus:
              c.status === "CANCELLED"
                ? "https://schema.org/EventCancelled"
                : "https://schema.org/EventScheduled",
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            url,
            ...(c.posterUrl ? { image: [c.posterUrl] } : {}),
            location: {
              "@type": "Place",
              name: c.venue.name,
              address: {
                "@type": "PostalAddress",
                streetAddress: c.venue.address,
                addressLocality: c.venue.city,
                addressCountry: "IN",
              },
              geo: { "@type": "GeoCoordinates", latitude: c.venue.lat, longitude: c.venue.lng },
            },
            performer: c.artists.map((a) => ({
              "@type": "MusicGroup",
              name: a.name,
              url: `${siteConfig.url}/artist/${a.slug}`,
            })),
            ...(c.priceMin != null
              ? {
                  offers: {
                    "@type": "AggregateOffer",
                    url: c.ticketUrl,
                    priceCurrency: "INR",
                    lowPrice: c.priceMin,
                    highPrice: c.priceMax ?? c.priceMin,
                    availability:
                      c.status === "SOLD_OUT"
                        ? "https://schema.org/SoldOut"
                        : c.status === "FEW_LEFT"
                          ? "https://schema.org/LimitedAvailability"
                          : "https://schema.org/InStock",
                  },
                }
              : {}),
          }}
        />
      )}

      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/concerts" className="hover:text-foreground">
          Concerts
        </Link>{" "}
        /{" "}
        <Link href={`/concerts/city/${citySlug(c.venue.city)}`} className="hover:text-foreground">
          {c.venue.city}
        </Link>
      </nav>

      {c.isDemo && (
        <p
          role="note"
          className="mt-4 rounded-lg border border-dashed border-amber-300/60 bg-amber-300/5 px-4 py-3 text-sm text-amber-100"
        >
          This is a <strong>demo event</strong> created for testing. It is not a real concert and no
          tickets are on sale.
        </p>
      )}

      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ConcertPoster
          title={c.title}
          artists={artistNames}
          startsAt={c.startsAt}
          city={c.venue.city}
          posterUrl={c.posterUrl}
          className="mx-auto max-w-sm md:max-w-none"
        />

        <div>
          <div className="flex flex-wrap gap-1.5">
            <StatusBadges status={c.status} isDemo={c.isDemo} ended={ended} />
          </div>
          <h1 className="mt-2 text-5xl leading-[0.95] md:text-7xl">{c.title}</h1>
          <p className="mt-3 text-lg">
            {c.artists.map((a, i) => (
              <span key={a.slug}>
                {i > 0 && " · "}
                <Link href={`/artist/${a.slug}`} className="hover:text-neon-cyan hover:underline">
                  {a.name}
                </Link>
              </span>
            ))}
          </p>

          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex gap-3">
              <dt>
                <Clock className="size-5 text-neon-cyan" aria-label="When" />
              </dt>
              <dd>
                <time dateTime={c.startsAt.toISOString()} className="font-semibold">
                  {formatEventDate.format(c.startsAt)}
                </time>
                <span className="block text-muted-foreground">
                  {formatEventTime.format(c.startsAt)} – {formatEventTime.format(c.endsAt)} IST
                </span>
              </dd>
            </div>
            <div className="flex gap-3">
              <dt>
                <MapPin className="size-5 text-neon-cyan" aria-label="Where" />
              </dt>
              <dd>
                <span className="font-semibold">{c.venue.name}</span>
                <span className="block text-muted-foreground">
                  {c.venue.address} · {VENUE_TYPE_LABELS[c.venue.type]}
                  {c.venue.capacity && ` · ${c.venue.capacity.toLocaleString("en-IN")} capacity`}
                </span>
              </dd>
            </div>
            {price && (
              <div className="flex gap-3">
                <dt>
                  <Ticket className="size-5 text-neon-cyan" aria-label="Price" />
                </dt>
                <dd className="font-semibold">{price}</dd>
              </div>
            )}
          </dl>

          <div className="mt-6">
            <Countdown
              startsAt={c.startsAt}
              endsAt={c.endsAt}
              cancelled={c.status === "CANCELLED"}
            />
          </div>

          <div className="mt-6">
            <EventActions
              ticketUrl={tickets.url}
              ticketLabel={tickets.label}
              icsHref={`/concerts/${c.slug}/ics`}
              googleHref={googleCalendarUrl(calendar)}
              shareTitle={c.title}
              shareText={`${artistNames.join(", ")} · ${c.venue.city} · ${formatEventDate.format(c.startsAt)}`}
            />
          </div>

          {!ended && (
            <div className="mt-6">
              <p className="text-sm text-muted-foreground">
                Get an email when there are new shows:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {c.artists.map((a) => (
                  <FollowButton key={a.id} artistId={a.id} name={a.name} size="sm" />
                ))}
                <FollowButton city={citySlug(c.venue.city)} name={c.venue.city} size="sm" />
              </div>
            </div>
          )}

          <div className="mt-6 rounded-xl border border-border bg-card p-4">
            <p className="font-semibold">Warm up with their set</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {warmup.length > 0
                ? `${warmup.length} songs by ${artistNames.join(" & ")} — hook to hook.`
                : "No playable songs by these artists yet."}
            </p>
            {warmup.length > 0 && (
              <PlaySetButton
                songs={warmup}
                label="Play warm-up set"
                variant="outline"
                source={{ slug: `concert-${c.slug}`, title: `Warm-up: ${c.title}` }}
                className="mt-3"
              />
            )}
          </div>
        </div>
      </div>

      <section aria-labelledby="venue-map" className="mt-12">
        <h2 id="venue-map" className="text-3xl">
          Getting there
        </h2>
        <div className="mt-4">
          <ConcertMap
            lat={c.venue.lat}
            lng={c.venue.lng}
            label={`${c.venue.name}, ${c.venue.city}`}
          />
        </div>
        <a
          href={`https://www.openstreetmap.org/?mlat=${c.venue.lat}&mlon=${c.venue.lng}#map=16/${c.venue.lat}/${c.venue.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block text-sm text-neon-cyan hover:underline"
        >
          Open in OpenStreetMap ↗
        </a>
      </section>

      {more.length > 0 && (
        <section aria-labelledby="more-in-city" className="mt-12">
          <h2 id="more-in-city" className="text-3xl">
            More in {c.venue.city}
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {more.map((m) => (
              <ConcertCard key={m.id} concert={m} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
