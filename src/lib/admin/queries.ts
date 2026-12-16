import "server-only";

import { db } from "@/lib/db";

export async function getArtistOptions() {
  const artists = await db.artist.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return artists;
}

export async function getGenreTreeWithIds() {
  return db.genre.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      color: true,
      children: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true } },
    },
  });
}

export async function getOccasionOptions() {
  return db.occasion.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
}

export async function getSongFormOptions() {
  const [artists, genreTree, occasions] = await Promise.all([
    getArtistOptions(),
    getGenreTreeWithIds(),
    getOccasionOptions(),
  ]);
  return { artists, genreTree, occasions };
}
export type SongFormOptions = Awaited<ReturnType<typeof getSongFormOptions>>;

export async function getSongForEdit(id: string) {
  const s = await db.song.findUnique({
    where: { id },
    include: {
      artists: { orderBy: { position: "asc" }, select: { artistId: true } },
      genres: { select: { genreId: true } },
      occasions: { select: { occasionId: true } },
      _count: { select: { lists: true, plays: true, likes: true } },
    },
  });
  if (!s) return null;
  return {
    id: s.id,
    title: s.title,
    movie: s.movie ?? "",
    year: s.year,
    language: s.language,
    bpm: s.bpm,
    energy: s.energy,
    durationSec: s.durationSec,
    hookStartSec: s.hookStartSec,
    hookEndSec: s.hookEndSec,
    youtubeId: s.youtubeId,
    moods: s.moods,
    tags: s.tags,
    artistIds: s.artists.map((a) => a.artistId),
    genreIds: s.genres.map((g) => g.genreId),
    occasionIds: s.occasions.map((o) => o.occasionId),
    counts: s._count,
  };
}
export type SongForEdit = NonNullable<Awaited<ReturnType<typeof getSongForEdit>>>;
