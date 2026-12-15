import "server-only";
import { z } from "zod";

import { db } from "@/lib/db";
import { VENUE_TYPES } from "@/lib/concerts/types";

/**
 * Pluggable event feeds.
 *
 * Today every concert is entered by an admin (source = "admin"). A licensed ticketing /
 * events API can be added later by implementing `EventSource` and registering it below;
 * a cron job then calls `syncEventSource`. Rules for any source:
 *   - only official APIs or feeds we have permission to use — NEVER scrape ticket sites;
 *   - ticketUrl must point at the OFFICIAL seller — we never sell tickets ourselves.
 */
export interface EventSource {
  /** stored in Concert.source; (source, sourceId) is unique */
  readonly id: string;
  readonly label: string;
  fetchUpcoming(opts: { since: Date; cities?: string[] }): Promise<unknown[]>;
}

export const externalEventSchema = z
  .object({
    sourceId: z.string().min(1).max(200),
    title: z.string().min(1).max(200),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    venue: z.object({
      name: z.string().min(1).max(200),
      city: z.string().min(1).max(80),
      address: z.string().max(400).default(""),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      capacity: z.number().int().positive().optional(),
      type: z.enum(VENUE_TYPES).default("ARENA"),
    }),
    artistNames: z.array(z.string().min(1)).default([]),
    genreSlugs: z.array(z.string()).default([]),
    priceMin: z.number().int().nonnegative().optional(),
    priceMax: z.number().int().nonnegative().optional(),
    ticketUrl: z.url({ protocol: /^https$/ }),
    posterUrl: z.url({ protocol: /^https$/ }).optional(),
    status: z.enum(["UPCOMING", "FEW_LEFT", "SOLD_OUT", "CANCELLED"]).default("UPCOMING"),
  })
  .refine((e) => e.endsAt > e.startsAt, {
    message: "endsAt must be after startsAt",
    path: ["endsAt"],
  });

export type ExternalEvent = z.output<typeof externalEventSchema>;

/** Registered feeds. Empty until a licensed provider is integrated. */
export const eventSources: EventSource[] = [];

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

/** Upsert a source's events. Invalid items are skipped and reported, never half-written. */
export async function syncEventSource(source: EventSource, now = new Date()) {
  const raw = await source.fetchUpcoming({ since: now });
  const result = { created: 0, updated: 0, skipped: [] as { index: number; reason: string }[] };

  for (const [index, item] of raw.entries()) {
    const parsed = externalEventSchema.safeParse(item);
    if (!parsed.success) {
      result.skipped.push({ index, reason: parsed.error.issues[0]?.message ?? "invalid" });
      continue;
    }
    const e = parsed.data;
    const [venue, artists, genres] = await Promise.all([
      db.venue.upsert({
        where: { name_city: { name: e.venue.name, city: e.venue.city } },
        update: {},
        create: e.venue,
        select: { id: true },
      }),
      db.artist.findMany({
        where: { name: { in: e.artistNames, mode: "insensitive" } },
        select: { id: true },
      }),
      db.genre.findMany({ where: { slug: { in: e.genreSlugs } }, select: { id: true } }),
    ]);
    const data = {
      title: e.title,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
      venueId: venue.id,
      posterUrl: e.posterUrl ?? null,
      priceMin: e.priceMin ?? null,
      priceMax: e.priceMax ?? null,
      ticketUrl: e.ticketUrl,
      status: e.status,
    };
    const existing = await db.concert.findUnique({
      where: { source_sourceId: { source: source.id, sourceId: e.sourceId } },
      select: { id: true },
    });
    if (existing) {
      await db.concert.update({ where: { id: existing.id }, data });
      result.updated++;
    } else {
      await db.concert.create({
        data: {
          ...data,
          slug: `${slugify(`${e.title}-${e.venue.city}`)}-${e.startsAt.toISOString().slice(0, 10)}`,
          source: source.id,
          sourceId: e.sourceId,
          artists: { create: artists.map((a, i) => ({ artistId: a.id, headliner: i === 0 })) },
          genres: { create: genres.map((g) => ({ genreId: g.id })) },
        },
      });
      result.created++;
    }
  }
  return result;
}
