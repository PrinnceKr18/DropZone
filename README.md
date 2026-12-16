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

## Accounts & email

- `AUTH_SECRET` is required (`npx auth secret`). Google sign-in turns on when `AUTH_GOOGLE_ID/SECRET` are set
  (callback: `<site>/api/auth/callback/google`).
- Email magic links and concert alerts go through Resend. Without `RESEND_API_KEY` in development, the
  sign-in link is printed to the server console instead.
- Concert alerts: `vercel.json` runs `/api/cron/notify` daily at 09:00 IST with `Authorization: Bearer $CRON_SECRET`.
  Preview without sending: `curl -H "Authorization: Bearer $CRON_SECRET" "localhost:3000/api/cron/notify?dryRun=1"`
  (add `&includeDemo=1` outside production to include the demo concerts).
- Local Postgres with a low connection cap: append `?connection_limit=3` to `DATABASE_URL` for `npm run build`.

## Party rooms

- `/room` → host signs in and starts a room (one open room per host; rooms close after 12 h).
  Guests join at `/room/<CODE>` by QR code or link — no account, an anonymous httpOnly cookie
  identifies them for one-vote-per-song and the 3-pending-requests cap.
- Realtime: set the `PUSHER_*` keys for instant updates; without them clients poll every 4 s.
  Pusher events carry no data — clients re-fetch `/api/rooms/<CODE>`.
- The host plays music on their own device; **Play next** drops a request in after the current
  song and guests see "Now playing". Guests never get a player.

## Admin panel (`/admin`)

- Make yourself admin (works before your first sign-in too): `npm run admin:grant -- you@example.com`
  (`--revoke` to undo). Non-admins get a 404 at `/admin`; every admin action re-checks the role
  on the server.
- Songs (YouTube autofill needs `YOUTUBE_API_KEY`; the hook setter works without it), artists,
  sets with drag-and-drop ordering, concerts, venues, bulk tags, and CSV import
  (preview first; all-or-nothing; on updates, blank cells keep the current value).
- Saving refreshes the cached public pages immediately.
- `npm run db:seed` wipes the catalogue, so once an admin exists it refuses unless you run
  `SEED_RESET=1 npm run db:seed`.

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
