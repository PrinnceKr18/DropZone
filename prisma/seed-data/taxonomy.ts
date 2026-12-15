/**
 * Genre / occasion taxonomy + auto-generated ("smart") lists.
 * After seeding, genres live in the DB and are edited in the admin tag editor (Phase 7).
 * Slugs are globally unique, so ambiguous sub-genres carry their parent as a prefix.
 */

export type SeedGenre = { slug: string; name: string; nameHi: string };
export type SeedParentGenre = SeedGenre & { color: string; children: SeedGenre[] };

const g = (slug: string, name: string, nameHi: string): SeedGenre => ({ slug, name, nameHi });

export const genres: SeedParentGenre[] = [
  {
    ...g("bollywood", "Bollywood", "बॉलीवुड"),
    color: "#FF2E88",
    children: [
      g("bollywood-dance", "Dance", "डांस"),
      g("bollywood-romantic", "Romantic", "रोमांटिक"),
      g("item-song", "Item Song", "आइटम सॉन्ग"),
      g("retro", "Retro (60s–80s)", "रेट्रो (60–80 का दशक)"),
      g("bollywood-90s", "90s", "90 का दशक"),
      g("bollywood-2000s", "2000s", "2000 का दशक"),
      g("bollywood-sad", "Sad", "दर्द भरे गीत"),
      g("sufi-bollywood", "Sufi-Bollywood", "सूफ़ी-बॉलीवुड"),
      g("remix-mashup", "Remix/Mashup", "रीमिक्स/मैशअप"),
      g("unplugged", "Unplugged", "अनप्लग्ड"),
    ],
  },
  {
    ...g("punjabi", "Punjabi", "पंजाबी"),
    color: "#F59E0B",
    children: [
      g("bhangra", "Bhangra", "भांगड़ा"),
      g("punjabi-pop", "Punjabi Pop", "पंजाबी पॉप"),
      g("punjabi-hip-hop", "Punjabi Hip-Hop", "पंजाबी हिप-हॉप"),
      g("punjabi-folk", "Punjabi Folk", "पंजाबी लोक"),
      g("punjabi-romantic", "Punjabi Romantic", "पंजाबी रोमांटिक"),
      g("desi-drill", "Desi Drill", "देसी ड्रिल"),
    ],
  },
  {
    ...g("indian-hip-hop", "Indian Hip-Hop", "इंडियन हिप-हॉप"),
    color: "#A3E635",
    children: [
      g("desi-rap", "Desi Rap", "देसी रैप"),
      g("gully-rap", "Gully Rap", "गली रैप"),
      g("haryanvi-rap", "Haryanvi Rap", "हरियाणवी रैप"),
      g("trap", "Trap", "ट्रैप"),
      g("underground", "Underground", "अंडरग्राउंड"),
    ],
  },
  {
    ...g("indie-pop", "Indie & Pop", "इंडी और पॉप"),
    color: "#34D399",
    children: [
      g("hindi-indie", "Hindi Indie", "हिंदी इंडी"),
      g("indie-pop-sub", "Indie Pop", "इंडी पॉप"),
      g("lo-fi", "Lo-fi", "लो-फ़ाई"),
      g("acoustic", "Acoustic", "अकूस्टिक"),
      g("singer-songwriter", "Singer-Songwriter", "गायक-गीतकार"),
    ],
  },
  {
    ...g("electronic", "Electronic", "इलेक्ट्रॉनिक"),
    color: "#22D3EE",
    children: [
      g("edm", "EDM", "ईडीएम"),
      g("bollywood-edm", "Bollywood EDM", "बॉलीवुड ईडीएम"),
      g("house", "House", "हाउस"),
      g("deep-house", "Deep House", "डीप हाउस"),
      g("techno", "Techno", "टेक्नो"),
      g("psytrance", "Psytrance", "साइट्रांस"),
      g("afro-house", "Afro House", "एफ़्रो हाउस"),
      g("desi-bass", "Desi Bass", "देसी बास"),
      g("dubstep", "Dubstep", "डबस्टेप"),
    ],
  },
  {
    ...g("classical", "Classical", "शास्त्रीय"),
    color: "#C084FC",
    children: [
      g("hindustani", "Hindustani", "हिंदुस्तानी"),
      g("carnatic", "Carnatic", "कर्नाटक"),
      g("fusion", "Fusion", "फ़्यूज़न"),
      g("instrumental", "Instrumental", "वाद्य संगीत"),
    ],
  },
  {
    ...g("devotional", "Devotional", "भक्ति"),
    color: "#FB923C",
    children: [
      g("bhajan", "Bhajan", "भजन"),
      g("kirtan", "Kirtan", "कीर्तन"),
      g("qawwali", "Qawwali", "क़व्वाली"),
      g("sufi", "Sufi", "सूफ़ी"),
      g("gurbani", "Gurbani", "गुरबाणी"),
      g("aarti", "Aarti", "आरती"),
    ],
  },
  {
    ...g("folk-regional", "Folk & Regional", "लोक और क्षेत्रीय"),
    color: "#FACC15",
    children: [
      g("rajasthani", "Rajasthani", "राजस्थानी"),
      g("haryanvi", "Haryanvi", "हरियाणवी"),
      g("bhojpuri", "Bhojpuri", "भोजपुरी"),
      g("marathi", "Marathi", "मराठी"),
      g("gujarati-garba-dandiya", "Gujarati (Garba, Dandiya)", "गुजराती (गरबा, डांडिया)"),
      g("bengali", "Bengali", "बंगाली"),
      g("assamese-bihu", "Assamese/Bihu", "असमिया/बिहू"),
      g("odia", "Odia", "ओड़िया"),
      g("kashmiri", "Kashmiri", "कश्मीरी"),
      g("pahadi", "Pahadi", "पहाड़ी"),
    ],
  },
  {
    ...g("south-indian", "South Indian", "दक्षिण भारतीय"),
    color: "#F43F5E",
    children: [
      g("tamil-kuthu", "Tamil (Kuthu)", "तमिल (कुथु)"),
      g("telugu-mass", "Telugu (Mass)", "तेलुगु (मास)"),
      g("malayalam", "Malayalam", "मलयालम"),
      g("kannada", "Kannada", "कन्नड़"),
    ],
  },
  {
    ...g("ghazal-shayari", "Ghazal & Shayari", "ग़ज़ल और शायरी"),
    color: "#93C5FD",
    children: [
      g("ghazal", "Ghazal", "ग़ज़ल"),
      g("nazm", "Nazm", "नज़्म"),
      g("old-ghazals", "Old Ghazals", "पुरानी ग़ज़लें"),
    ],
  },
  {
    ...g("rock-metal", "Rock & Metal", "रॉक और मेटल"),
    color: "#94A3B8",
    children: [
      g("hindi-rock", "Hindi Rock", "हिंदी रॉक"),
      g("indian-metal", "Indian Metal", "इंडियन मेटल"),
      g("alternative", "Alternative", "ऑल्टरनेटिव"),
    ],
  },
  {
    ...g("international", "International", "इंटरनेशनल"),
    color: "#818CF8",
    children: [
      g("intl-pop", "Pop", "पॉप"),
      g("hip-hop-rnb", "Hip-Hop/R&B", "हिप-हॉप/आर एंड बी"),
      g("k-pop", "K-Pop", "के-पॉप"),
      g("latin-reggaeton", "Latin/Reggaeton", "लैटिन/रेगेटन"),
      g("afrobeats", "Afrobeats", "एफ़्रोबीट्स"),
      g("arabic", "Arabic", "अरबी"),
    ],
  },
  {
    ...g("wedding", "Wedding", "शादी"),
    color: "#EC4899",
    children: [
      g("sangeet", "Sangeet", "संगीत"),
      g("mehendi", "Mehendi", "मेहंदी"),
      g("haldi", "Haldi", "हल्दी"),
      g("baraat", "Baraat", "बारात"),
      g("vidaai", "Vidaai", "विदाई"),
      g("reception", "Reception", "रिसेप्शन"),
    ],
  },
  {
    ...g("festival", "Festival", "त्योहार"),
    color: "#EAB308",
    children: [
      g("holi", "Holi", "होली"),
      g("diwali", "Diwali", "दिवाली"),
      g("navratri-garba", "Navratri/Garba", "नवरात्रि/गरबा"),
      g("lohri", "Lohri", "लोहड़ी"),
      g("ganpati", "Ganpati", "गणपति"),
      g("new-year", "New Year", "नया साल"),
    ],
  },
  {
    ...g("dj-party", "DJ & Party", "डीजे और पार्टी"),
    color: "#06B6D4",
    children: [
      g("dj-remix", "DJ Remix", "डीजे रीमिक्स"),
      g("bollywood-mashup", "Bollywood Mashup", "बॉलीवुड मैशअप"),
      g("club-bangers", "Club Bangers", "क्लब बैंगर्स"),
      g("after-party", "After-Party", "आफ़्टर-पार्टी"),
    ],
  },
];

