// Client-safe constants (no Prisma imports) shared by UI, API and queries.

export const MOODS = [
  "HYPE",
  "HAPPY",
  "ROMANTIC",
  "CHILL",
  "SAD",
  "HEARTBREAK",
  "MOTIVATIONAL",
  "NOSTALGIC",
  "SPIRITUAL",
  "FEEL_GOOD",
  "DARK",
] as const;
export type MoodValue = (typeof MOODS)[number];

export const MOOD_LABELS: Record<MoodValue, string> = {
  HYPE: "Hype",
  HAPPY: "Happy",
  ROMANTIC: "Romantic",
  CHILL: "Chill",
  SAD: "Sad",
  HEARTBREAK: "Heartbreak",
  MOTIVATIONAL: "Motivational",
  NOSTALGIC: "Nostalgic",
  SPIRITUAL: "Spiritual",
  FEEL_GOOD: "Feel-Good",
  DARK: "Dark",
};

export const LANGUAGES = ["HINDI", "PUNJABI", "ENGLISH", "OTHER"] as const;
export type LanguageValue = (typeof LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<LanguageValue, string> = {
  HINDI: "Hindi",
  PUNJABI: "Punjabi",
  ENGLISH: "English",
  OTHER: "Other",
};

export const ERAS = ["1950s-60s", "70s", "80s", "90s", "2000s", "2010s", "2020s", "new"] as const;
export type EraValue = (typeof ERAS)[number];

export const ERA_LABELS: Record<EraValue, string> = {
  "1950s-60s": "1950s–60s",
  "70s": "70s",
  "80s": "80s",
  "90s": "90s",
  "2000s": "2000s",
  "2010s": "2010s",
  "2020s": "2020s",
  new: "New",
};

/** Inclusive year range for an era. "new" = released this year or last year. */
export function eraYearRange(era: EraValue, now = new Date()): [number, number] {
  const y = now.getFullYear();
  switch (era) {
    case "1950s-60s":
      return [1950, 1969];
    case "70s":
      return [1970, 1979];
    case "80s":
      return [1980, 1989];
    case "90s":
      return [1990, 1999];
    case "2000s":
      return [2000, 2009];
    case "2010s":
      return [2010, 2019];
    case "2020s":
      return [2020, 2029];
    case "new":
      return [y - 1, y];
  }
}

export const SORTS = ["newest", "oldest", "popular", "bpm"] as const;
export type SortValue = (typeof SORTS)[number];

export const SORT_LABELS: Record<SortValue, string> = {
  newest: "Newest",
  oldest: "Oldest",
  popular: "Most played",
  bpm: "BPM (low → high)",
};

export const SONG_TAG_LABELS = { NEW: "New", OG: "OG", TRENDING: "Trending" } as const;
export type SongTagValue = keyof typeof SONG_TAG_LABELS;

export const PAGE_SIZE = 30;
