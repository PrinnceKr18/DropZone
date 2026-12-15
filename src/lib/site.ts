export const siteConfig = {
  name: "DROPZONE",
  tagline: "Non-stop Bollywood & Punjabi party sets. Live gigs in your city.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  nav: [
    { href: "/songs", label: "Sets" },
    { href: "/genres", label: "Genres" },
    { href: "/concerts", label: "Concerts" },
    { href: "/room", label: "Party Room" },
  ],
  cities: [
    "Jaipur",
    "Delhi",
    "Mumbai",
    "Bengaluru",
    "Pune",
    "Hyderabad",
    "Chandigarh",
    "Kolkata",
    "Ahmedabad",
    "Goa",
  ],
} as const;
