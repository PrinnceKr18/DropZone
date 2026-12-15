/**
 * Venues + DEMO concerts.
 *
 * Stadium/arena venues are real public places (address + approximate coordinates).
 * Club and college-fest venues are FICTIONAL. Every concert here is sample data:
 * it is seeded with isDemo = true (shown with a DEMO badge) and an example.com ticket URL.
 * Dates are relative to the moment you run the seed, so the data never goes stale.
 */

export type VenueTypeKey = "STADIUM" | "ARENA" | "CLUB" | "COLLEGE_FEST" | "OPEN_AIR";
export type ConcertStatusKey = "UPCOMING" | "FEW_LEFT" | "SOLD_OUT" | "CANCELLED";

export type SeedVenue = {
  key: string;
  name: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  capacity?: number;
  type: VenueTypeKey;
};

export type SeedConcert = {
  slug: string;
  title: string;
  artists: string[]; // artist slugs, first = headliner
  venue: string; // venue key
  /** days from seed time (negative = already happened, to test auto-hide) */
  inDays: number;
  /** local start hour in IST (24h) */
  startHourIST: number;
  durationHours: number;
  priceMin: number;
  priceMax: number;
  status: ConcertStatusKey;
  genres: string[]; // genre slugs
};

export const venues: SeedVenue[] = [
  // Mumbai
  {
    key: "nsci-dome",
    name: "NSCI Dome",
    city: "Mumbai",
    address: "Lala Lajpatrai Marg, Worli, Mumbai, Maharashtra 400018",
    lat: 19.0146,
    lng: 72.8186,
    capacity: 8000,
    type: "ARENA",
  },
  {
    key: "neon-room",
    name: "Neon Room (demo club)",
    city: "Mumbai",
    address: "Lower Parel, Mumbai, Maharashtra",
    lat: 18.9966,
    lng: 72.8258,
    capacity: 600,
    type: "CLUB",
  },
  // Delhi
  {
    key: "jln-stadium",
    name: "Jawaharlal Nehru Stadium",
    city: "Delhi",
    address: "Pragati Vihar, Lodhi Road, New Delhi, Delhi 110003",
    lat: 28.5828,
    lng: 77.2344,
    capacity: 60000,
    type: "STADIUM",
  },
  {
    key: "club-saffron",
    name: "Club Saffron (demo club)",
    city: "Delhi",
    address: "Hauz Khas Village, New Delhi, Delhi",
    lat: 28.5535,
    lng: 77.194,
    capacity: 450,
    type: "CLUB",
  },
  // Bengaluru
  {
    key: "palace-grounds",
    name: "Palace Grounds",
    city: "Bengaluru",
    address: "Jayamahal Main Rd, Vasanth Nagar, Bengaluru, Karnataka 560052",
    lat: 12.9988,
    lng: 77.5921,
    capacity: 30000,
    type: "OPEN_AIR",
  },
  {
    key: "bassline-social",
    name: "Bassline Social (demo club)",
    city: "Bengaluru",
    address: "Indiranagar, Bengaluru, Karnataka",
    lat: 12.9719,
    lng: 77.6412,
    capacity: 500,
    type: "CLUB",
  },
  // Jaipur
  {
    key: "sms-stadium",
    name: "Sawai Mansingh Stadium",
    city: "Jaipur",
    address: "Janpath, Rambagh, Jaipur, Rajasthan 302004",
    lat: 26.8941,
    lng: 75.8037,
    capacity: 30000,
    type: "STADIUM",
  },
  {
    key: "pink-city-fest",
    name: "Pink City College Fest Grounds (demo)",
    city: "Jaipur",
    address: "Malviya Nagar, Jaipur, Rajasthan",
    lat: 26.853,
    lng: 75.816,
    capacity: 5000,
    type: "COLLEGE_FEST",
  },
  // Chandigarh
  {
    key: "exhibition-ground-34",
    name: "Exhibition Ground, Sector 34",
    city: "Chandigarh",
    address: "Sector 34, Chandigarh 160022",
    lat: 30.7243,
    lng: 76.766,
    capacity: 25000,
    type: "OPEN_AIR",
  },
  {
    key: "tricity-fest",
    name: "Tricity Campus Fest Arena (demo)",
    city: "Chandigarh",
    address: "Sector 14, Chandigarh",
    lat: 30.76,
    lng: 76.768,
    capacity: 4000,
    type: "COLLEGE_FEST",
  },
];

