# DROPZONE

Bollywood / Punjabi party-music platform: non-stop DJ-style **party sets** (hook-to-hook crossfades
via embedded official YouTube uploads) + **concerts** by Indian artists, by city.

Stack: Next.js 15 (App Router) · TypeScript strict · Tailwind v4 + shadcn/ui · Prisma + Neon Postgres ·
Zod · Zustand · Framer Motion.

## Run locally

```bash
npm install                      # also runs `prisma generate`
cp .env.example .env             # fill DATABASE_URL (pooled) + DIRECT_URL (unpooled) from Neon
npm run db:deploy                # apply migrations (use `npm run db:migrate` when changing the schema)
npm run db:seed                  # idempotent — safe to re-run
npm run dev                      # http://localhost:3000
```

Other scripts: `npm run build`, `npm run lint`, `npm run typecheck`, `npm run format`, `npm run db:studio`.

## Seed data

`prisma/seed-data/`:

- `catalog.ts` — 10 artists, 50 songs, 5 curated lists, per-song genre/occasion/mood tags.
  BPM, energy, durations and hook points are **approximate** — fix them in the admin panel.
- `taxonomy.ts` — 15 parent genres → 87 sub-genres (with Hindi names), 11 occasions, 5 smart lists.
- `concerts.ts` — 10 venues in 5 cities, 15 concerts. **All concerts are demo data** (`isDemo = true`,
  DEMO badge, `example.com` ticket links). Dates are relative to when you seed.
- `youtube-ids.json` — map `songKey → 11-char YouTube id` of the **official** upload. Empty by default;
  songs without an id can't be played until one is added here or in the admin panel.

## Design notes

- Eras (90s, 2010s, New…) are derived from `Song.year` at query time — not stored.
- Smart lists (`SmartList`) are saved tag filters served at `/songs/[slug]` next to curated `List`s;
  the seed fails if a slug exists in both.
- Concerts carry `source`/`sourceId` so an external `EventSource` can be plugged in later without duplicates.
  We never scrape ticket sites and never sell tickets.
