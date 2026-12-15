import "server-only";
import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { eraYearRange, PAGE_SIZE } from "@/lib/music/constants";
import type { SongFilter } from "@/lib/music/filters";
import type { SongRowData } from "@/lib/music/types";

export const songRowSelect = {
  id: true,
  title: true,
  youtubeId: true,
  movie: true,
  durationSec: true,
  hookStartSec: true,
  hookEndSec: true,
  year: true,
  bpm: true,
  energy: true,
  moods: true,
  language: true,
  tags: true,
  artists: {
    orderBy: { position: "asc" },
    select: { artist: { select: { slug: true, name: true } } },
  },
} satisfies Prisma.SongSelect;

type SongRowRecord = Prisma.SongGetPayload<{ select: typeof songRowSelect }>;

export function toSongRow(s: SongRowRecord): SongRowData {
  const { artists, ...rest } = s;
  return { ...rest, artists: artists.map((a) => a.artist) };
}

/**
 * Resolve genre slugs to ids. A parent slug also matches all of its sub-genres,
 * so "punjabi" finds songs tagged "bhangra", "punjabi-pop", …
 */
export async function expandGenreSlugs(slugs: string[]): Promise<string[]> {
  if (slugs.length === 0) return [];
  const genres = await db.genre.findMany({
    where: { OR: [{ slug: { in: slugs } }, { parent: { slug: { in: slugs } } }] },
    select: { id: true },
  });
  return genres.map((g) => g.id);
}

/** Build a Prisma where clause. OR within one dimension, AND across dimensions. */
export async function buildSongWhere(
  f: Omit<SongFilter, "sort" | "q"> & { q?: string },
): Promise<Prisma.SongWhereInput> {
  const and: Prisma.SongWhereInput[] = [];

  if (f.q) {
    const contains = { contains: f.q, mode: "insensitive" as const };
    and.push({
      OR: [
        { title: contains },
        { movie: contains },
        { artists: { some: { artist: { name: contains } } } },
      ],
    });
  }
  if (f.genres.length) {
    const ids = await expandGenreSlugs(f.genres);
    // Unknown genre slug → match nothing (rather than silently ignoring the filter).
    and.push({ genres: { some: { genreId: { in: ids.length ? ids : ["__none__"] } } } });
  }
  if (f.moods.length) and.push({ moods: { hasSome: f.moods } });
  if (f.occasions.length)
    and.push({ occasions: { some: { occasion: { slug: { in: f.occasions } } } } });
  if (f.languages.length) and.push({ language: { in: f.languages } });
  if (f.eras.length) {
    and.push({
      OR: f.eras.map((era) => {
        const [gte, lte] = eraYearRange(era);
        return { year: { gte, lte } };
      }),
    });
  }
  if (f.yearMin != null || f.yearMax != null)
    and.push({ year: { gte: f.yearMin ?? undefined, lte: f.yearMax ?? undefined } });
  if (f.bpmMin != null || f.bpmMax != null)
    and.push({ bpm: { gte: f.bpmMin ?? undefined, lte: f.bpmMax ?? undefined } });

  return and.length ? { AND: and } : {};
}

export function songOrderBy(sort: SongFilter["sort"]): Prisma.SongOrderByWithRelationInput[] {
  switch (sort) {
    case "oldest":
      return [{ year: "asc" }, { title: "asc" }];
    case "popular":
      return [{ playCount: "desc" }, { year: "desc" }];
    case "bpm":
      return [{ bpm: "asc" }, { energy: "asc" }];
    case "newest":
    default:
      return [{ year: "desc" }, { title: "asc" }];
  }
}

export async function searchSongs(
  f: SongFilter,
  { offset = 0, limit = PAGE_SIZE }: { offset?: number; limit?: number } = {},
) {
  const where = await buildSongWhere(f);
  const [total, rows] = await Promise.all([
    db.song.count({ where }),
    db.song.findMany({
      where,
      orderBy: songOrderBy(f.sort),
      skip: offset,
      take: limit,
      select: songRowSelect,
    }),
  ]);
  const nextOffset = offset + rows.length < total ? offset + rows.length : null;
  return { total, nextOffset, songs: rows.map(toSongRow) };
}
