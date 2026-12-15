export const VENUE_TYPES = ["STADIUM", "ARENA", "CLUB", "COLLEGE_FEST", "OPEN_AIR"] as const;
export type VenueTypeValue = (typeof VENUE_TYPES)[number];

export const VENUE_TYPE_LABELS: Record<VenueTypeValue, string> = {
  STADIUM: "Stadium",
  ARENA: "Arena",
  CLUB: "Club",
  COLLEGE_FEST: "College fest",
  OPEN_AIR: "Open air",
};

export type ConcertStatusValue = "UPCOMING" | "FEW_LEFT" | "SOLD_OUT" | "CANCELLED";

/** Serializable concert shape for cards, lists, calendar and client-side filtering. */
export type ConcertListItem = {
  id: string;
  slug: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
  priceMin: number | null;
  priceMax: number | null;
  status: ConcertStatusValue;
  isDemo: boolean;
  posterUrl: string | null;
  venue: { name: string; city: string; type: VenueTypeValue };
  artists: { slug: string; name: string }[];
  genres: { slug: string; name: string }[];
  /** the concert's genre slugs plus their parent slugs (so "punjabi" matches "bhangra") */
  genreKeys: string[];
};
