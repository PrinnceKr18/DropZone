/**
 * Seed catalog for local development.
 *
 * Song titles, artists, films and years are public facts. BPM, energy, duration and hook
 * points are APPROXIMATE starting values for testing — edit them in the admin panel.
 *
 * YouTube IDs are intentionally NOT included: put verified OFFICIAL upload IDs in
 * `youtube-ids.json` (key = song key) or paste the URL in the admin panel (Phase 7).
 */

export type MoodKey =
  | "HYPE"
  | "HAPPY"
  | "ROMANTIC"
  | "CHILL"
  | "SAD"
  | "HEARTBREAK"
  | "MOTIVATIONAL"
  | "NOSTALGIC"
  | "SPIRITUAL"
  | "FEEL_GOOD"
  | "DARK";
export type LanguageKey = "HINDI" | "PUNJABI" | "ENGLISH" | "OTHER";
export type TagKey = "NEW" | "OG" | "TRENDING";

export type SeedArtist = {
  slug: string;
  name: string;
  bio: string;
  genres: string[];
};

export type SeedSong = {
  key: string;
  title: string;
  movie?: string;
  artists: string[]; // artist slugs, in credit order
  year: number;
  durationSec: number;
  hookStartSec: number;
  hookEndSec: number;
  bpm: number;
  energy: number; // 1–10
  moods: MoodKey[]; // first = primary mood
  language: LanguageKey;
  tags: TagKey[];
};

export type SeedList = {
  slug: string;
  title: string;
  intro: string;
  songs: string[]; // song keys, in set order
};

export const artists: SeedArtist[] = [
  {
    slug: "arijit-singh",
    name: "Arijit Singh",
    bio: "Playback singer and composer behind many of Bollywood's biggest romantic songs of the 2010s and 2020s.",
    genres: ["Bollywood", "Romantic", "Sufi"],
  },
  {
    slug: "diljit-dosanjh",
    name: "Diljit Dosanjh",
    bio: "Punjabi singer, songwriter and actor whose stadium tours took Punjabi pop to audiences worldwide.",
    genres: ["Punjabi Pop", "Bhangra"],
  },
  {
    slug: "badshah",
    name: "Badshah",
    bio: "Rapper, singer and producer known for chart-topping Hindi and Punjabi party anthems.",
    genres: ["Hip-Hop", "Bollywood", "Punjabi Pop"],
  },
  {
    slug: "neha-kakkar",
    name: "Neha Kakkar",
    bio: "Playback singer whose voice is on a long run of Bollywood dance-floor hits.",
    genres: ["Bollywood", "Dance"],
  },
  {
    slug: "yo-yo-honey-singh",
    name: "Yo Yo Honey Singh",
    bio: "Rapper and music producer who helped define the Punjabi-Hindi party sound of the 2010s.",
    genres: ["Hip-Hop", "Punjabi Pop", "Bollywood"],
  },
  {
    slug: "guru-randhawa",
    name: "Guru Randhawa",
    bio: "Punjabi singer-songwriter with a string of crossover pop hits.",
    genres: ["Punjabi Pop", "Bollywood"],
  },
  {
    slug: "ap-dhillon",
    name: "AP Dhillon",
    bio: "Punjabi-Canadian singer and producer blending Punjabi vocals with hip-hop and R&B production.",
    genres: ["Punjabi Pop", "Hip-Hop", "R&B"],
  },
  {
    slug: "karan-aujla",
    name: "Karan Aujla",
    bio: "Punjabi singer and songwriter known for hit singles and a sharp lyrical style.",
    genres: ["Punjabi Pop", "Hip-Hop"],
  },
  {
    slug: "shreya-ghoshal",
    name: "Shreya Ghoshal",
    bio: "Celebrated playback singer with classical training, heard on countless Bollywood songs.",
    genres: ["Bollywood", "Classical", "Romantic"],
  },
  {
    slug: "sunidhi-chauhan",
    name: "Sunidhi Chauhan",
    bio: "Powerhouse playback singer behind some of Bollywood's most iconic dance numbers.",
    genres: ["Bollywood", "Dance"],
  },
];

