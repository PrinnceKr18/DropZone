import "server-only";
import type { Prisma } from "@prisma/client";
import { cache } from "react";

import type { ConcertListItem } from "@/lib/concerts/types";
import { db } from "@/lib/db";
import { songRowSelect, toSongRow } from "./songs";

const concertListSelect = {
  id: true,
  slug: true,
  title: true,
  startsAt: true,
  endsAt: true,
  priceMin: true,
  priceMax: true,
  status: true,
  isDemo: true,
  posterUrl: true,
  venue: { select: { name: true, city: true, type: true } },
  artists: {
    orderBy: { headliner: "desc" },
    select: { artist: { select: { slug: true, name: true } } },
  },
  genres: {
    select: { genre: { select: { slug: true, name: true, parent: { select: { slug: true } } } } },
  },
} satisfies Prisma.ConcertSelect;

type ConcertRecord = Prisma.ConcertGetPayload<{ select: typeof concertListSelect }>;

function toListItem(c: ConcertRecord): ConcertListItem {
  const genres = c.genres.map((g) => g.genre);
  return {
    ...c,
    artists: c.artists.map((a) => a.artist),
    genres: genres.map(({ slug, name }) => ({ slug, name })),
    genreKeys: [...new Set(genres.flatMap((g) => (g.parent ? [g.slug, g.parent.slug] : [g.slug])))],
  };
}

/** Everything that hasn't ended yet (cancelled included — shown with a badge). */
export const getUpcomingConcerts = cache(
  async (
    opts: { city?: string; genreIds?: string[]; take?: number; includeCancelled?: boolean } = {},
  ) => {
    const rows = await db.concert.findMany({
      where: {
        endsAt: { gt: new Date() },
        ...(opts.includeCancelled === false ? { status: { not: "CANCELLED" } } : {}),
        ...(opts.city ? { venue: { city: { equals: opts.city, mode: "insensitive" } } } : {}),
        ...(opts.genreIds ? { genres: { some: { genreId: { in: opts.genreIds } } } } : {}),
      },
      orderBy: { startsAt: "asc" },
      take: opts.take ?? 500,
      select: concertListSelect,
    });
    return rows.map(toListItem);
  },
);

export const getConcertBySlug = cache(async (slug: string) => {
  const c = await db.concert.findUnique({
    where: { slug },
    select: {
      ...concertListSelect,
      ticketUrl: true,
      venue: {
        select: {
          name: true,
          city: true,
          type: true,
          address: true,
          lat: true,
          lng: true,
          capacity: true,
        },
      },
      artists: {
        orderBy: { headliner: "desc" },
        select: {
          headliner: true,
          artist: { select: { id: true, slug: true, name: true, bio: true } },
        },
      },
    },
  });
  if (!c) return null;
  const genres = c.genres.map((g) => g.genre);
  return {
    ...c,
    artists: c.artists.map((a) => ({ ...a.artist, headliner: a.headliner })),
    genres: genres.map(({ slug, name }) => ({ slug, name })),
  };
});
export type ConcertDetail = NonNullable<Awaited<ReturnType<typeof getConcertBySlug>>>;

/** Playable songs by the concert's artists — the "warm up with their set" queue. */
export async function getWarmupSongs(artistIds: string[], take = 25) {
  if (!artistIds.length) return [];
  const rows = await db.song.findMany({
    where: { youtubeId: { not: null }, artists: { some: { artistId: { in: artistIds } } } },
    orderBy: [{ playCount: "desc" }, { year: "desc" }],
    take,
    select: songRowSelect,
  });
  return rows.map(toSongRow);
}

export async function getUpcomingConcertSlugs(): Promise<string[]> {
  const rows = await db.concert.findMany({
    where: { endsAt: { gt: new Date() } },
    select: { slug: true },
  });
  return rows.map((r) => r.slug);
}

export async function getVenuesInCity(city: string) {
  return db.venue.findMany({
    where: { city: { equals: city, mode: "insensitive" } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, address: true, type: true, capacity: true },
  });
}
