/**
 * DROPZONE seed — idempotent: wipes catalog + concert tables, then recreates them.
 * User data (users, likes, follows, rooms) is NOT touched except rows that cascade
 * from deleted songs/lists/concerts.
 *
 *   npm run db:seed
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient, type Prisma } from "@prisma/client";
import { z } from "zod";

import { artists, lists, songs, songTags } from "./seed-data/catalog";
import { concerts, venues } from "./seed-data/concerts";
import { genres, occasions, smartLists } from "./seed-data/taxonomy";

const prisma = new PrismaClient();
const here = dirname(fileURLToPath(import.meta.url));

// ───────────────────────── validation ─────────────────────────

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

function loadYoutubeIds(): Record<string, string> {
  const file = join(here, "seed-data", "youtube-ids.json");
  if (!existsSync(file)) return {};
  const parsed = z
    .record(z.string(), z.string().regex(YOUTUBE_ID, "must be an 11-char YouTube video id"))
    .parse(JSON.parse(readFileSync(file, "utf8")));
  return parsed;
}

function assertReferences() {
  const errors: string[] = [];
  const songKeys = new Set(songs.map((s) => s.key));
  const artistSlugs = new Set(artists.map((a) => a.slug));
  const venueKeys = new Set(venues.map((v) => v.key));
  const genreSlugs = new Set(genres.flatMap((p) => [p.slug, ...p.children.map((c) => c.slug)]));
  const occasionSlugs = new Set(occasions.map((o) => o.slug));

  const dup = <T>(xs: T[]) => xs.filter((x, i) => xs.indexOf(x) !== i);
  for (const d of dup(songs.map((s) => s.key))) errors.push(`duplicate song key ${d}`);
  for (const d of dup([...genreSlugs])) errors.push(`duplicate genre slug ${d}`);
  for (const d of dup([...lists.map((l) => l.slug), ...smartLists.map((l) => l.slug)]))
    errors.push(`list slug collides with smart list: ${d}`);

  for (const s of songs) {
    for (const a of s.artists)
      if (!artistSlugs.has(a)) errors.push(`song ${s.key}: unknown artist ${a}`);
    if (s.hookStartSec >= s.hookEndSec || s.hookEndSec > s.durationSec)
      errors.push(`song ${s.key}: hook window out of range`);
    if (!songTags[s.key]) errors.push(`song ${s.key}: missing songTags entry`);
  }
  for (const [key, t] of Object.entries(songTags)) {
    if (!songKeys.has(key)) errors.push(`songTags: unknown song ${key}`);
    for (const g of t.g) if (!genreSlugs.has(g)) errors.push(`songTags ${key}: unknown genre ${g}`);
    for (const o of t.o)
      if (!occasionSlugs.has(o)) errors.push(`songTags ${key}: unknown occasion ${o}`);
  }
  for (const l of lists) {
    for (const k of l.songs) if (!songKeys.has(k)) errors.push(`list ${l.slug}: unknown song ${k}`);
    for (const d of dup(l.songs)) errors.push(`list ${l.slug}: duplicate song ${d}`);
  }
  for (const c of concerts) {
    if (!venueKeys.has(c.venue)) errors.push(`concert ${c.slug}: unknown venue ${c.venue}`);
    for (const a of c.artists)
      if (!artistSlugs.has(a)) errors.push(`concert ${c.slug}: unknown artist ${a}`);
    for (const g of c.genres)
      if (!genreSlugs.has(g)) errors.push(`concert ${c.slug}: unknown genre ${g}`);
  }
  for (const sl of smartLists) {
    for (const g of sl.filter.genres ?? [])
      if (!genreSlugs.has(g)) errors.push(`smart list ${sl.slug}: unknown genre ${g}`);
    for (const o of sl.filter.occasions ?? [])
      if (!occasionSlugs.has(o)) errors.push(`smart list ${sl.slug}: unknown occasion ${o}`);
  }

  if (errors.length) throw new Error(`Seed data is inconsistent:\n  - ${errors.join("\n  - ")}`);
}

// ───────────────────────── helpers ─────────────────────────

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** `inDays` from today (IST calendar day) at `hourIST`:00 IST, returned as a UTC Date. */
function istDate(inDays: number, hourIST: number): Date {
  const nowIst = new Date(Date.now() + IST_OFFSET_MS);
  const utcMs = Date.UTC(
    nowIst.getUTCFullYear(),
    nowIst.getUTCMonth(),
    nowIst.getUTCDate() + inDays,
    hourIST,
  );
  return new Date(utcMs - IST_OFFSET_MS);
}

// ───────────────────────── main ─────────────────────────