// prettier-ignore
export const concerts: SeedConcert[] = [
  { slug: "diljit-dosanjh-live-delhi", title: "Diljit Dosanjh Live", artists: ["diljit-dosanjh"], venue: "jln-stadium", inDays: 12, startHourIST: 19, durationHours: 4, priceMin: 1999, priceMax: 24999, status: "FEW_LEFT", genres: ["punjabi-pop", "bhangra"] },
  { slug: "ap-dhillon-tour-mumbai", title: "AP Dhillon — Live in Mumbai", artists: ["ap-dhillon"], venue: "nsci-dome", inDays: 20, startHourIST: 20, durationHours: 3, priceMin: 2499, priceMax: 15000, status: "UPCOMING", genres: ["punjabi-hip-hop", "punjabi-pop"] },
  { slug: "arijit-singh-unplugged-bengaluru", title: "Arijit Singh — An Evening Unplugged", artists: ["arijit-singh"], venue: "palace-grounds", inDays: 30, startHourIST: 18, durationHours: 4, priceMin: 1499, priceMax: 19999, status: "UPCOMING", genres: ["bollywood-romantic", "unplugged"] },
  { slug: "badshah-club-night-mumbai", title: "Badshah DJ Night", artists: ["badshah"], venue: "neon-room", inDays: 4, startHourIST: 22, durationHours: 5, priceMin: 1500, priceMax: 6000, status: "SOLD_OUT", genres: ["club-bangers", "desi-rap"] },
  { slug: "karan-aujla-live-chandigarh", title: "Karan Aujla Live", artists: ["karan-aujla"], venue: "exhibition-ground-34", inDays: 25, startHourIST: 19, durationHours: 4, priceMin: 999, priceMax: 12000, status: "UPCOMING", genres: ["punjabi-hip-hop"] },
  { slug: "guru-randhawa-college-fest-jaipur", title: "Guru Randhawa at Pink City Fest", artists: ["guru-randhawa"], venue: "pink-city-fest", inDays: 9, startHourIST: 19, durationHours: 3, priceMin: 499, priceMax: 1499, status: "UPCOMING", genres: ["punjabi-pop"] },
  { slug: "neha-kakkar-live-jaipur", title: "Neha Kakkar Live", artists: ["neha-kakkar"], venue: "sms-stadium", inDays: 40, startHourIST: 19, durationHours: 3, priceMin: 999, priceMax: 9999, status: "UPCOMING", genres: ["bollywood-dance"] },
  { slug: "honey-singh-bengaluru-club", title: "Yo Yo Honey Singh — Club Takeover", artists: ["yo-yo-honey-singh"], venue: "bassline-social", inDays: 6, startHourIST: 22, durationHours: 4, priceMin: 1999, priceMax: 7500, status: "FEW_LEFT", genres: ["club-bangers", "desi-rap"] },
  { slug: "shreya-ghoshal-in-concert-mumbai", title: "Shreya Ghoshal in Concert", artists: ["shreya-ghoshal"], venue: "nsci-dome", inDays: 55, startHourIST: 19, durationHours: 3, priceMin: 1499, priceMax: 14999, status: "UPCOMING", genres: ["bollywood-romantic", "hindustani"] },
  { slug: "sunidhi-chauhan-live-delhi", title: "Sunidhi Chauhan Live", artists: ["sunidhi-chauhan"], venue: "jln-stadium", inDays: 48, startHourIST: 19, durationHours: 3, priceMin: 999, priceMax: 9999, status: "CANCELLED", genres: ["bollywood-dance"] },
  { slug: "punjabi-night-chandigarh-fest", title: "Tricity Campus Fest — Punjabi Night", artists: ["guru-randhawa", "karan-aujla"], venue: "tricity-fest", inDays: 15, startHourIST: 18, durationHours: 5, priceMin: 299, priceMax: 999, status: "UPCOMING", genres: ["punjabi-pop", "bhangra"] },
  { slug: "bollywood-retro-night-delhi", title: "Bollywood Dance Night", artists: ["badshah", "neha-kakkar"], venue: "club-saffron", inDays: 2, startHourIST: 21, durationHours: 5, priceMin: 800, priceMax: 3000, status: "UPCOMING", genres: ["bollywood-dance", "dj-remix"] },
  { slug: "diljit-ap-bengaluru-festival", title: "Punjabi Wave Festival", artists: ["diljit-dosanjh", "ap-dhillon"], venue: "palace-grounds", inDays: 70, startHourIST: 16, durationHours: 7, priceMin: 2999, priceMax: 29999, status: "UPCOMING", genres: ["punjabi-pop", "punjabi-hip-hop"] },
  { slug: "countdown-party-jaipur", title: "Countdown Party Jaipur", artists: ["yo-yo-honey-singh"], venue: "sms-stadium", inDays: 16, startHourIST: 20, durationHours: 6, priceMin: 1999, priceMax: 14999, status: "UPCOMING", genres: ["new-year", "club-bangers"] },
  // already happened — should be hidden by the "past events auto-hide" logic
  { slug: "arijit-singh-past-show-chandigarh", title: "Arijit Singh Live (past)", artists: ["arijit-singh"], venue: "exhibition-ground-34", inDays: -10, startHourIST: 19, durationHours: 4, priceMin: 1499, priceMax: 9999, status: "UPCOMING", genres: ["bollywood-romantic"] },
];
