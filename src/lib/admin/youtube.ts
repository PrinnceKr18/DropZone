import "server-only";
import { z } from "zod";

import { parseIsoDuration } from "./parse";

export type YouTubeVideo = {
  id: string;
  title: string;
  channelTitle: string;
  channelId: string;
  publishedYear: number;
  durationSec: number | null;
  embeddable: boolean;
  privacyStatus: string;
  thumbnail: string;
};

const responseSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string(),
        snippet: z.object({
          title: z.string(),
          channelTitle: z.string(),
          channelId: z.string(),
          publishedAt: z.string(),
        }),
        contentDetails: z.object({ duration: z.string() }).optional(),
        status: z.object({ embeddable: z.boolean(), privacyStatus: z.string() }).optional(),
      }),
    )
    .default([]),
});

export const youtubeConfigured = () => Boolean(process.env.YOUTUBE_API_KEY);

/**
 * Video metadata from the YouTube Data API v3 (videos.list, 1 quota unit). Used only to
 * pre-fill admin forms — we embed the official upload and never download anything.
 */
export async function fetchYouTubeVideo(id: string): Promise<YouTubeVideo | null> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY is not set");
  const url = new URL("https://www.googleapis.com/youtube/v3/videos");
  url.search = new URLSearchParams({ part: "snippet,contentDetails,status", id, key }).toString();
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`YouTube API responded ${res.status}`);
  const item = responseSchema.parse(await res.json()).items[0];
  if (!item) return null;
  return {
    id: item.id,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle,
    channelId: item.snippet.channelId,
    publishedYear: new Date(item.snippet.publishedAt).getUTCFullYear(),
    durationSec: item.contentDetails ? parseIsoDuration(item.contentDetails.duration) : null,
    embeddable: item.status?.embeddable ?? true,
    privacyStatus: item.status?.privacyStatus ?? "public",
    thumbnail: `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
  };
}
