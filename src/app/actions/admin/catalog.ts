"use server";

import { z } from "zod";

import { AdminError, runAdminAction, type AdminResult } from "@/lib/admin/action";
import {
  artistInputSchema,
  bulkTagSchema,
  idSchema,
  listInputSchema,
  listSongsSchema,
} from "@/lib/admin/schemas";
import { transaction } from "@/lib/admin/writes";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";

// ── artists ────────────────────────────────────────────────────────────

export async function saveArtistAction(
  input: unknown,
): Promise<AdminResult<{ id: string; slug: string }>> {
  return runAdminAction(
    z.object({ id: idSchema.nullable(), artist: artistInputSchema }),
    input,
    async ({ id, artist }) => {
      const select = { id: true, slug: true } as const;
      return id
        ? db.artist.update({ where: { id }, data: artist, select })
        : db.artist.create({ data: artist, select });
    },
  );
}

export async function deleteArtistAction(input: unknown): Promise<AdminResult> {
  return runAdminAction(z.object({ id: idSchema }), input, async ({ id }) => {
    const counts = await db.artist.findUnique({
      where: { id },
      select: { _count: { select: { songs: true, concerts: true } } },
    });
    if (!counts) throw new AdminError("This artist no longer exists");
    const { songs, concerts } = counts._count;
    // deleting would silently leave songs without an artist
    if (songs || concerts)
      throw new AdminError(
        `Still credited on ${songs} song(s) and ${concerts} concert(s) — reassign or delete those first.`,
      );
    await db.artist.delete({ where: { id } });
    return null;
  });
}

// ── sets (curated lists) ───────────────────────────────────────────────

export async function saveListAction(
  input: unknown,
): Promise<AdminResult<{ id: string; slug: string }>> {
  return runAdminAction(
    z.object({ id: idSchema.nullable(), list: listInputSchema }),
    input,
    async ({ id, list }) => {
      // curated sets and auto mixes share /songs/<slug>
      if (await db.smartList.findUnique({ where: { slug: list.slug }, select: { id: true } }))
        throw new AdminError("Slug already used by an auto mix", { slug: "Used by an auto mix" });
      const select = { id: true, slug: true } as const;
      return id
        ? db.list.update({ where: { id }, data: list, select })
        : db.list.create({ data: list, select });
    },
  );
}

/** Replace a set's songs in the given order (drag-and-drop editor). */
export async function saveListSongsAction(input: unknown): Promise<AdminResult<{ count: number }>> {
  return runAdminAction(listSongsSchema, input, async ({ listId, songIds }) => {
    const found = await db.song.count({ where: { id: { in: songIds } } });
    if (found !== songIds.length)
      throw new AdminError("A song in this set no longer exists — reload");
    await transaction(async (tx) => {
      await tx.listSong.deleteMany({ where: { listId } });
      await tx.listSong.createMany({
        data: songIds.map((songId, position) => ({ listId, songId, position })),
      });
      await tx.list.update({ where: { id: listId }, data: { updatedAt: new Date() } });
    });
    return { count: songIds.length };
  });
}

export async function deleteListAction(input: unknown): Promise<AdminResult> {
  return runAdminAction(z.object({ id: idSchema }), input, async ({ id }) => {
    await db.list.delete({ where: { id } });
    return null;
  });
}

// ── bulk tagging ───────────────────────────────────────────────────────

/** Add or remove one genre / occasion / mood / tag on many songs at once. Idempotent. */
export async function bulkTagAction(input: unknown): Promise<AdminResult<{ changed: number }>> {
  return runAdminAction(bulkTagSchema, input, async (b) => {
    const ids = [...new Set(b.songIds)];
    switch (b.kind) {
      case "genre": {
        if (!(await db.genre.findUnique({ where: { id: b.value }, select: { id: true } })))
          throw new AdminError("Genre not found");
        const r =
          b.action === "add"
            ? await db.songGenre.createMany({
                data: ids.map((songId) => ({ songId, genreId: b.value })),
                skipDuplicates: true,
              })
            : await db.songGenre.deleteMany({ where: { genreId: b.value, songId: { in: ids } } });
        return { changed: r.count };
      }
      case "occasion": {
        if (!(await db.occasion.findUnique({ where: { id: b.value }, select: { id: true } })))
          throw new AdminError("Occasion not found");
        const r =
          b.action === "add"
            ? await db.songOccasion.createMany({
                data: ids.map((songId) => ({ songId, occasionId: b.value })),
                skipDuplicates: true,
              })
            : await db.songOccasion.deleteMany({
                where: { occasionId: b.value, songId: { in: ids } },
              });
        return { changed: r.count };
      }
      case "mood":
      case "tag": {
        // enum arrays: append only where missing / remove where present, in one statement.
        // Column and enum names are fixed identifiers here; values are bound parameters.
        const column = Prisma.raw(b.kind === "mood" ? `"moods"` : `"tags"`);
        const type = Prisma.raw(b.kind === "mood" ? `"Mood"` : `"SongTag"`);
        const changed =
          b.action === "add"
            ? await db.$executeRaw`
                UPDATE "Song" SET ${column} = array_append(${column}, ${b.value}::${type}), "updatedAt" = now()
                WHERE id = ANY(${ids}) AND NOT (${b.value}::${type} = ANY(${column}))`
            : await db.$executeRaw`
                UPDATE "Song" SET ${column} = array_remove(${column}, ${b.value}::${type}), "updatedAt" = now()
                WHERE id = ANY(${ids}) AND ${b.value}::${type} = ANY(${column})`;
        return { changed };
      }
    }
  });
}
