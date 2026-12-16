"use server";

import { z } from "zod";

import { auth } from "@/auth";
import { cityBySlug } from "@/lib/concerts/cities";
import { db } from "@/lib/db";
import { limiters } from "@/lib/rate-limit";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: "unauthenticated" | "invalid" | "rate_limited" | "not_found" };

const id = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9]+$/i);
const citySlugSchema = z.string().refine((s) => Boolean(cityBySlug(s)), "unknown city");

/** Auth + rate limit shared by every action. */
async function guard(): Promise<
  { userId: string } | { error: "unauthenticated" | "rate_limited" }
> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthenticated" };
  if (limiters.actions && !(await limiters.actions.limit(session.user.id)).success)
    return { error: "rate_limited" };
  return { userId: session.user.id };
}

export async function toggleLike(input: unknown): Promise<ActionResult<{ liked: boolean }>> {
  const g = await guard();
  if ("error" in g) return { ok: false, error: g.error };
  const parsed = z.object({ songId: id }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const key = { userId: g.userId, songId: parsed.data.songId };

  const existing = await db.like.findUnique({ where: { userId_songId: key } });
  if (existing) {
    await db.like.delete({ where: { userId_songId: key } });
    return { ok: true, data: { liked: false } };
  }
  if (!(await db.song.findUnique({ where: { id: key.songId }, select: { id: true } })))
    return { ok: false, error: "not_found" };
  await db.like.upsert({ where: { userId_songId: key }, create: key, update: {} });
  return { ok: true, data: { liked: true } };
}

export async function toggleSavedSet(input: unknown): Promise<ActionResult<{ saved: boolean }>> {
  const g = await guard();
  if ("error" in g) return { ok: false, error: g.error };
  const parsed = z.object({ listId: id }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const key = { userId: g.userId, listId: parsed.data.listId };

  const existing = await db.savedSet.findUnique({ where: { userId_listId: key } });
  if (existing) {
    await db.savedSet.delete({ where: { userId_listId: key } });
    return { ok: true, data: { saved: false } };
  }
  if (!(await db.list.findUnique({ where: { id: key.listId }, select: { id: true } })))
    return { ok: false, error: "not_found" };
  await db.savedSet.upsert({ where: { userId_listId: key }, create: key, update: {} });
  return { ok: true, data: { saved: true } };
}

/** Follow exactly one of: an artist, or a city. */
const followSchema = z.union([
  z.object({ artistId: id, city: z.undefined().optional() }),
  z.object({ city: citySlugSchema, artistId: z.undefined().optional() }),
]);

export async function toggleFollow(input: unknown): Promise<ActionResult<{ following: boolean }>> {
  const g = await guard();
  if ("error" in g) return { ok: false, error: g.error };
  const parsed = followSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { artistId, city } = parsed.data;

  const where = artistId
    ? { userId_artistId: { userId: g.userId, artistId } }
    : { userId_city: { userId: g.userId, city: city! } };
  const existing = await db.follow.findUnique({ where });
  if (existing) {
    await db.follow.delete({ where: { id: existing.id } });
    return { ok: true, data: { following: false } };
  }
  if (artistId && !(await db.artist.findUnique({ where: { id: artistId }, select: { id: true } })))
    return { ok: false, error: "not_found" };
  await db.follow.create({
    data: { userId: g.userId, artistId: artistId ?? null, city: city ?? null },
  });
  return { ok: true, data: { following: true } };
}

export async function setEmailAlerts(input: unknown): Promise<ActionResult<{ enabled: boolean }>> {
  const g = await guard();
  if ("error" in g) return { ok: false, error: g.error };
  const parsed = z.object({ enabled: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  await db.user.update({ where: { id: g.userId }, data: { emailAlerts: parsed.data.enabled } });
  return { ok: true, data: parsed.data };
}

export async function setMyCity(input: unknown): Promise<ActionResult<{ city: string | null }>> {
  const g = await guard();
  if ("error" in g) return { ok: false, error: g.error };
  const parsed = z.object({ city: citySlugSchema.nullable() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  await db.user.update({ where: { id: g.userId }, data: { city: parsed.data.city } });
  return { ok: true, data: parsed.data };
}
