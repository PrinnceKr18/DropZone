import "server-only";
import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { AdminError } from "./action";
import type { SongInput } from "./schemas";

type Tx = Prisma.TransactionClient;

/** Every referenced artist / genre / occasion must exist (friendlier than an FK error). */
async function assertRefs(
  tx: Tx,
  input: Pick<SongInput, "artistIds" | "genreIds" | "occasionIds">,
) {
  const [artists, genres, occasions] = await Promise.all([
    tx.artist.count({ where: { id: { in: input.artistIds } } }),
    tx.genre.count({ where: { id: { in: input.genreIds } } }),
    tx.occasion.count({ where: { id: { in: input.occasionIds } } }),
  ]);
  if (artists !== input.artistIds.length)
    throw new AdminError("An artist no longer exists", { artistIds: "Pick artists again" });
  if (genres !== new Set(input.genreIds).size)
    throw new AdminError("A genre no longer exists", { genreIds: "Pick genres again" });
  if (occasions !== new Set(input.occasionIds).size)
    throw new AdminError("An occasion no longer exists", { occasionIds: "Pick occasions again" });
}

/** Create (songId = null) or fully replace a song and its artist/genre/occasion links. */
export async function saveSong(tx: Tx, songId: string | null, input: SongInput): Promise<string> {
  await assertRefs(tx, input);
  const { artistIds, genreIds, occasionIds, ...fields } = input;

  const id = songId
    ? (await tx.song.update({ where: { id: songId }, data: fields, select: { id: true } })).id
    : (await tx.song.create({ data: fields, select: { id: true } })).id;

  if (songId) {
    await Promise.all([
      tx.songArtist.deleteMany({ where: { songId: id } }),
      tx.songGenre.deleteMany({ where: { songId: id } }),
      tx.songOccasion.deleteMany({ where: { songId: id } }),
    ]);
  }
  await Promise.all([
    tx.songArtist.createMany({
      data: artistIds.map((artistId, position) => ({ songId: id, artistId, position })),
    }),
    tx.songGenre.createMany({
      data: [...new Set(genreIds)].map((genreId) => ({ songId: id, genreId })),
    }),
    tx.songOccasion.createMany({
      data: [...new Set(occasionIds)].map((occasionId) => ({ songId: id, occasionId })),
    }),
  ]);
  return id;
}

export const transaction = <T>(fn: (tx: Tx) => Promise<T>, timeout = 30_000) =>
  db.$transaction(fn, { timeout, maxWait: 10_000 });
