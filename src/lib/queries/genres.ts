import "server-only";
import { cache } from "react";

import { db } from "@/lib/db";
import { songFilterSchema } from "@/lib/music/filters";
import type { GenreOption, SetCardData } from "@/lib/music/types";
import { getAllSets } from "./lists";
import { searchSongs } from "./songs";

/** Parent genres with their sub-genres, in admin-defined order. */
export const getGenreTree = cache(async (): Promise<GenreOption[]> => {
  const parents = await db.genre.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    select: {
      slug: true,
      name: true,
      color: true,
      children: { orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } },
    },
  });
  return parents;
});

/** Song counts per genre slug; a parent's count includes its sub-genres (distinct songs). */
export const getGenreSongCounts = cache(async (): Promise<Record<string, number>> => {
  const genres = await db.genre.findMany({
    select: { slug: true, parent: { select: { slug: true } }, songs: { select: { songId: true } } },
  });
  const sets = new Map<string, Set<string>>();
  const add = (slug: string, ids: string[]) => {
    const s = sets.get(slug) ?? new Set<string>();
    ids.forEach((id) => s.add(id));
    sets.set(slug, s);
  };
  for (const g of genres) {
    const ids = g.songs.map((s) => s.songId);
    add(g.slug, ids);
    if (g.parent) add(g.parent.slug, ids);
  }
  return Object.fromEntries([...sets].map(([slug, s]) => [slug, s.size]));
});

export const getGenrePage = cache(async (slug: string) => {
  const genre = await db.genre.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      nameHi: true,
      color: true,
      parent: { select: { slug: true, name: true } },
      children: { orderBy: { sortOrder: "asc" }, select: { id: true, slug: true, name: true } },
    },
  });
  if (!genre) return null;

  const genreIds = [genre.id, ...genre.children.map((c) => c.id)];

  const [{ songs, total }, listHits, concerts, allSets] = await Promise.all([
    searchSongs(songFilterSchema.parse({ genres: [slug], sort: "popular" }), { limit: 50 }),
    // curated sets ranked by how many of their songs are in this genre
    db.listSong.groupBy({
      by: ["listId"],
      where: { song: { genres: { some: { genreId: { in: genreIds } } } } },
      _count: { songId: true },
      orderBy: { _count: { songId: "desc" } },
      take: 6,
    }),
    db.concert.findMany({
      where: {
        endsAt: { gt: new Date() },
        status: { not: "CANCELLED" },
        genres: { some: { genreId: { in: genreIds } } },
      },
      orderBy: { startsAt: "asc" },
      take: 6,
      select: {
        id: true,
        slug: true,
        title: true,
        startsAt: true,
        priceMin: true,
        priceMax: true,
        status: true,
        isDemo: true,
        venue: { select: { name: true, city: true } },
        artists: { orderBy: { headliner: "desc" }, select: { artist: { select: { name: true } } } },
      },
    }),
    getAllSets(),
  ]);

  // Map curated hits back to cards, then add smart lists that target this genre (or its parent/children).
  const listSlugs = await db.list.findMany({
    where: { id: { in: listHits.map((h) => h.listId) } },
    select: { id: true, slug: true },
  });
  const slugById = new Map(listSlugs.map((l) => [l.id, l.slug]));
  const related = new Set([slug, ...genre.children.map((c) => c.slug)]);
  if (genre.parent) related.add(genre.parent.slug);

  const smartSlugs = new Set(
    (await db.smartList.findMany({ select: { slug: true, filter: true } }))
      .filter((s) => {
        const f = s.filter as { genres?: unknown };
        return (
          Array.isArray(f.genres) && f.genres.some((g) => typeof g === "string" && related.has(g))
        );
      })
      .map((s) => s.slug),
  );

  const bySlug = new Map(allSets.map((s) => [s.slug, s]));
  const sets: SetCardData[] = [
    ...listHits.map((h) => bySlug.get(slugById.get(h.listId) ?? "")),
    ...[...smartSlugs].map((s) => bySlug.get(s)),
  ].filter((s): s is SetCardData => s != null && s.songCount > 0);

  return { genre, songs, total, sets, concerts };
});

export async function getAllGenreSlugs(): Promise<string[]> {
  return (await db.genre.findMany({ select: { slug: true } })).map((g) => g.slug);
}
