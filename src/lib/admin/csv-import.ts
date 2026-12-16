// Pure CSV → song-import plan (no DB access), so preview and import share one code path.
import { LANGUAGES, MOODS } from "@/lib/music/constants";
import { parseClock, parseCsv, parseYouTubeId, splitMulti } from "./parse";
import { SONG_TAGS, songInputSchema, type SongInput } from "./schemas";

export const CSV_COLUMNS = [
  "title",
  "artists",
  "movie",
  "year",
  "language",
  "bpm",
  "energy",
  "duration",
  "youtube",
  "hook_start",
  "hook_end",
  "moods",
  "tags",
  "genres",
  "occasions",
] as const;
const REQUIRED = ["title", "artists", "year", "language", "bpm", "duration"] as const;
export const MAX_IMPORT_ROWS = 1000;

export const CSV_TEMPLATE =
  CSV_COLUMNS.join(",") +
  "\n" +
  '"Example Song","Artist One | Artist Two","Example Movie",2024,HINDI,128,8,3:45,https://www.youtube.com/watch?v=XXXXXXXXXXX,62,95,"HYPE|HAPPY",TRENDING,"bollywood-dance|punjabi-pop","wedding-sangeet"\n';

export type ImportLookups = {
  /** lower-cased artist slug AND lower-cased name → id */
  artists: Map<string, string>;
  genres: Map<string, string>; // slug → id
  occasions: Map<string, string>; // slug → id
  songsByYoutube: Map<string, string>; // youtubeId → song id
  songsByKey: Map<string, string>; // songKey(title, year) → song id
};

export const songKey = (title: string, year: number) =>
  `${title.trim().toLowerCase().replace(/\s+/g, " ")}|${year}`;

export type PlannedRow = {
  line: number; // 1-based line in the file (header = 1)
  title: string;
  action: "create" | "update" | "error";
  songId?: string;
  input?: SongInput;
  /** optional fields whose cell was filled in; on updates, the others keep the current value */
  provided?: OptionalField[];
  errors: string[];
};

/** CSV column → song field, for the columns that may be left blank. */
const OPTIONAL_COLUMNS = {
  movie: "movie",
  energy: "energy",
  youtube: "youtubeId",
  hook_start: "hookStartSec",
  hook_end: "hookEndSec",
  moods: "moods",
  tags: "tags",
  genres: "genreIds",
  occasions: "occasionIds",
} as const satisfies Partial<Record<(typeof CSV_COLUMNS)[number], keyof SongInput>>;
export type OptionalField = (typeof OPTIONAL_COLUMNS)[keyof typeof OPTIONAL_COLUMNS];

/**
 * Updates only change what the file says: blank optional cells keep the song's current value.
 * Returns the merged input re-validated (hook vs duration etc.), or the validation errors.
 */
export function mergeUpdate(
  current: SongInput,
  incoming: SongInput,
  provided: OptionalField[],
): { input: SongInput } | { errors: string[] } {
  const merged: Record<string, unknown> = { ...incoming };
  for (const field of Object.values(OPTIONAL_COLUMNS))
    if (!provided.includes(field)) merged[field] = current[field];
  const parsed = songInputSchema.safeParse(merged);
  return parsed.success
    ? { input: parsed.data }
    : { errors: parsed.error.issues.map((i) => `${i.path.join(".") || "row"}: ${i.message}`) };
}

export type ImportPlan = { fileErrors: string[]; rows: PlannedRow[] };

