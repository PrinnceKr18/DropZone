// Zod schemas for every admin write. Client-safe; the server re-validates everything.
import { z } from "zod";

import { CITIES } from "@/lib/concerts/cities";
import { LANGUAGES, MOODS } from "@/lib/music/constants";
import { istLocalToDate } from "./parse";

export const SONG_TAGS = ["NEW", "OG", "TRENDING"] as const;
export const VENUE_TYPES = ["STADIUM", "ARENA", "CLUB", "COLLEGE_FEST", "OPEN_AIR"] as const;
export const CONCERT_STATUSES = ["UPCOMING", "FEW_LEFT", "SOLD_OUT", "CANCELLED"] as const;

/** Hosts next/image is configured for (keep in step with next.config.ts). */
export const IMAGE_HOSTS = ["i.ytimg.com", "img.youtube.com", "lh3.googleusercontent.com"];

export const idSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9]+$/i, "Invalid id");

export const slugSchema = z
  .string()
  .trim()
  .min(2, "At least 2 characters")
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and single dashes only");

const text = (max: number) => z.string().trim().max(max, `At most ${max} characters`);
const required = (max: number) => text(max).min(1, "Required");
// accepts "", null or missing → null, so parsed values can be parsed again (CSV update merge)
const optionalText = (max: number) =>
  text(max)
    .nullish()
    .transform((s) => s || null);

const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .url("Must be a full URL")
  .refine((u) => u.startsWith("https://"), "Must start with https://");

const imageUrl = z
  .string()
  .trim()
  .max(500)
  .nullish()
  .transform((s) => s || null)
  .refine(
    (u) => {
      if (!u) return true;
      try {
        const url = new URL(u);
        return url.protocol === "https:" && IMAGE_HOSTS.includes(url.hostname);
      } catch {
        return false;
      }
    },
    { message: `Image must be https on one of: ${IMAGE_HOSTS.join(", ")}` },
  );

const int = (min: number, max: number) =>
  z.coerce
    .number({ message: "Must be a number" })
    .int("Whole numbers only")
    .min(min, `At least ${min}`)
    .max(max, `At most ${max}`);

const MAX_YEAR = new Date().getFullYear() + 1;

export const youtubeIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{11}$/, "Not a YouTube video id")
  .nullable();

export const songInputSchema = z
  .object({
    title: required(200),
    movie: optionalText(200),
    year: int(1950, MAX_YEAR),
    language: z.enum(LANGUAGES),
    bpm: int(40, 220),
    energy: int(1, 10),
    durationSec: int(30, 1800),
    hookStartSec: int(0, 1800),
    hookEndSec: int(1, 1800).nullable(),
    youtubeId: youtubeIdSchema,
    moods: z.array(z.enum(MOODS)).max(MOODS.length),
    tags: z.array(z.enum(SONG_TAGS)).max(SONG_TAGS.length),
    artistIds: z.array(idSchema).min(1, "Add at least one artist").max(8),
    genreIds: z.array(idSchema).max(20),
    occasionIds: z.array(idSchema).max(20),
  })
  .superRefine((s, ctx) => {
    if (s.hookStartSec >= s.durationSec)
      ctx.addIssue({
        code: "custom",
        path: ["hookStartSec"],
        message: "Must be before the end of the song",
      });
    if (s.hookEndSec !== null && s.hookEndSec <= s.hookStartSec)
      ctx.addIssue({
        code: "custom",
        path: ["hookEndSec"],
        message: "Must be after the hook start",
      });
    if (s.hookEndSec !== null && s.hookEndSec > s.durationSec)
      ctx.addIssue({ code: "custom", path: ["hookEndSec"], message: "Longer than the song" });
    if (new Set(s.artistIds).size !== s.artistIds.length)
      ctx.addIssue({ code: "custom", path: ["artistIds"], message: "Artist listed twice" });
  });
export type SongInput = z.infer<typeof songInputSchema>;

