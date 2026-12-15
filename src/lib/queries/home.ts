import "server-only";
import { db } from "@/lib/db";

export async function getTrendingSets(take = 6) {
  const lists = await db.list.findMany({
    take,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      intro: true,
      updatedAt: true,
      _count: { select: { songs: true } },
      songs: {
        orderBy: { position: "asc" },
        take: 6,
        select: {
          song: { select: { artists: { select: { artist: { select: { name: true } } } } } },
        },
      },
    },
  });

  return lists.map(({ songs, _count, ...l }) => ({
    ...l,
    songCount: _count.songs,
    featuredArtists: [
      ...new Set(songs.flatMap((s) => s.song.artists.map((a) => a.artist.name))),
    ].slice(0, 3),
  }));
}

export type TrendingSet = Awaited<ReturnType<typeof getTrendingSets>>[number];
