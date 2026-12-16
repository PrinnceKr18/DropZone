"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { SongRowData } from "@/lib/music/types";
import { applyOrder, shuffle as shuffleArr, type OrderMode } from "@/lib/player/ordering";
import { DEFAULT_FADE_SEC, MAX_FADE_SEC, MIN_FADE_SEC } from "@/lib/player/transition";

/** Imperative surface of the YouTube engine (registered by <PlayerEngine /> on mount). */
export type EngineApi = {
  /** load + play `song`; "user" = button press (short fade), "resume" = restore without autoplay */
  load: (song: SongRowData, reason: "user" | "resume") => void;
  play: () => void;
  pause: () => void;
  seek: (sec: number) => void;
  applyVolume: () => void;
};

let engine: EngineApi | null = null;
export function registerEngine(api: EngineApi | null) {
  engine = api;
}

export type StageSpot = "dock" | "party";
export type PlaybackStatus = "idle" | "loading" | "playing" | "paused" | "fading" | "error";

type SetSource = { slug: string; title: string } | null;

type PlayerState = {
  // queue
  queue: SongRowData[];
  /** the set as it was handed in (used to rebuild order when shuffle/order mode change) */
  listed: SongRowData[];
  index: number; // -1 = nothing loaded
  source: SetSource;

  // playback (written by the engine)
  status: PlaybackStatus;
  position: number;
  duration: number;
  errors: Record<string, string>;

  // settings (persisted)
  volume: number; // 0–100
  muted: boolean;
  fadeSec: number;
  hookOnly: boolean;
  shuffle: boolean;
  orderMode: OrderMode;
  stageSide: "left" | "right";

  // ui
  queueOpen: boolean;
  stageSpot: StageSpot;

  // actions
  playSet: (songs: SongRowData[], opts?: { startId?: string; source?: SetSource }) => void;
  playNow: (song: SongRowData) => void;
  enqueue: (song: SongRowData) => void;
  /** put `song` right after the current one (moves it if it's already queued) */
  playNext: (song: SongRowData) => void;
  removeAt: (i: number) => void;
  move: (from: number, to: number) => void;
  jumpTo: (i: number) => void;
  next: () => void;
  prev: () => void;
  togglePlay: () => void;
  seek: (sec: number) => void;
  seekBy: (delta: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  setFadeSec: (s: number) => void;
  toggleHookOnly: () => void;
  toggleShuffle: () => void;
  setOrderMode: (m: OrderMode) => void;
  setQueueOpen: (open: boolean) => void;
  setStageSpot: (s: StageSpot) => void;
  flipStageSide: () => void;
  clear: () => void;

  // engine callbacks
  _engineSet: (p: Partial<Pick<PlayerState, "status" | "position" | "duration">>) => void;
  _advanced: () => void;
  _markError: (songId: string, message: string) => void;
};

const playable = (songs: SongRowData[]) => songs.filter((s) => s.youtubeId);

/** Rebuild what's after the current song from `listed`, honouring order mode + shuffle. */
function rebuildUpcoming(s: PlayerState, orderMode = s.orderMode, shuffle = s.shuffle) {
  const done = new Set(s.queue.slice(0, s.index + 1).map((x) => x.id));
  const rest = s.listed.filter((x) => !done.has(x.id));
  // keep songs that were enqueued manually (not part of the original set)
  const listedIds = new Set(s.listed.map((x) => x.id));
  const extras = s.queue.slice(s.index + 1).filter((x) => !listedIds.has(x.id));
  const upcoming = shuffle ? shuffleArr(rest) : applyOrder(orderMode, rest);
  return [...s.queue.slice(0, s.index + 1), ...upcoming, ...extras];
}

export const usePlayer = create<PlayerState>()(
  persist(
    (set, get) => ({
      queue: [],
      listed: [],
      index: -1,
      source: null,
      status: "idle",
      position: 0,
      duration: 0,
      errors: {},
      volume: 80,
      muted: false,
      fadeSec: DEFAULT_FADE_SEC,
      hookOnly: false,
      shuffle: false,
      orderMode: "listed",
      stageSide: "right",
      queueOpen: false,
      stageSpot: "dock",

      playSet: (songs, opts = {}) => {
        const listed = playable(songs);
        if (!listed.length) return;
        const { orderMode, shuffle } = get();
        const first = listed.find((s) => s.id === opts.startId);
        let queue: SongRowData[];
        if (shuffle) {
          const rest = shuffleArr(listed.filter((s) => s.id !== first?.id));
          queue = first ? [first, ...rest] : rest;
        } else if (first && orderMode === "listed") {
          // clicking row N of a listed set plays from N onwards, then wraps the earlier songs
          const i = listed.indexOf(first);
          queue = [...listed.slice(i), ...listed.slice(0, i)];
        } else {
          queue = applyOrder(orderMode, listed, first);
        }
        set({
          queue,
          listed,
          index: 0,
          source: opts.source ?? null,
          status: "loading",
          position: 0,
        });
        engine?.load(queue[0]!, "user");
      },

      playNow: (song) => {
        if (!song.youtubeId) return;
        const { queue, index } = get();
        const without = queue.filter((s) => s.id !== song.id);
        const cur = queue[index];
        const at = cur ? without.findIndex((s) => s.id === cur.id) + 1 : 0;
        const next = [...without.slice(0, at), song, ...without.slice(at)];
        set({ queue: next, index: at, status: "loading", position: 0 });
        engine?.load(song, "user");
      },

      enqueue: (song) => {
        if (!song.youtubeId) return;
        const { queue } = get();
        if (queue.some((s) => s.id === song.id)) return;
        if (queue.length === 0) return get().playSet([song]);
        set({ queue: [...queue, song] });
      },

      playNext: (song) => {
        if (!song.youtubeId) return;
        const { queue, index } = get();
        if (queue.length === 0 || index < 0) return get().playSet([song]);
        if (queue[index]?.id === song.id) return;
        const without = queue.filter((s) => s.id !== song.id);
        const cur = queue[index]!;
        const at = without.findIndex((s) => s.id === cur.id) + 1;
        set({ queue: [...without.slice(0, at), song, ...without.slice(at)], index: at - 1 });
      },

      removeAt: (i) => {
        const { queue, index } = get();
        if (i === index || i < 0 || i >= queue.length) return; // can't remove the playing song
        set({ queue: queue.filter((_, j) => j !== i), index: i < index ? index - 1 : index });
      },

      move: (from, to) => {
        const { queue, index } = get();
        if (from === index || to <= index || to >= queue.length || from <= index) return;
        const q = [...queue];
        const [item] = q.splice(from, 1);
        q.splice(to, 0, item!);
        set({ queue: q });
      },

      jumpTo: (i) => {
        const song = get().queue[i];
        if (!song) return;
        set({ index: i, status: "loading", position: 0 });
        engine?.load(song, "user");
      },

      next: () => {
        const { index, queue } = get();
        if (index + 1 < queue.length) get().jumpTo(index + 1);
      },

      prev: () => {
        const { index, position, queue } = get();
        const cur = queue[index];
        // DJ convention: past the first few seconds, "previous" restarts the hook
        if (cur && (position - cur.hookStartSec > 5 || index === 0))
          return get().seek(cur.hookStartSec);
        if (index > 0) get().jumpTo(index - 1);
      },

      togglePlay: () => {
        const { status, index, queue } = get();
        if (index < 0) {
          if (queue.length) get().jumpTo(0);
          return;
        }
        if (status === "playing" || status === "fading" || status === "loading") engine?.pause();
        else engine?.play();
      },

      seek: (sec) => {
        engine?.seek(Math.max(0, sec));
        set({ position: Math.max(0, sec) });
      },
      seekBy: (delta) => get().seek(get().position + delta),

      setVolume: (v) => {
        set({ volume: Math.round(Math.min(100, Math.max(0, v))), muted: false });
        engine?.applyVolume();
      },
      toggleMute: () => {
        set({ muted: !get().muted });
        engine?.applyVolume();
      },
      setFadeSec: (s) => set({ fadeSec: Math.min(MAX_FADE_SEC, Math.max(MIN_FADE_SEC, s)) }),
      toggleHookOnly: () => set({ hookOnly: !get().hookOnly }),
      toggleShuffle: () => {
        const s = get();
        set({ shuffle: !s.shuffle, queue: rebuildUpcoming(s, s.orderMode, !s.shuffle) });
      },
      setOrderMode: (m) => {
        const s = get();
        set({ orderMode: m, shuffle: false, queue: rebuildUpcoming(s, m, false) });
      },
      setQueueOpen: (open) => set({ queueOpen: open }),
      setStageSpot: (spot) => set({ stageSpot: spot }),
      flipStageSide: () => set({ stageSide: get().stageSide === "right" ? "left" : "right" }),
      clear: () => {
        engine?.pause();
        set({
          queue: [],
          listed: [],
          index: -1,
          source: null,
          status: "idle",
          position: 0,
          duration: 0,
        });
      },

      _engineSet: (p) => set(p),
      _advanced: () => set({ index: get().index + 1, position: 0 }),
      _markError: (songId, message) => set({ errors: { ...get().errors, [songId]: message } }),
    }),
    {
      name: "dropzone-player",
      // rehydrated manually in <PlayerEngine> so SSR and first client render match
      skipHydration: true,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // persist the queue and settings, never transient playback state
      partialize: (s) => ({
        queue: s.queue,
        listed: s.listed,
        index: s.index,
        source: s.source,
        volume: s.volume,
        muted: s.muted,
        fadeSec: s.fadeSec,
        hookOnly: s.hookOnly,
        shuffle: s.shuffle,
        orderMode: s.orderMode,
        stageSide: s.stageSide,
      }),
    },
  ),
);

export const useCurrentSong = () => usePlayer((s) => s.queue[s.index] ?? null);
export const useCurrentSongId = () => usePlayer((s) => s.queue[s.index]?.id ?? null);
export const useHasQueue = () => usePlayer((s) => s.queue.length > 0 && s.index >= 0);
