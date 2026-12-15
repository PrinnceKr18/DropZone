import { z } from "zod";

// Client-safe Zod helpers shared by URL-driven filters (songs, concerts).

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Accepts "a,b" or ["a","b"] (repeated query params) → de-duplicated array of valid items. */
export function csv<T extends z.ZodType<string, string>>(item: T, max = 20) {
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

/** Optional integer from a query string; "" counts as unset. */
export const optInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v == null ? undefined : v),
    z.coerce.number().int().min(min).max(max).optional(),
  );

type ParamInput = URLSearchParams | Record<string, string | string[] | undefined>;

function toRecord(input: ParamInput): Record<string, string | string[]> {
  const record: Record<string, string | string[]> = {};
  if (input instanceof URLSearchParams) {
    for (const key of new Set(input.keys())) {
      const all = input.getAll(key);
      record[key] = all.length > 1 ? all : (all[0] ?? "");
    }
  } else {
    for (const [k, v] of Object.entries(input)) if (v != null) record[k] = v;
  }
  return record;
}

/**
 * Parse query params with `schema`, dropping only the fields that fail
 * (e.g. a half-typed "yearMin=19") instead of rejecting the whole filter.
 */
export function parseLenient<S extends z.ZodType>(schema: S, input: ParamInput): z.output<S> {
  const record = toRecord(input);
  for (let attempt = 0; attempt < 12; attempt++) {
    const parsed = schema.safeParse(record);
    if (parsed.success) return parsed.data;
    const bad = new Set(parsed.error.issues.map((i) => String(i.path[0])));
    if (bad.size === 0) break;
    for (const key of bad) delete record[key];
  }
  return schema.parse({});
}