export function planSongImport(csvText: string, lookups: ImportLookups): ImportPlan {
  const table = parseCsv(csvText);
  if (table.length === 0) return { fileErrors: ["The file is empty"], rows: [] };

  const header = table[0]!.map((h) =>
    h
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_"),
  );
  const missing = REQUIRED.filter((c) => !header.includes(c));
  const unknown = header.filter((h) => h && !(CSV_COLUMNS as readonly string[]).includes(h));
  const fileErrors: string[] = [];
  if (missing.length) fileErrors.push(`Missing column(s): ${missing.join(", ")}`);
  if (unknown.length) fileErrors.push(`Unknown column(s): ${unknown.join(", ")}`);
  if (table.length - 1 > MAX_IMPORT_ROWS)
    fileErrors.push(`Too many rows (max ${MAX_IMPORT_ROWS} per import)`);
  if (fileErrors.length) return { fileErrors, rows: [] };

  const seenYoutube = new Map<string, number>();
  const seenKey = new Map<string, number>();
  const rows: PlannedRow[] = [];

  table.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const get = (col: (typeof CSV_COLUMNS)[number]) => {
      const idx = header.indexOf(col);
      return idx === -1 ? "" : (cells[idx] ?? "").trim();
    };
    const errors: string[] = [];
    const title = get("title");

    // lookups that zod can't do
    const artistIds = splitMulti(get("artists")).map((a) => {
      const id = lookups.artists.get(a.toLowerCase());
      if (!id) errors.push(`Unknown artist "${a}" — add it in Admin → Artists first`);
      return id ?? "";
    });
    const genreIds = splitMulti(get("genres")).map((g) => {
      const id = lookups.genres.get(g.toLowerCase());
      if (!id) errors.push(`Unknown genre slug "${g}"`);
      return id ?? "";
    });
    const occasionIds = splitMulti(get("occasions")).map((o) => {
      const id = lookups.occasions.get(o.toLowerCase());
      if (!id) errors.push(`Unknown occasion slug "${o}"`);
      return id ?? "";
    });
    const moods = splitMulti(get("moods")).map((m) => m.toUpperCase().replace(/[\s-]+/g, "_"));
    for (const m of moods)
      if (!(MOODS as readonly string[]).includes(m)) errors.push(`Unknown mood "${m}"`);
    const tags = splitMulti(get("tags")).map((t) => t.toUpperCase());
    for (const t of tags)
      if (!(SONG_TAGS as readonly string[]).includes(t)) errors.push(`Unknown tag "${t}"`);
    const language = get("language").toUpperCase();
    if (language && !(LANGUAGES as readonly string[]).includes(language))
      errors.push(`Language must be one of ${LANGUAGES.join(", ")}`);

    const yt = get("youtube");
    const youtubeId = yt ? parseYouTubeId(yt) : null;
    if (yt && !youtubeId) errors.push(`"${yt}" is not a YouTube video link or id`);
    const duration = parseClock(get("duration"));
    if (get("duration") && duration === null)
      errors.push(`Duration "${get("duration")}" — use 3:45 or seconds`);
    const hookStart = get("hook_start") ? parseClock(get("hook_start")) : 0;
    const hookEnd = get("hook_end") ? parseClock(get("hook_end")) : null;
    if (hookStart === null) errors.push("hook_start — use 1:02 or seconds");
    if (get("hook_end") && hookEnd === null) errors.push("hook_end — use 1:35 or seconds");

    if (errors.length) {
      rows.push({ line, title, action: "error", errors });
      return;
    }

    const parsed = songInputSchema.safeParse({
      title,
      movie: get("movie"),
      year: get("year"),
      language,
      bpm: get("bpm"),
      energy: get("energy") || 5,
      durationSec: duration,
      hookStartSec: hookStart,
      hookEndSec: hookEnd,
      youtubeId,
      moods: [...new Set(moods)],
      tags: [...new Set(tags)],
      artistIds,
      genreIds: [...new Set(genreIds)],
      occasionIds: [...new Set(occasionIds)],
    });
    if (!parsed.success) {
      rows.push({
        line,
        title,
        action: "error",
        errors: parsed.error.issues.map((iss) => `${iss.path.join(".") || "row"}: ${iss.message}`),
      });
      return;
    }
    const input = parsed.data;

    // duplicates inside the file
    const key = songKey(input.title, input.year);
    const dupLine = (input.youtubeId && seenYoutube.get(input.youtubeId)) || seenKey.get(key);
    if (dupLine) {
      rows.push({ line, title, action: "error", errors: [`Same song as line ${dupLine}`] });
      return;
    }
    if (input.youtubeId) seenYoutube.set(input.youtubeId, line);
    seenKey.set(key, line);

    // match an existing song: by video id first, then title + year
    const byYt = input.youtubeId ? lookups.songsByYoutube.get(input.youtubeId) : undefined;
    const byKey = lookups.songsByKey.get(key);
    if (byYt && byKey && byYt !== byKey) {
      rows.push({
        line,
        title,
        action: "error",
        errors: ["This video id belongs to a different song than the title + year match"],
      });
      return;
    }
    const songId = byYt ?? byKey;
    const provided = (
      Object.entries(OPTIONAL_COLUMNS) as [keyof typeof OPTIONAL_COLUMNS, OptionalField][]
    )
      .filter(([col]) => get(col) !== "")
      .map(([, field]) => field);
    rows.push({
      line,
      title,
      action: songId ? "update" : "create",
      songId,
      input,
      provided,
      errors: [],
    });
  });

  return { fileErrors: [], rows };
}
