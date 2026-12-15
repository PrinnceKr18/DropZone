// Cities we publish concert pages for (client-safe). Coordinates = city centre.

export type City = { slug: string; name: string; lat: number; lng: number };

export const CITIES: readonly City[] = [
  { slug: "jaipur", name: "Jaipur", lat: 26.9124, lng: 75.7873 },
  { slug: "delhi", name: "Delhi", lat: 28.6139, lng: 77.209 },
  { slug: "mumbai", name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { slug: "bengaluru", name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { slug: "pune", name: "Pune", lat: 18.5204, lng: 73.8567 },
  { slug: "hyderabad", name: "Hyderabad", lat: 17.385, lng: 78.4867 },
  { slug: "chandigarh", name: "Chandigarh", lat: 30.7333, lng: 76.7794 },
  { slug: "kolkata", name: "Kolkata", lat: 22.5726, lng: 88.3639 },
  { slug: "ahmedabad", name: "Ahmedabad", lat: 23.0225, lng: 72.5714 },
  { slug: "goa", name: "Goa", lat: 15.4909, lng: 73.8278 },
];

export function citySlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function cityBySlug(slug: string | null | undefined): City | undefined {
  return CITIES.find((c) => c.slug === slug);
}

/** Great-circle distance in km. */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Nearest supported city within `maxKm` (default 150 km), else undefined. */
export function nearestCity(lat: number, lng: number, maxKm = 150): City | undefined {
  let best: City | undefined;
  let bestKm = Infinity;
  for (const c of CITIES) {
    const km = distanceKm(lat, lng, c.lat, c.lng);
    if (km < bestKm) [best, bestKm] = [c, km];
  }
  return bestKm <= maxKm ? best : undefined;
}