export const occasions: SeedGenre[] = [
  g("party", "Party", "पार्टी"),
  g("wedding", "Wedding", "शादी"),
  g("gym", "Gym", "जिम"),
  g("road-trip", "Road Trip", "रोड ट्रिप"),
  g("study-focus", "Study/Focus", "पढ़ाई/फ़ोकस"),
  g("sleep", "Sleep", "नींद"),
  g("date-night", "Date Night", "डेट नाइट"),
  g("house-party", "House Party", "हाउस पार्टी"),
  g("college-fest", "College Fest", "कॉलेज फ़ेस्ट"),
  g("office-party", "Office Party", "ऑफ़िस पार्टी"),
  g("kids-party", "Kids Party", "बच्चों की पार्टी"),
];

/** Era keys are derived from Song.year at query time — not stored. */
export const ERAS = ["1950s-60s", "70s", "80s", "90s", "2000s", "2010s", "2020s", "new"] as const;

export type SmartListFilter = {
  genres?: string[]; // genre slugs; a parent slug matches all its sub-genres
  moods?: string[];
  occasions?: string[];
  eras?: (typeof ERAS)[number][];
  languages?: string[];
  bpmMin?: number;
  bpmMax?: number;
};

export type SeedSmartList = {
  slug: string;
  title: string;
  seoTitle: string;
  intro: string;
  filter: SmartListFilter;
};

