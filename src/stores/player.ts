"use client";

import { create } from "zustand";

import type { SongRowData } from "@/lib/music/types";

/**
 * Queue state. Phase 2 only fills the queue; Phase 3 adds the two-deck YouTube
 * player, crossfade, hook-only mode, shuffle and persistence on top of this store.
 */
type PlayerState = {
  queue: SongRowData[];
  index: number; // -1 = nothing loaded
  isPlaying: boolean;
  /** replace the queue and start at `startIndex` */
  playSet: (songs: SongRowData[], startIndex?: number) => void;
  /** play one song now (inserted after the current one) */
  playNow: (song: SongRowData) => void;
  enqueue: (song: SongRowData) => void;
};

const playable = (songs: SongRowData[]) => songs.filter((s) => s.youtubeId);

export const usePlayer = create<PlayerState>()((set, get) => ({
  queue: [],
  index: -1,
  isPlaying: false,
  playSet: (songs, startIndex = 0) => {
    const start = songs[startIndex];
    const queue = playable(songs);
    const index = start
      ? Math.max(
          0,
          queue.findIndex((s) => s.id === start.id),
        )
      : 0;
    set({ queue, index: queue.length ? index : -1, isPlaying: queue.length > 0 });
  },
  playNow: (song) => {
    if (!song.youtubeId) return;
    const { queue, index } = get();
    const rest = queue.filter((s) => s.id !== song.id);
    const at = Math.min(index + 1, rest.length);
    set({ queue: [...rest.slice(0, at), song, ...rest.slice(at)], index: at, isPlaying: true });
  },
  enqueue: (song) => {
    if (!song.youtubeId) return;
    const { queue, index } = get();
    if (queue.some((s) => s.id === song.id)) return;
    set({ queue: [...queue, song], index: index === -1 ? 0 : index });
  },
}));

export const useCurrentSongId = () => usePlayer((s) => s.queue[s.index]?.id ?? null);