export const artistInputSchema = z.object({
  name: required(120),
  slug: slugSchema,
  bio: text(2000),
  image: imageUrl,
  genres: z.array(text(40).min(1)).max(10),
});
export type ArtistInput = z.infer<typeof artistInputSchema>;

export const listInputSchema = z.object({
  title: required(120),
  slug: slugSchema,
  intro: text(1000),
  coverImage: imageUrl,
});
export type ListInput = z.infer<typeof listInputSchema>;

export const listSongsSchema = z.object({
  listId: idSchema,
  songIds: z
    .array(idSchema)
    .max(200)
    .refine((ids) => new Set(ids).size === ids.length, "A song is in the list twice"),
});

const istDateTime = z.string().transform((s, ctx) => {
  const d = istLocalToDate(s);
  if (!d) {
    ctx.addIssue({ code: "custom", message: "Pick a date and time" });
    return z.NEVER;
  }
  return d;
});

const money = int(0, 10_000_000).nullable();

export const concertInputSchema = z
  .object({
    title: required(200),
    slug: slugSchema,
    startsAt: istDateTime,
    endsAt: istDateTime,
    venueId: idSchema,
    posterUrl: imageUrl,
    priceMin: money,
    priceMax: money,
    // we never sell tickets — this must be the official seller's page
    ticketUrl: httpsUrl,
    status: z.enum(CONCERT_STATUSES),
    isDemo: z.boolean(),
    artistIds: z.array(idSchema).min(1, "Add at least one artist").max(12),
    genreIds: z.array(idSchema).max(12),
  })
  .superRefine((c, ctx) => {
    if (c.endsAt <= c.startsAt)
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Must be after the start" });
    if (c.endsAt.getTime() - c.startsAt.getTime() > 4 * 86400_000)
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "Events longer than 4 days aren't supported",
      });
    if (c.priceMin !== null && c.priceMax !== null && c.priceMax < c.priceMin)
      ctx.addIssue({ code: "custom", path: ["priceMax"], message: "Lower than the minimum price" });
  });
export type ConcertInput = z.infer<typeof concertInputSchema>;

export const venueInputSchema = z.object({
  name: required(160),
  city: z.enum(CITIES.map((c) => c.name) as [string, ...string[]]),
  address: required(300),
  // India's bounding box, roughly — catches swapped lat/lng
  lat: z.coerce.number().min(6).max(37.5),
  lng: z.coerce.number().min(68).max(97.5),
  capacity: int(1, 500_000).nullable(),
  type: z.enum(VENUE_TYPES),
});
export type VenueInput = z.infer<typeof venueInputSchema>;

export const bulkTagSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("genre"),
    value: idSchema,
    action: z.enum(["add", "remove"]),
    songIds: z.array(idSchema).min(1).max(500),
  }),
  z.object({
    kind: z.literal("occasion"),
    value: idSchema,
    action: z.enum(["add", "remove"]),
    songIds: z.array(idSchema).min(1).max(500),
  }),
  z.object({
    kind: z.literal("mood"),
    value: z.enum(MOODS),
    action: z.enum(["add", "remove"]),
    songIds: z.array(idSchema).min(1).max(500),
  }),
  z.object({
    kind: z.literal("tag"),
    value: z.enum(SONG_TAGS),
    action: z.enum(["add", "remove"]),
    songIds: z.array(idSchema).min(1).max(500),
  }),
]);
export type BulkTagInput = z.infer<typeof bulkTagSchema>;

const WRAPPERS = new Set(["song", "artist", "list", "concert", "venue"]);

/** Zod issues → { field: first message } for inline form errors ({ song: {...} } wrappers skipped). */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const keys = issue.path.filter((p): p is string => typeof p === "string");
    const key = (keys.length > 1 && WRAPPERS.has(keys[0]!) ? keys[1] : keys[0]) ?? "_form";
    out[key] ??= issue.message;
  }
  return out;
}