// NOTE: "wedding-sangeet" is already a curated List, so the smart lists use other slugs.
export const smartLists: SeedSmartList[] = [
  {
    slug: "punjabi-gym",
    title: "Punjabi Gym",
    seoTitle: "Punjabi Gym Songs — High-BPM Workout Set",
    intro: "Heavy Punjabi beats above 95 BPM to power your workout.",
    filter: { genres: ["punjabi"], occasions: ["gym"], bpmMin: 95 },
  },
  {
    slug: "90s-romantic",
    title: "90s Romantic",
    seoTitle: "90s Romantic Bollywood Songs — Nostalgia Set",
    intro: "Romantic Bollywood classics from the 1990s.",
    filter: { eras: ["90s"], moods: ["ROMANTIC"] },
  },
  {
    slug: "holi-party",
    title: "Holi Party",
    seoTitle: "Holi Party Songs — Bollywood & Punjabi Colour Set",
    intro: "Colour-throwing, water-balloon-dodging bangers for Holi.",
    filter: { genres: ["holi"], occasions: ["party"] },
  },
  {
    slug: "tamil-kuthu-dance",
    title: "Tamil Kuthu Dance",
    seoTitle: "Tamil Kuthu Dance Songs — Party Set",
    intro: "High-energy Kuthu tracks that make everyone dance.",
    filter: { genres: ["tamil-kuthu"], moods: ["HYPE"] },
  },
  {
    slug: "punjabi-romantic-drive",
    title: "Punjabi Romantic Drive",
    seoTitle: "Punjabi Romantic Songs for a Drive",
    intro: "Smooth Punjabi love songs for late-night drives.",
    filter: { genres: ["punjabi-romantic"], occasions: ["road-trip"] },
  },
];
