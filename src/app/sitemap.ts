import type { MetadataRoute } from "next";

import { CITIES } from "@/lib/concerts/cities";
import { db } from "@/lib/db";
import { getGenreSongCounts } from "@/lib/queries/genres";
import { getAllSets } from "@/lib/queries/lists";
import { siteConfig } from "@/lib/site";

export const revalidate = 3600;

/** Only pages we want indexed — the same rules the pages use for their own `noindex`. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url.replace(/\/$/, "");
  const url = (path: string) => `${base}${path}`;
  const now = new Date();

  const [sets, genreCounts, genres, artists, concerts] = await Promise.all([
    getAllSets(),
    getGenreSongCounts(),
    db.genre.findMany({ select: { slug: true } }),
    db.artist.findMany({ select: { slug: true } }),
    // demo and finished events are noindex on their pages, so they stay out of here too
    db.concert.findMany({
      where: { isDemo: false, endsAt: { gt: now } },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    { url: url("/songs"), changeFrequency: "daily", priority: 0.9 },
    { url: url("/genres"), changeFrequency: "weekly", priority: 0.7 },
    { url: url("/concerts"), changeFrequency: "daily", priority: 0.9 },
    { url: url("/room"), changeFrequency: "monthly", priority: 0.5 },
    ...sets
      .filter((s) => s.songCount >= 5)
      .map((s) => ({
        url: url(`/songs/${s.slug}`),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ...genres
      .filter((g) => (genreCounts[g.slug] ?? 0) > 0)
      .map((g) => ({
        url: url(`/genres/${g.slug}`),
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
    ...artists.map((a) => ({
      url: url(`/artist/${a.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...CITIES.map((c) => ({
      url: url(`/concerts/city/${c.slug}`),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...concerts.map((c) => ({
      url: url(`/concerts/${c.slug}`),
      lastModified: c.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
