import { z } from "zod";

import { csv, ISO_DATE, optInt, parseLenient, SLUG } from "@/lib/validation";
import { citySlug } from "./cities";
import { dateRange, overlaps } from "./dates";
import { VENUE_TYPES, type ConcertListItem } from "./types";

export const concertFilterSchema = z.object({
  city: z.string().regex(SLUG).max(40).optional(),
  when: z.enum(["all", "weekend", "month", "custom"]).catch("all").default("all"),
  from: z.string().regex(ISO_DATE).optional(),
  to: z.string().regex(ISO_DATE).optional(),
  genres: csv(z.string().regex(SLUG).max(60)),
  artist: z.string().regex(SLUG).max(60).optional(),
  priceMin: optInt(0, 1_000_000),
  priceMax: optInt(0, 1_000_000),
  venueTypes: csv(z.enum(VENUE_TYPES)),
  view: z.enum(["list", "calendar"]).catch("list").default("list"),
});

export type ConcertFilter = z.output<typeof concertFilterSchema>;

export function parseConcertFilter(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): ConcertFilter {
  return parseLenient(concertFilterSchema, input);
}

export function concertFilterToSearchParams(f: ConcertFilter): URLSearchParams {
  const p = new URLSearchParams();
  if (f.city) p.set("city", f.city);
  if (f.when !== "all") p.set("when", f.when);
  if (f.when === "custom") {
    if (f.from) p.set("from", f.from);
    if (f.to) p.set("to", f.to);
  }
  if (f.genres.length) p.set("genres", f.genres.join(","));
  if (f.artist) p.set("artist", f.artist);
  if (f.priceMin != null) p.set("priceMin", String(f.priceMin));
  if (f.priceMax != null) p.set("priceMax", String(f.priceMax));
  if (f.venueTypes.length) p.set("venueTypes", f.venueTypes.join(","));
  if (f.view !== "list") p.set("view", f.view);
  return p;
}

/** Pure, client-side filter. Ended events are always excluded (past events auto-hide). */
export function filterConcerts(
  items: ConcertListItem[],
  f: ConcertFilter,
  now: Date,
): ConcertListItem[] {
  const range = dateRange(f.when, now, f.from, f.to);
  return items.filter((c) => {
    if (c.endsAt <= now) return false;
    if (f.city && citySlug(c.venue.city) !== f.city) return false;
    if (range && !overlaps(c, range)) return false;
    if (f.genres.length && !f.genres.some((g) => c.genreKeys.includes(g))) return false;
    if (f.artist && !c.artists.some((a) => a.slug === f.artist)) return false;
    if (f.venueTypes.length && !f.venueTypes.includes(c.venue.type)) return false;
    // price ranges overlap the requested band
    if (f.priceMin != null && (c.priceMax ?? c.priceMin ?? 0) < f.priceMin) return false;
    if (f.priceMax != null && (c.priceMin ?? 0) > f.priceMax) return false;
    return true;
  });
}

export function activeConcertFilterCount(f: ConcertFilter): number {
  return (
    f.genres.length +
    f.venueTypes.length +
    (f.artist ? 1 : 0) +
    (f.priceMin != null || f.priceMax != null ? 1 : 0)
  );
}
