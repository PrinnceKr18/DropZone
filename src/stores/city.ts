"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { cityBySlug, nearestCity } from "@/lib/concerts/cities";
import { useMe } from "./me";

export type DetectResult = "ok" | "denied" | "unsupported" | "far" | "error";

type CityState = {
  city: string | null; // city slug
  hydrated: boolean;
  setCity: (slug: string | null) => void;
  /** Ask the browser for location (permission prompt) and pick the nearest supported city. */
  detect: () => Promise<DetectResult>;
};

function writeCookie(slug: string | null) {
  // readable by the server later (e.g. default city for signed-in users / emails)
  document.cookie = slug
    ? `dz_city=${slug}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`
    : "dz_city=; Path=/; Max-Age=0; SameSite=Lax";
}

export const useCity = create<CityState>()(
  persist(
    (set) => ({
      city: null,
      hydrated: false,
      setCity: (slug) => {
        const valid = slug && cityBySlug(slug) ? slug : null;
        writeCookie(valid);
        set({ city: valid });
        useMe.getState().syncCity(valid); // keep User.city in sync when signed in
      },
      detect: () =>
        new Promise<DetectResult>((resolve) => {
          if (!("geolocation" in navigator)) return resolve("unsupported");
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const c = nearestCity(pos.coords.latitude, pos.coords.longitude);
              if (!c) return resolve("far");
              writeCookie(c.slug);
              set({ city: c.slug });
              useMe.getState().syncCity(c.slug);
              resolve("ok");
            },
            (err) => resolve(err.code === err.PERMISSION_DENIED ? "denied" : "error"),
            // city-level accuracy is plenty; don't wake the GPS
            { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60 * 60 * 1000 },
          );
        }),
    }),
    {
      name: "dropzone-city",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ city: s.city }),
      skipHydration: true,
      onRehydrateStorage: () => () => useCity.setState({ hydrated: true }),
    },
  ),
);

/** Rehydrate the remembered city on the client (no-op after the first call). */
export function hydrateCity() {
  if (!useCity.getState().hydrated) void useCity.persist.rehydrate();
}
