import type { LanguageValue, MoodValue, SongTagValue } from "./constants";

/** Serializable song shape passed from server to client components and the API. */
export type SongRowData = {
  id: string;
  title: string;
  youtubeId: string | null;
  movie: string | null;
  durationSec: number;
  hookStartSec: number;
  hookEndSec: number | null;
  year: number;
  bpm: number;
  energy: number;
  moods: MoodValue[];
  language: LanguageValue;
  tags: SongTagValue[];
  artists: { slug: string; name: string }[];
};

export type SetCardData = {
  slug: string;
  title: string;
  songCount: number;
  featuredArtists: string[];
  kind: "curated" | "smart";
};

export type GenreOption = {
  slug: string;
  name: string;
  color: string;
  children: { slug: string; name: string }[];
};
