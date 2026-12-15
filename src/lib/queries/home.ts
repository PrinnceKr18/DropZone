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

export async function getUpcomingConcerts(take = 6) {
  return db.concert.findMany({
    take,
    // past events auto-hide: anything that has ended is excluded
    where: { endsAt: { gt: new Date() }, status: { not: "CANCELLED" } },
    orderBy: { startsAt: "asc" },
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
      artists: {
        orderBy: { headliner: "desc" },
        select: { artist: { select: { name: true } } },
      },
    },
  });
}

export type TrendingSet = Awaited<ReturnType<typeof getTrendingSets>>[number];
export type UpcomingConcert = Awaited<ReturnType<typeof getUpcomingConcerts>>[number];
