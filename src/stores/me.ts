"use client";

import { create } from "zustand";

import {
  setMyCity,
  toggleFollow,
  toggleLike,
  toggleSavedSet,
  type ActionResult,
} from "@/app/actions/library";

export type MeUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: "USER" | "ADMIN";
  city: string | null;
  emailAlerts: boolean;
};

type Flags = Record<string, true>;

type MeState = {
  status: "idle" | "loading" | "ready";
  user: MeUser | null;
  likes: Flags;
  saved: Flags;
  artists: Flags;
  cities: Flags;
  load: (force?: boolean) => Promise<void>;
  toggleLike: (songId: string) => Promise<void>;
  toggleSaved: (listId: string) => Promise<void>;
  toggleFollowArtist: (artistId: string) => Promise<void>;
  toggleFollowCity: (city: string) => Promise<void>;
  syncCity: (city: string | null) => void;
};

const toFlags = (ids: string[] = []): Flags =>
  Object.fromEntries(ids.map((i) => [i, true as const]));

function goToSignIn() {
  const back = window.location.pathname + window.location.search;
  window.location.href = `/signin?callbackUrl=${encodeURIComponent(back)}`;
}

/** Optimistic toggle of one flag in one bucket, reverted if the server says no. */
async function optimistic(
  bucket: "likes" | "saved" | "artists" | "cities",
  key: string,
  call: () => Promise<ActionResult<unknown>>,
) {
  const s = useMe.getState();
  if (s.status === "ready" && !s.user) return goToSignIn();
  const flip = () =>
    useMe.setState((st) => {
      const next = { ...st[bucket] };
      if (next[key]) delete next[key];
      else next[key] = true;
      return { [bucket]: next } as Partial<MeState>;
    });
  flip();
  try {
    const r = await call();
    if (!r.ok) {
      flip();
      if (r.error === "unauthenticated") goToSignIn();
    }
  } catch {
    flip();
  }
}

export const useMe = create<MeState>()((set, get) => ({
  status: "idle",
  user: null,
  likes: {},
  saved: {},
  artists: {},
  cities: {},
  load: async (force = false) => {
    if (!force && get().status !== "idle") return;
    set({ status: "loading" });
    try {
      const r = await fetch("/api/me", { cache: "no-store" });
      const d = (await r.json()) as {
        user: MeUser | null;
        likedSongIds?: string[];
        savedListIds?: string[];
        followedArtistIds?: string[];
        followedCities?: string[];
      };
      set({
        status: "ready",
        user: d.user,
        likes: toFlags(d.likedSongIds),
        saved: toFlags(d.savedListIds),
        artists: toFlags(d.followedArtistIds),
        cities: toFlags(d.followedCities),
      });
    } catch {
      set({ status: "ready", user: null });
    }
  },
  toggleLike: (songId) => optimistic("likes", songId, () => toggleLike({ songId })),
  toggleSaved: (listId) => optimistic("saved", listId, () => toggleSavedSet({ listId })),
  toggleFollowArtist: (artistId) =>
    optimistic("artists", artistId, () => toggleFollow({ artistId })),
  toggleFollowCity: (city) => optimistic("cities", city, () => toggleFollow({ city })),
  syncCity: (city) => {
    if (get().user) void setMyCity({ city }).catch(() => undefined);
  },
}));