// prettier-ignore
export const songs: SeedSong[] = [
  // ── Neha Kakkar / Badshah ──
  { key: "kala-chashma", title: "Kala Chashma", movie: "Baar Baar Dekho", artists: ["badshah", "neha-kakkar"], year: 2016, durationSec: 188, hookStartSec: 52, hookEndSec: 100, bpm: 96, energy: 9, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "london-thumakda", title: "London Thumakda", movie: "Queen", artists: ["neha-kakkar"], year: 2014, durationSec: 220, hookStartSec: 30, hookEndSec: 85, bpm: 104, energy: 8, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "dilbar", title: "Dilbar", movie: "Satyameva Jayate", artists: ["neha-kakkar"], year: 2018, durationSec: 177, hookStartSec: 40, hookEndSec: 90, bpm: 100, energy: 8, moods: ["HYPE"], language: "HINDI", tags: [] },
  { key: "aankh-marey", title: "Aankh Marey", movie: "Simmba", artists: ["neha-kakkar"], year: 2018, durationSec: 210, hookStartSec: 45, hookEndSec: 95, bpm: 110, energy: 9, moods: ["HYPE"], language: "HINDI", tags: [] },
  { key: "garmi", title: "Garmi", movie: "Street Dancer 3D", artists: ["badshah", "neha-kakkar"], year: 2020, durationSec: 172, hookStartSec: 38, hookEndSec: 88, bpm: 102, energy: 9, moods: ["HYPE"], language: "HINDI", tags: [] },
  { key: "dj-waley-babu", title: "DJ Waley Babu", artists: ["badshah"], year: 2015, durationSec: 214, hookStartSec: 35, hookEndSec: 90, bpm: 112, energy: 8, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "genda-phool", title: "Genda Phool", artists: ["badshah"], year: 2020, durationSec: 172, hookStartSec: 30, hookEndSec: 80, bpm: 98, energy: 7, moods: ["HYPE"], language: "HINDI", tags: [] },
  { key: "paagal", title: "Paagal", artists: ["badshah"], year: 2019, durationSec: 182, hookStartSec: 25, hookEndSec: 75, bpm: 106, energy: 8, moods: ["HYPE"], language: "HINDI", tags: [] },
  { key: "abhi-toh-party", title: "Abhi Toh Party Shuru Hui Hai", movie: "Khoobsurat", artists: ["badshah"], year: 2014, durationSec: 205, hookStartSec: 20, hookEndSec: 75, bpm: 118, energy: 9, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "saturday-saturday", title: "Saturday Saturday", movie: "Humpty Sharma Ki Dulhania", artists: ["badshah"], year: 2014, durationSec: 218, hookStartSec: 40, hookEndSec: 95, bpm: 120, energy: 9, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "tareefan", title: "Tareefan", movie: "Veere Di Wedding", artists: ["badshah"], year: 2018, durationSec: 196, hookStartSec: 35, hookEndSec: 85, bpm: 100, energy: 7, moods: ["HYPE"], language: "HINDI", tags: [] },

  // ── Yo Yo Honey Singh ──
  { key: "blue-eyes", title: "Blue Eyes", artists: ["yo-yo-honey-singh"], year: 2013, durationSec: 225, hookStartSec: 50, hookEndSec: 100, bpm: 128, energy: 9, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "brown-rang", title: "Brown Rang", artists: ["yo-yo-honey-singh"], year: 2011, durationSec: 230, hookStartSec: 45, hookEndSec: 100, bpm: 100, energy: 8, moods: ["HYPE"], language: "PUNJABI", tags: ["OG"] },
  { key: "lungi-dance", title: "Lungi Dance", movie: "Chennai Express", artists: ["yo-yo-honey-singh"], year: 2013, durationSec: 195, hookStartSec: 30, hookEndSec: 85, bpm: 114, energy: 9, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "angreji-beat", title: "Angreji Beat", movie: "Cocktail", artists: ["yo-yo-honey-singh"], year: 2012, durationSec: 220, hookStartSec: 40, hookEndSec: 95, bpm: 104, energy: 9, moods: ["HYPE"], language: "PUNJABI", tags: ["OG"] },
  { key: "chaar-botal-vodka", title: "Chaar Botal Vodka", movie: "Ragini MMS 2", artists: ["yo-yo-honey-singh"], year: 2014, durationSec: 215, hookStartSec: 35, hookEndSec: 90, bpm: 126, energy: 9, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "love-dose", title: "Love Dose", artists: ["yo-yo-honey-singh"], year: 2014, durationSec: 230, hookStartSec: 45, hookEndSec: 100, bpm: 98, energy: 7, moods: ["ROMANTIC"], language: "HINDI", tags: ["OG"] },

  // ── Diljit Dosanjh ──
  { key: "lover", title: "Lover", artists: ["diljit-dosanjh"], year: 2021, durationSec: 190, hookStartSec: 35, hookEndSec: 85, bpm: 92, energy: 6, moods: ["ROMANTIC"], language: "PUNJABI", tags: ["TRENDING"] },
  { key: "goat", title: "G.O.A.T.", artists: ["diljit-dosanjh"], year: 2020, durationSec: 200, hookStartSec: 30, hookEndSec: 80, bpm: 95, energy: 8, moods: ["HYPE"], language: "PUNJABI", tags: ["TRENDING"] },
  { key: "do-you-know", title: "Do You Know", artists: ["diljit-dosanjh"], year: 2016, durationSec: 215, hookStartSec: 40, hookEndSec: 95, bpm: 90, energy: 5, moods: ["ROMANTIC"], language: "PUNJABI", tags: [] },
  { key: "patiala-peg", title: "Patiala Peg", artists: ["diljit-dosanjh"], year: 2015, durationSec: 200, hookStartSec: 30, hookEndSec: 80, bpm: 104, energy: 8, moods: ["HYPE"], language: "PUNJABI", tags: ["OG"] },
  { key: "naina-crew", title: "Naina", movie: "Crew", artists: ["diljit-dosanjh", "badshah"], year: 2024, durationSec: 180, hookStartSec: 35, hookEndSec: 85, bpm: 100, energy: 8, moods: ["HYPE"], language: "HINDI", tags: ["NEW", "TRENDING"] },
  { key: "proper-patola", title: "Proper Patola", artists: ["diljit-dosanjh", "badshah"], year: 2014, durationSec: 200, hookStartSec: 30, hookEndSec: 80, bpm: 105, energy: 8, moods: ["HYPE"], language: "PUNJABI", tags: ["OG"] },

  // ── Guru Randhawa ──
  { key: "lahore", title: "Lahore", artists: ["guru-randhawa"], year: 2017, durationSec: 215, hookStartSec: 30, hookEndSec: 80, bpm: 100, energy: 7, moods: ["HYPE"], language: "PUNJABI", tags: [] },
  { key: "high-rated-gabru", title: "High Rated Gabru", artists: ["guru-randhawa"], year: 2017, durationSec: 205, hookStartSec: 35, hookEndSec: 85, bpm: 108, energy: 8, moods: ["HYPE"], language: "PUNJABI", tags: [] },
  { key: "suit-suit", title: "Suit Suit", movie: "Hindi Medium", artists: ["guru-randhawa"], year: 2017, durationSec: 190, hookStartSec: 30, hookEndSec: 80, bpm: 102, energy: 8, moods: ["HYPE"], language: "PUNJABI", tags: [] },
  { key: "made-in-india", title: "Made in India", artists: ["guru-randhawa"], year: 2018, durationSec: 205, hookStartSec: 35, hookEndSec: 85, bpm: 96, energy: 6, moods: ["ROMANTIC"], language: "PUNJABI", tags: [] },
  { key: "ishare-tere", title: "Ishare Tere", artists: ["guru-randhawa"], year: 2018, durationSec: 200, hookStartSec: 30, hookEndSec: 80, bpm: 98, energy: 6, moods: ["ROMANTIC"], language: "PUNJABI", tags: [] },

  // ── AP Dhillon ──
  { key: "brown-munde", title: "Brown Munde", artists: ["ap-dhillon"], year: 2020, durationSec: 268, hookStartSec: 20, hookEndSec: 75, bpm: 94, energy: 8, moods: ["HYPE"], language: "PUNJABI", tags: ["TRENDING"] },
  { key: "excuses", title: "Excuses", artists: ["ap-dhillon"], year: 2020, durationSec: 176, hookStartSec: 25, hookEndSec: 75, bpm: 90, energy: 5, moods: ["CHILL"], language: "PUNJABI", tags: ["TRENDING"] },
  { key: "insane", title: "Insane", artists: ["ap-dhillon"], year: 2021, durationSec: 210, hookStartSec: 30, hookEndSec: 80, bpm: 100, energy: 8, moods: ["HYPE"], language: "PUNJABI", tags: [] },
  { key: "summer-high", title: "Summer High", artists: ["ap-dhillon"], year: 2022, durationSec: 190, hookStartSec: 30, hookEndSec: 80, bpm: 110, energy: 6, moods: ["CHILL"], language: "PUNJABI", tags: ["TRENDING"] },

  // ── Karan Aujla ──
  { key: "softly", title: "Softly", artists: ["karan-aujla"], year: 2023, durationSec: 160, hookStartSec: 20, hookEndSec: 70, bpm: 104, energy: 8, moods: ["HYPE"], language: "PUNJABI", tags: ["TRENDING"] },
  { key: "tauba-tauba", title: "Tauba Tauba", movie: "Bad Newz", artists: ["karan-aujla"], year: 2024, durationSec: 210, hookStartSec: 35, hookEndSec: 85, bpm: 100, energy: 9, moods: ["HYPE"], language: "PUNJABI", tags: ["NEW", "TRENDING"] },
  { key: "admirin-you", title: "Admirin' You", artists: ["karan-aujla"], year: 2023, durationSec: 190, hookStartSec: 30, hookEndSec: 80, bpm: 92, energy: 5, moods: ["ROMANTIC"], language: "PUNJABI", tags: [] },

  // ── Arijit Singh ──
  { key: "tum-hi-ho", title: "Tum Hi Ho", movie: "Aashiqui 2", artists: ["arijit-singh"], year: 2013, durationSec: 262, hookStartSec: 45, hookEndSec: 110, bpm: 94, energy: 3, moods: ["SAD"], language: "HINDI", tags: ["OG"] },
  { key: "channa-mereya", title: "Channa Mereya", movie: "Ae Dil Hai Mushkil", artists: ["arijit-singh"], year: 2016, durationSec: 289, hookStartSec: 70, hookEndSec: 140, bpm: 85, energy: 3, moods: ["SAD"], language: "HINDI", tags: [] },
  { key: "kesariya", title: "Kesariya", movie: "Brahmastra", artists: ["arijit-singh"], year: 2022, durationSec: 268, hookStartSec: 40, hookEndSec: 100, bpm: 92, energy: 5, moods: ["ROMANTIC"], language: "HINDI", tags: ["TRENDING"] },
  { key: "ilahi", title: "Ilahi", movie: "Yeh Jawaani Hai Deewani", artists: ["arijit-singh"], year: 2013, durationSec: 225, hookStartSec: 30, hookEndSec: 85, bpm: 116, energy: 6, moods: ["CHILL"], language: "HINDI", tags: ["OG"] },
  { key: "gerua", title: "Gerua", movie: "Dilwale", artists: ["arijit-singh"], year: 2015, durationSec: 345, hookStartSec: 60, hookEndSec: 120, bpm: 86, energy: 4, moods: ["ROMANTIC"], language: "HINDI", tags: [] },
  { key: "apna-bana-le", title: "Apna Bana Le", movie: "Bhediya", artists: ["arijit-singh"], year: 2022, durationSec: 261, hookStartSec: 45, hookEndSec: 105, bpm: 84, energy: 3, moods: ["ROMANTIC"], language: "HINDI", tags: [] },

  // ── Shreya Ghoshal ──
  { key: "chikni-chameli", title: "Chikni Chameli", movie: "Agneepath", artists: ["shreya-ghoshal"], year: 2012, durationSec: 304, hookStartSec: 40, hookEndSec: 100, bpm: 118, energy: 9, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "ghoomar", title: "Ghoomar", movie: "Padmaavat", artists: ["shreya-ghoshal"], year: 2018, durationSec: 282, hookStartSec: 30, hookEndSec: 90, bpm: 92, energy: 6, moods: ["CHILL"], language: "HINDI", tags: [] },
  { key: "nagada-sang-dhol", title: "Nagada Sang Dhol", movie: "Goliyon Ki Raasleela Ram-Leela", artists: ["shreya-ghoshal"], year: 2013, durationSec: 335, hookStartSec: 55, hookEndSec: 120, bpm: 112, energy: 8, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "manwa-laage", title: "Manwa Laage", movie: "Happy New Year", artists: ["shreya-ghoshal", "arijit-singh"], year: 2014, durationSec: 282, hookStartSec: 40, hookEndSec: 100, bpm: 88, energy: 4, moods: ["ROMANTIC"], language: "HINDI", tags: [] },
  { key: "deewani-mastani", title: "Deewani Mastani", movie: "Bajirao Mastani", artists: ["shreya-ghoshal"], year: 2015, durationSec: 340, hookStartSec: 70, hookEndSec: 130, bpm: 90, energy: 4, moods: ["ROMANTIC"], language: "HINDI", tags: [] },

  // ── Sunidhi Chauhan ──
  { key: "sheila-ki-jawani", title: "Sheila Ki Jawani", movie: "Tees Maar Khan", artists: ["sunidhi-chauhan"], year: 2010, durationSec: 265, hookStartSec: 45, hookEndSec: 100, bpm: 124, energy: 9, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "kamli", title: "Kamli", movie: "Dhoom 3", artists: ["sunidhi-chauhan"], year: 2013, durationSec: 262, hookStartSec: 40, hookEndSec: 100, bpm: 120, energy: 8, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "desi-girl", title: "Desi Girl", movie: "Dostana", artists: ["sunidhi-chauhan"], year: 2008, durationSec: 305, hookStartSec: 50, hookEndSec: 110, bpm: 118, energy: 9, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
  { key: "dhoom-machale", title: "Dhoom Machale", movie: "Dhoom", artists: ["sunidhi-chauhan"], year: 2004, durationSec: 240, hookStartSec: 30, hookEndSec: 90, bpm: 130, energy: 10, moods: ["HYPE"], language: "HINDI", tags: ["OG"] },
];

export const lists: SeedList[] = [
  {
    slug: "hindi-dance",
    title: "Hindi Dance",
    intro:
      "Floor-fillers from Bollywood's biggest dance numbers — from the Dhoom era to this year's chart-toppers. Hit play and let the set run.",
    songs: [
      "kala-chashma",
      "aankh-marey",
      "dilbar",
      "garmi",
      "abhi-toh-party",
      "saturday-saturday",
      "sheila-ki-jawani",
      "kamli",
      "desi-girl",
      "chikni-chameli",
      "lungi-dance",
      "chaar-botal-vodka",
      "paagal",
      "genda-phool",
      "tauba-tauba",
      "naina-crew",
      "dhoom-machale",
    ],
  },
  {
    slug: "punjabi-bangers",
    title: "Punjabi Bangers",
    intro:
      "Dhol, bass and swagger. The Punjabi tracks that take over every party, from Honey Singh classics to the new wave of AP Dhillon and Karan Aujla.",
    songs: [
      "brown-munde",
      "softly",
      "goat",
      "high-rated-gabru",
      "lahore",
      "patiala-peg",
      "proper-patola",
      "insane",
      "excuses",
      "summer-high",
      "lover",
      "do-you-know",
      "admirin-you",
      "brown-rang",
      "angreji-beat",
      "made-in-india",
      "dj-waley-babu",
    ],
  },
  {
    slug: "wedding-sangeet",
    title: "Wedding Sangeet",
    intro:
      "Everything you need for the sangeet night — choreography favourites, family-friendly bangers and the slow one for the couple's entry.",
    songs: [
      "london-thumakda",
      "kala-chashma",
      "tareefan",
      "suit-suit",
      "nagada-sang-dhol",
      "ghoomar",
      "patiala-peg",
      "proper-patola",
      "manwa-laage",
      "kesariya",
      "desi-girl",
      "saturday-saturday",
      "ishare-tere",
      "abhi-toh-party",
      "lungi-dance",
    ],
  },
  {
    slug: "gym",
    title: "Gym",
    intro: "High-BPM Hindi and Punjabi tracks to push the last rep. No slow songs, no skips.",
    songs: [
      "dhoom-machale",
      "blue-eyes",
      "chaar-botal-vodka",
      "brown-munde",
      "insane",
      "goat",
      "high-rated-gabru",
      "paagal",
      "dj-waley-babu",
      "lahore",
      "softly",
      "tauba-tauba",
    ],
  },
  {
    slug: "road-trip",
    title: "Road Trip",
    intro:
      "Windows down, volume up. Sing-along Bollywood and laid-back Punjabi for the long drive.",
    songs: [
      "ilahi",
      "excuses",
      "summer-high",
      "lover",
      "kesariya",
      "made-in-india",
      "do-you-know",
      "ishare-tere",
      "admirin-you",
      "love-dose",
      "gerua",
      "manwa-laage",
      "apna-bana-le",
      "tum-hi-ho",
      "channa-mereya",
      "deewani-mastani",
    ],
  },
];

/**
 * Genre (sub-genre or parent slug), occasion and extra-mood tags per song.
 * Kept separate from the song rows so the catalog above stays scannable.
 */
// prettier-ignore
export const songTags: Record<string, { g: string[]; o: string[]; m?: MoodKey[] }> = {
  "kala-chashma": { g: ["bollywood-dance", "sangeet", "club-bangers"], o: ["party", "wedding", "house-party"], m: ["HAPPY"] },
  "london-thumakda": { g: ["bollywood-dance", "sangeet", "mehendi"], o: ["wedding", "party"], m: ["HAPPY", "FEEL_GOOD"] },
  "dilbar": { g: ["item-song", "bollywood-dance", "remix-mashup"], o: ["party"] },
  "aankh-marey": { g: ["bollywood-dance", "remix-mashup", "club-bangers"], o: ["party", "college-fest"] },
  "garmi": { g: ["bollywood-dance", "item-song"], o: ["party", "college-fest"] },
  "dj-waley-babu": { g: ["desi-rap", "club-bangers"], o: ["party", "gym"] },
  "genda-phool": { g: ["desi-rap", "holi"], o: ["party", "house-party"], m: ["HAPPY"] },
  "paagal": { g: ["desi-rap", "club-bangers"], o: ["party", "gym"] },
  "abhi-toh-party": { g: ["bollywood-dance", "club-bangers", "new-year"], o: ["party", "office-party"], m: ["HAPPY"] },
  "saturday-saturday": { g: ["bollywood-dance", "club-bangers", "sangeet"], o: ["party", "wedding"] },
  "tareefan": { g: ["desi-rap", "sangeet"], o: ["wedding", "party"] },
  "blue-eyes": { g: ["desi-rap", "club-bangers"], o: ["gym", "party"] },
  "brown-rang": { g: ["punjabi-hip-hop"], o: ["party", "gym"] },
  "lungi-dance": { g: ["bollywood-dance", "club-bangers"], o: ["party", "wedding", "kids-party"], m: ["HAPPY"] },
  "angreji-beat": { g: ["punjabi-pop", "bhangra", "club-bangers"], o: ["party", "wedding"] },
  "chaar-botal-vodka": { g: ["desi-rap", "club-bangers"], o: ["party", "gym"] },
  "love-dose": { g: ["punjabi-pop", "bollywood-romantic"], o: ["date-night", "party"] },
  "lover": { g: ["punjabi-romantic", "punjabi-pop"], o: ["road-trip", "date-night"], m: ["FEEL_GOOD"] },
  "goat": { g: ["punjabi-hip-hop"], o: ["gym", "party"], m: ["MOTIVATIONAL"] },
  "do-you-know": { g: ["punjabi-romantic"], o: ["road-trip", "date-night"] },
  "patiala-peg": { g: ["bhangra", "punjabi-pop", "baraat"], o: ["wedding", "party"], m: ["HAPPY"] },
  "naina-crew": { g: ["bollywood-dance", "punjabi-pop"], o: ["party"] },
  "proper-patola": { g: ["punjabi-pop", "bhangra", "sangeet"], o: ["wedding", "party"] },
  "lahore": { g: ["punjabi-pop"], o: ["party", "gym", "road-trip"] },
  "high-rated-gabru": { g: ["punjabi-pop", "bhangra"], o: ["gym", "party"] },
  "suit-suit": { g: ["punjabi-pop", "sangeet", "mehendi"], o: ["wedding", "party"], m: ["HAPPY"] },
  "made-in-india": { g: ["punjabi-romantic", "punjabi-pop"], o: ["road-trip", "date-night"] },
  "ishare-tere": { g: ["punjabi-romantic"], o: ["road-trip", "wedding"] },
  "brown-munde": { g: ["punjabi-hip-hop"], o: ["gym", "party"] },
  "excuses": { g: ["punjabi-romantic", "punjabi-hip-hop"], o: ["road-trip", "date-night"], m: ["HEARTBREAK"] },
  "insane": { g: ["punjabi-pop", "punjabi-hip-hop"], o: ["gym", "party"] },
  "summer-high": { g: ["punjabi-pop"], o: ["road-trip", "house-party"], m: ["FEEL_GOOD"] },
  "softly": { g: ["punjabi-hip-hop", "punjabi-pop"], o: ["gym", "party"] },
  "tauba-tauba": { g: ["punjabi-pop", "bollywood-dance"], o: ["party", "gym", "wedding"] },
  "admirin-you": { g: ["punjabi-romantic"], o: ["date-night", "road-trip"] },
  "tum-hi-ho": { g: ["bollywood-sad", "bollywood-romantic"], o: ["date-night"], m: ["HEARTBREAK"] },
  "channa-mereya": { g: ["bollywood-sad"], o: ["sleep"], m: ["HEARTBREAK"] },
  "kesariya": { g: ["bollywood-romantic"], o: ["road-trip", "wedding", "date-night"], m: ["FEEL_GOOD"] },
  "ilahi": { g: ["bollywood"], o: ["road-trip"], m: ["HAPPY", "FEEL_GOOD"] },
  "gerua": { g: ["bollywood-romantic"], o: ["date-night", "road-trip"] },
  "apna-bana-le": { g: ["bollywood-romantic"], o: ["date-night", "wedding"] },
  "chikni-chameli": { g: ["item-song", "bollywood-dance"], o: ["party"] },
  "ghoomar": { g: ["rajasthani", "sangeet"], o: ["wedding"] },
  "nagada-sang-dhol": { g: ["bollywood-dance", "navratri-garba", "sangeet"], o: ["wedding", "party"], m: ["HAPPY"] },
  "manwa-laage": { g: ["bollywood-romantic"], o: ["date-night", "wedding"] },
  "deewani-mastani": { g: ["bollywood-romantic"], o: ["date-night"] },
  "sheila-ki-jawani": { g: ["item-song", "bollywood-dance"], o: ["party"] },
  "kamli": { g: ["item-song", "bollywood-dance"], o: ["party", "gym"] },
  "desi-girl": { g: ["bollywood-dance", "bollywood-2000s", "sangeet"], o: ["party", "wedding"], m: ["NOSTALGIC"] },
  "dhoom-machale": { g: ["bollywood-2000s", "bollywood-dance"], o: ["gym", "party", "road-trip"], m: ["NOSTALGIC"] },
};
