"use server";

import { z } from "zod";

import { AdminError, runAdminAction, type AdminResult } from "@/lib/admin/action";
import { concertInputSchema, idSchema, venueInputSchema } from "@/lib/admin/schemas";
import { transaction } from "@/lib/admin/writes";
import { db } from "@/lib/db";

const PLACEHOLDER_HOSTS = /(^|\.)example\.(com|org|net)$/i;

export async function saveConcertAction(
  input: unknown,
): Promise<AdminResult<{ id: string; slug: string }>> {
  return runAdminAction(
    z.object({ id: idSchema.nullable(), concert: concertInputSchema }),
    input,
    async ({ id, concert }) => {
      const { artistIds, genreIds, ...fields } = concert;
      // real events must point at the official seller; placeholders are for demo data only
      if (!fields.isDemo && PLACEHOLDER_HOSTS.test(new URL(fields.ticketUrl).hostname))
        throw new AdminError("Real events need the official ticket seller's link", {
          ticketUrl: "Placeholder link — use the official seller",
        });
      const [venue, artists, genres] = await Promise.all([
        db.venue.count({ where: { id: fields.venueId } }),
        db.artist.count({ where: { id: { in: artistIds } } }),
        db.genre.count({ where: { id: { in: genreIds } } }),
      ]);
      if (!venue) throw new AdminError("Venue not found", { venueId: "Pick a venue" });
      if (artists !== new Set(artistIds).size) throw new AdminError("An artist no longer exists");
      if (genres !== new Set(genreIds).size) throw new AdminError("A genre no longer exists");

      return transaction(async (tx) => {
        const select = { id: true, slug: true } as const;
        const saved = id
          ? await tx.concert.update({ where: { id }, data: fields, select })
          : await tx.concert.create({ data: { ...fields, source: "admin" }, select });
        if (id) {
          await tx.concertArtist.deleteMany({ where: { concertId: saved.id } });
          await tx.concertGenre.deleteMany({ where: { concertId: saved.id } });
        }
        await tx.concertArtist.createMany({
          // first artist = headliner
          data: [...new Set(artistIds)].map((artistId, i) => ({
            concertId: saved.id,
            artistId,
            headliner: i === 0,
          })),
        });
        await tx.concertGenre.createMany({
          data: [...new Set(genreIds)].map((genreId) => ({ concertId: saved.id, genreId })),
        });
        return saved;
      });
    },
  );
}

export async function deleteConcertAction(input: unknown): Promise<AdminResult> {
  return runAdminAction(z.object({ id: idSchema }), input, async ({ id }) => {
    await db.concert.delete({ where: { id } });
    return null;
  });
}

export async function saveVenueAction(input: unknown): Promise<AdminResult<{ id: string }>> {
  return runAdminAction(
    z.object({ id: idSchema.nullable(), venue: venueInputSchema }),
    input,
    async ({ id, venue }) =>
      id
        ? db.venue.update({ where: { id }, data: venue, select: { id: true } })
        : db.venue.create({ data: venue, select: { id: true } }),
  );
}

export async function deleteVenueAction(input: unknown): Promise<AdminResult> {
  return runAdminAction(z.object({ id: idSchema }), input, async ({ id }) => {
    const concerts = await db.concert.count({ where: { venueId: id } });
    if (concerts)
      throw new AdminError(`${concerts} concert(s) use this venue — move or delete them first`);
    await db.venue.delete({ where: { id } });
    return null;
  });
}
