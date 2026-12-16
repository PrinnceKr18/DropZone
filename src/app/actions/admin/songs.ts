"use server";

import { z } from "zod";

import { AdminError, runAdminAction, type AdminResult } from "@/lib/admin/action";
import { parseYouTubeId } from "@/lib/admin/parse";
import { idSchema, songInputSchema } from "@/lib/admin/schemas";
import { saveSong, transaction } from "@/lib/admin/writes";
import { fetchYouTubeVideo, youtubeConfigured, type YouTubeVideo } from "@/lib/admin/youtube";
import { db } from "@/lib/db";

export async function saveSongAction(input: unknown): Promise<AdminResult<{ id: string }>> {
  return runAdminAction(
    z.object({ id: idSchema.nullable(), song: songInputSchema }),
    input,
    async ({ id, song }) => ({ id: await transaction((tx) => saveSong(tx, id, song)) }),
  );
}

export async function deleteSongAction(input: unknown): Promise<AdminResult> {
  return runAdminAction(z.object({ id: idSchema }), input, async ({ id }) => {
    await db.song.delete({ where: { id } });
    return null;
  });
}

export type YouTubeLookup = YouTubeVideo & { usedBy: { id: string; title: string } | null };

/** "Autofill from YouTube": parse a link/id, fetch its details, and flag if another song uses it. */
export async function lookupYouTubeAction(input: unknown): Promise<AdminResult<YouTubeLookup>> {
  return runAdminAction(
    z.object({ url: z.string().max(500), songId: idSchema.nullable() }),
    input,
    async ({ url, songId }) => {
      const id = parseYouTubeId(url);
      if (!id)
        throw new AdminError("That isn't a YouTube video link or id", {
          youtubeId: "Not recognised",
        });
      if (!youtubeConfigured())
        throw new AdminError(
          `Video id ${id} recognised, but YOUTUBE_API_KEY isn't set — fill in the details by hand.`,
        );
      const video = await fetchYouTubeVideo(id);
      if (!video)
        throw new AdminError("No public video with that id", { youtubeId: "Video not found" });
      const usedBy = await db.song.findFirst({
        where: { youtubeId: id, ...(songId ? { id: { not: songId } } : {}) },
        select: { id: true, title: true },
      });
      return { ...video, usedBy };
    },
    { revalidate: false },
  );
}
