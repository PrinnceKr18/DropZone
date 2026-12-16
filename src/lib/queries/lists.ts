import "server-only";
import { cache } from "react";

import { db } from "@/lib/db";
import { smartListFilterSchema, songFilterSchema } from "@/lib/music/filters";
import type { SetCardData, SongRowData } from "@/lib/music/types";
import { searchSongs, songRowSelect, toSongRow } from "./songs";

const SMART_LIST_MAX = 100;

function topArtists(songs: SongRowData[], n = 4): string[] {
  const counts = new Map<string, number>();
  for (const s of songs)
    for (const a of s.artists) counts.set(a.name, (counts.get(a.name) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name]) => name);
}

/** Smart-list JSON is validated on read — a bad admin edit can't crash the page. */
function parseSmartFilter(json: unknown) {
  const filter = smartListFilterSchema.safeParse(json);
  if (!filter.success) return null;
  return songFilterSchema.parse({ ...filter.data, sort: "popular" });
}

async function resolveSmartSongs(json: unknown, limit = SMART_LIST_MAX) {
  const filter = parseSmartFilter(json);
  if (!filter) return { total: 0, songs: [] as SongRowData[] };
  const { total, songs } = await searchSongs(filter, { limit });
  return { total, songs };
}

export const getAllSets = cache(async (): Promise<SetCardData[]> => {
  const [lists, smart] = await Promise.all([
    db.list.findMany({
      orderBy: { title: "asc" },
      select: {
        slug: true,
        title: true,
        _count: { select: { songs: true } },
        songs: {
          orderBy: { position: "asc" },
          take: 12,
          select: { song: { select: songRowSelect } },
        },
      },
    }),
    db.smartList.findMany({ orderBy: { title: "asc" } }),
  ]);

  const curated: SetCardData[] = lists.map((l) => ({
    slug: l.slug,
    title: l.title,
    songCount: l._count.songs,
    featuredArtists: topArtists(
      l.songs.map((s) => toSongRow(s.song)),
      3,
    ),
    kind: "curated",
  }));

  const smartCards = await Promise.all(
    smart.map(async (s): Promise<SetCardData> => {
      const { total, songs } = await resolveSmartSongs(s.filter, 12);
      return {
        slug: s.slug,
        title: s.title,
        songCount: Math.min(total, SMART_LIST_MAX),
        featuredArtists: topArtists(songs, 3),
        kind: "smart",
      };
    }),
  );

  return [...curated, ...smartCards];
});

export type SetDetail = {
  kind: "curated" | "smart";
  slug: string;
  title: string;
  seoTitle: string;
  intro: string;
  updatedAt: Date;
  songs: SongRowData[];
  featuredArtists: { slug: string; name: string }[];
  /** List id for curated sets (saveable); null for auto mixes */
  listId: string | null;
};

/** A set is a curated List or, failing that, a SmartList with the same slug. */
export const getSetBySlug = cache(async (slug: string): Promise<SetDetail | null> => {
  const list = await db.list.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      intro: true,
      updatedAt: true,
      songs: { orderBy: { position: "asc" }, select: { song: { select: songRowSelect } } },
    },
  });

  if (list) {
    const songs = list.songs.map((s) => toSongRow(s.song));
    return {
      kind: "curated",
      slug: list.slug,
      title: list.title,
      listId: list.id,
      seoTitle: `${list.title} Songs — Non-stop Party Set`,
      intro: list.intro,
      updatedAt: list.updatedAt,
      songs,
      featuredArtists: featured(songs),
    };
  }

  const smart = await db.smartList.findUnique({ where: { slug } });
  if (!smart) return null;
  const { songs } = await resolveSmartSongs(smart.filter);
  return {
    kind: "smart",
    listId: null,
    slug: smart.slug,
    title: smart.title,
    seoTitle: smart.seoTitle,
    intro: smart.intro,
    updatedAt: smart.updatedAt,
    songs,
    featuredArtists: featured(songs),
  };
});

function featured(songs: SongRowData[]) {
  const bySlug = new Map(songs.flatMap((s) => s.artists).map((a) => [a.name, a]));
  return topArtists(songs, 5).map((name) => bySlug.get(name)!);
}

export async function getAllSetSlugs(): Promise<string[]> {
  const [lists, smart] = await Promise.all([
    db.list.findMany({ select: { slug: true } }),
    db.smartList.findMany({ select: { slug: true } }),
  ]);
  return [...lists, ...smart].map((l) => l.slug);
}

export { parseSmartFilter };
