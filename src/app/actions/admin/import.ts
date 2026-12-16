"use server";

import { z } from "zod";

import { AdminError, runAdminAction, type AdminResult } from "@/lib/admin/action";
import {
  mergeUpdate,
  planSongImport,
  songKey,
  type ImportLookups,
  type ImportPlan,
} from "@/lib/admin/csv-import";
import { getSongForEdit } from "@/lib/admin/queries";
import { songInputSchema } from "@/lib/admin/schemas";
import { saveSong, transaction } from "@/lib/admin/writes";
import { db } from "@/lib/db";

const csvSchema = z.object({
  csv: z.string().min(1, "Choose a CSV file").max(1_000_000, "File too large (1 MB max)"),
});

async function loadLookups(): Promise<ImportLookups> {
  const [artists, genres, occasions, songs] = await Promise.all([
    db.artist.findMany({ select: { id: true, slug: true, name: true } }),
    db.genre.findMany({ select: { id: true, slug: true } }),
    db.occasion.findMany({ select: { id: true, slug: true } }),
    db.song.findMany({ select: { id: true, title: true, year: true, youtubeId: true } }),
  ]);
  const artistMap = new Map<string, string>();
  for (const a of artists) {
    artistMap.set(a.slug.toLowerCase(), a.id);
    artistMap.set(a.name.toLowerCase(), a.id);
  }
  return {
    artists: artistMap,
    genres: new Map(genres.map((g) => [g.slug.toLowerCase(), g.id])),
    occasions: new Map(occasions.map((o) => [o.slug.toLowerCase(), o.id])),
    songsByYoutube: new Map(songs.filter((s) => s.youtubeId).map((s) => [s.youtubeId!, s.id])),
    songsByKey: new Map(songs.map((s) => [songKey(s.title, s.year), s.id])),
  };
}

export type ImportPreview = {
  fileErrors: string[];
  rows: { line: number; title: string; action: "create" | "update" | "error"; errors: string[] }[];
  counts: { create: number; update: number; error: number };
};

/** Plan, then merge update rows with the current songs (blank cells keep current values). */
async function planWithMerges(csv: string): Promise<ImportPlan> {
  const plan = planSongImport(csv, await loadLookups());
  for (const row of plan.rows) {
    if (row.action !== "update" || !row.songId || !row.input) continue;
    const current = await getSongForEdit(row.songId);
    if (!current) continue; // deleted meanwhile → saveSong will report it
    // the stored song, as a SongInput
    const stored = songInputSchema.parse({ ...current, movie: current.movie || null });
    const merged = mergeUpdate(stored, row.input, row.provided ?? []);
    if ("errors" in merged) {
      row.action = "error";
      row.errors = merged.errors.map((e) => `After keeping blank cells' current values — ${e}`);
      delete row.input;
    } else row.input = merged.input;
  }
  return plan;
}

function summarise(plan: ImportPlan): ImportPreview {
  const rows = plan.rows.map(({ line, title, action, errors }) => ({
    line,
    title,
    action,
    errors,
  }));
  return {
    fileErrors: plan.fileErrors,
    rows,
    counts: {
      create: rows.filter((r) => r.action === "create").length,
      update: rows.filter((r) => r.action === "update").length,
      error: rows.filter((r) => r.action === "error").length,
    },
  };
}

/** Dry run: what would happen, row by row. Writes nothing. */
export async function previewImportAction(input: unknown): Promise<AdminResult<ImportPreview>> {
  return runAdminAction(csvSchema, input, async ({ csv }) => summarise(await planWithMerges(csv)), {
    revalidate: false,
  });
}

/** All-or-nothing import: refuses if any row has an error, so a file never half-applies. */
export async function runImportAction(input: unknown): Promise<AdminResult<ImportPreview>> {
  return runAdminAction(csvSchema, input, async ({ csv }) => {
    const plan = await planWithMerges(csv);
    const summary = summarise(plan);
    if (plan.fileErrors.length || summary.counts.error)
      throw new AdminError("Fix the rows marked as errors, then import again");
    await transaction(async (tx) => {
      for (const row of plan.rows) await saveSong(tx, row.songId ?? null, row.input!);
    }, 120_000);
    return summary;
  });
}
