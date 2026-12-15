import { z } from "zod";

import { ERAS, LANGUAGES, MOODS, SORTS } from "./constants";

// Client-safe: the schema is shared by the browser UI (URL ↔ state), the API route,
// and SmartList.filter validation.

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Accepts "a,b" or ["a","b"] (repeated query params) and returns a de-duplicated array. */
function csv<T extends z.ZodType<string, string>>(item: T, max = 20) {
  return z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      if (v == null) return [];
      const parts = (Array.isArray(v) ? v : [v]).flatMap((s) => s.split(","));
      return [...new Set(parts.map((s) => s.trim()).filter(Boolean))];
    })
    .pipe(z.array(item).max(max));
}

const optInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v == null ? undefined : v),
    z.coerce.number().int().min(min).max(max).optional(),
  );

export const songFilterSchema = z.object({
  q: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => v || undefined),
  genres: csv(z.string().regex(SLUG).max(60)),
  moods: csv(z.enum(MOODS)),
  occasions: csv(z.string().regex(SLUG).max(60)),
  eras: csv(z.enum(ERAS)),
  languages: csv(z.enum(LANGUAGES)),
  yearMin: optInt(1900, 2100),
  yearMax: optInt(1900, 2100),
  bpmMin: optInt(40, 220),
  bpmMax: optInt(40, 220),
  sort: z.enum(SORTS).catch("newest").default("newest"),
});

export type SongFilter = z.output<typeof songFilterSchema>;
export type SongFilterInput = z.input<typeof songFilterSchema>;

/** SmartList.filter JSON uses the same vocabulary, minus free-text search and sort. */
export const smartListFilterSchema = songFilterSchema.omit({ q: true, sort: true });

/** Parse URLSearchParams (or Next's searchParams record) into a validated filter. */
export function parseSongFilter(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): SongFilter {
  const record: Record<string, string | string[]> = {};
  if (input instanceof URLSearchParams) {
    for (const key of new Set(input.keys())) {
      const all = input.getAll(key);
      record[key] = all.length > 1 ? all : (all[0] ?? "");
    }
  } else {
    for (const [k, v] of Object.entries(input)) if (v != null) record[k] = v;
  }
  // Invalid fields are dropped one by one (e.g. a half-typed "yearMin=19"), keeping the rest.
  for (let attempt = 0; attempt < 12; attempt++) {
    const parsed = songFilterSchema.safeParse(record);
    if (parsed.success) return parsed.data;
    const bad = new Set(parsed.error.issues.map((i) => String(i.path[0])));
    if (bad.size === 0) break;
    for (const key of bad) delete record[key];
  }
  return songFilterSchema.parse({});
}

/** Serialise a filter back to a compact query string (omits defaults/empties). */
export function songFilterToSearchParams(f: Partial<SongFilter>): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  for (const key of ["genres", "moods", "occasions", "eras", "languages"] as const) {
    const v = f[key];
    if (v && v.length) p.set(key, v.join(","));
  }
  for (const key of ["yearMin", "yearMax", "bpmMin", "bpmMax"] as const) {
    const v = f[key];
    if (v != null) p.set(key, String(v));
  }
  if (f.sort && f.sort !== "newest") p.set("sort", f.sort);
  return p;
}

export function activeFilterCount(f: SongFilter): number {
  return (
    f.genres.length +
    f.moods.length +
    f.occasions.length +
    f.eras.length +
    f.languages.length +
    (f.yearMin != null || f.yearMax != null ? 1 : 0) +
    (f.bpmMin != null || f.bpmMax != null ? 1 : 0)
  );
}