async function main() {
  assertReferences();
  const youtubeIds = loadYoutubeIds();

  // The seed WIPES the catalogue. Once someone has been made admin, the data is presumably
  // being curated for real — refuse unless the reset is explicitly requested.
  const admins = await prisma.user.count({ where: { role: "ADMIN" } });
  if (admins > 0 && process.env.SEED_RESET !== "1") {
    console.error(
      "✋ This database has an admin account, so its catalogue may contain real edits.\n" +
        "   The seed deletes all songs, sets, artists, concerts, venues and genres.\n" +
        "   If you really want that, run:  SEED_RESET=1 npm run db:seed",
    );
    process.exit(1);
  }

  console.log("🧹 clearing catalog, concerts and taxonomy…");
  await prisma.$transaction([
    prisma.concert.deleteMany(),
    prisma.venue.deleteMany(),
    prisma.smartList.deleteMany(),
    prisma.list.deleteMany(),
    prisma.song.deleteMany(),
    prisma.artist.deleteMany(),
    prisma.occasion.deleteMany(),
    prisma.genre.deleteMany({ where: { parentId: { not: null } } }),
    prisma.genre.deleteMany(),
  ]);

  console.log("🏷️  genres & occasions…");
  const genreId = new Map<string, string>();
  for (const [pi, parent] of genres.entries()) {
    const p = await prisma.genre.create({
      data: {
        slug: parent.slug,
        name: parent.name,
        nameHi: parent.nameHi,
        color: parent.color,
        sortOrder: pi,
      },
    });
    genreId.set(parent.slug, p.id);
    await prisma.genre.createMany({
      data: parent.children.map((c, ci) => ({
        slug: c.slug,
        name: c.name,
        nameHi: c.nameHi,
        color: parent.color,
        parentId: p.id,
        sortOrder: ci,
      })),
    });
  }
  for (const c of await prisma.genre.findMany({ select: { id: true, slug: true } }))
    genreId.set(c.slug, c.id);

  await prisma.occasion.createMany({
    data: occasions.map((o, i) => ({ slug: o.slug, name: o.name, nameHi: o.nameHi, sortOrder: i })),
  });
  const occasionId = new Map(
    (await prisma.occasion.findMany({ select: { id: true, slug: true } })).map((o) => [
      o.slug,
      o.id,
    ]),
  );

  console.log("🎤 artists…");
  await prisma.artist.createMany({ data: artists });
  const artistId = new Map(
    (await prisma.artist.findMany({ select: { id: true, slug: true } })).map((a) => [a.slug, a.id]),
  );

  console.log("🎵 songs…");
  const songId = new Map<string, string>();
  for (const s of songs) {
    const tags = songTags[s.key]!;
    const moods = [...new Set([...s.moods, ...(tags.m ?? [])])];
    const created = await prisma.song.create({
      data: {
        title: s.title,
        movie: s.movie ?? null,
        youtubeId: youtubeIds[s.key] ?? null,
        durationSec: s.durationSec,
        hookStartSec: s.hookStartSec,
        hookEndSec: s.hookEndSec,
        year: s.year,
        bpm: s.bpm,
        energy: s.energy,
        moods,
        language: s.language,
        tags: s.tags,
        artists: {
          create: s.artists.map((slug, position) => ({ artistId: artistId.get(slug)!, position })),
        },
        genres: { create: tags.g.map((slug) => ({ genreId: genreId.get(slug)! })) },
        occasions: { create: tags.o.map((slug) => ({ occasionId: occasionId.get(slug)! })) },
      },
      select: { id: true },
    });
    songId.set(s.key, created.id);
  }

  console.log("📀 lists & smart lists…");
  for (const l of lists) {
    await prisma.list.create({
      data: {
        slug: l.slug,
        title: l.title,
        intro: l.intro,
        songs: { create: l.songs.map((key, position) => ({ songId: songId.get(key)!, position })) },
      },
    });
  }
  await prisma.smartList.createMany({
    data: smartLists.map((sl) => ({
      slug: sl.slug,
      title: sl.title,
      seoTitle: sl.seoTitle,
      intro: sl.intro,
      filter: sl.filter as Prisma.InputJsonValue,
    })),
  });

  console.log("🏟️  venues & concerts…");
  const venueId = new Map<string, string>();
  for (const { key, ...v } of venues) {
    const created = await prisma.venue.create({ data: v, select: { id: true } });
    venueId.set(key, created.id);
  }
  for (const c of concerts) {
    const startsAt = istDate(c.inDays, c.startHourIST);
    await prisma.concert.create({
      data: {
        slug: c.slug,
        title: c.title,
        startsAt,
        endsAt: new Date(startsAt.getTime() + c.durationHours * 3_600_000),
        venueId: venueId.get(c.venue)!,
        priceMin: c.priceMin,
        priceMax: c.priceMax,
        // Demo data never links to a real seller.
        ticketUrl: `https://example.com/tickets/${c.slug}`,
        status: c.status,
        isDemo: true,
        source: "seed",
        sourceId: c.slug,
        artists: {
          create: c.artists.map((slug, i) => ({
            artistId: artistId.get(slug)!,
            headliner: i === 0,
          })),
        },
        genres: { create: c.genres.map((slug) => ({ genreId: genreId.get(slug)! })) },
      },
    });
  }

  const counts = {
    genres: await prisma.genre.count(),
    occasions: await prisma.occasion.count(),
    artists: await prisma.artist.count(),
    songs: await prisma.song.count(),
    songsWithYoutubeId: await prisma.song.count({ where: { youtubeId: { not: null } } }),
    lists: await prisma.list.count(),
    smartLists: await prisma.smartList.count(),
    venues: await prisma.venue.count(),
    concerts: await prisma.concert.count(),
    cities: (await prisma.venue.findMany({ distinct: ["city"], select: { city: true } })).length,
  };
  console.table(counts);
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
