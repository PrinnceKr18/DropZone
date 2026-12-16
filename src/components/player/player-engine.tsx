"use client";

import { useEffect, useRef, useState } from "react";

import type { SongRowData } from "@/lib/music/types";
import {
  endPoint,
  fadeHalves,
  fadeInGain,
  fadeOutGain,
  manualFadeSec,
  PLAY_LOG_AFTER_SEC,
  shouldPreload,
  shouldStartTransition,
  startPoint,
} from "@/lib/player/transition";
import { loadYouTubeApi, youTubeErrorMessage } from "@/lib/player/youtube-api";
import { cn } from "@/lib/utils";
import { registerEngine, useHasQueue, usePlayer } from "@/stores/player";

type Deck = 0 | 1;
const TICK_MS = 250;
const RAMP_STEP_MS = 50;

/**
 * Two-deck YouTube engine.
 *
 * YouTube API policy shapes this design:
 *  - the active player is always VISIBLE (≥ 200×200 px) with nothing drawn over it;
 *  - only ONE player is ever playing, so a transition is a fade-through: deck A fades
 *    out and pauses, then deck B (already cued at the next song's hook) starts and fades in.
 * The inactive deck only buffers; it never plays while hidden.
 */
class Engine {
  private yt: typeof YT | null = null;
  private decks: [YT.Player | null, YT.Player | null] = [null, null];
  private deckVideo: [string | null, string | null] = [null, null];
  private readyAll: Promise<void>;
  private resolveReady: Array<() => void> = [];
  private active: Deck = 0;
  /** bumped by every load/seek/pause; async fades abort when it changes */
  private token = 0;
  private transitioning = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private trackingSongId: string | null = null;
  private listenedFrom = 0;
  private loggedSongId: string | null = null;

  constructor(
    private hosts: [HTMLElement, HTMLElement],
    private onActiveChange: (d: Deck) => void,
  ) {
    this.readyAll = Promise.all([
      new Promise<void>((r) => this.resolveReady.push(r)),
      new Promise<void>((r) => this.resolveReady.push(r)),
    ]).then(() => undefined);
  }

  async init() {
    this.yt = await loadYouTubeApi();
    const YTns = this.yt;
    ([0, 1] as const).forEach((i) => {
      // YT replaces this element with its iframe, so it's created outside React's tree.
      const mount = document.createElement("div");
      this.hosts[i].replaceChildren(mount);
      this.decks[i] = new YTns.Player(mount, {
        width: "100%",
        height: "100%",
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => this.resolveReady[i]?.(),
          onStateChange: (e) => this.onState(i, e.data),
          onError: (e) => this.onError(i, e.data as unknown as number),
        },
      });
    });
    this.timer = setInterval(() => this.tick(), TICK_MS);
    await this.readyAll;
  }

  destroy() {
    if (this.timer) clearInterval(this.timer);
    this.token++;
    this.decks.forEach((d) => d?.destroy());
    this.decks = [null, null];
  }

  // ───────────── public API (called from the store) ─────────────

  async load(song: SongRowData, reason: "user" | "resume") {
    const tok = ++this.token;
    this.transitioning = false;
    await this.readyAll;
    if (tok !== this.token || !song.youtubeId) return;
    const st = usePlayer.getState();
    const cur = this.decks[this.active]!;

    if (reason === "resume") {
      cur.cueVideoById({ videoId: song.youtubeId, startSeconds: startPoint(song) });
      this.deckVideo[this.active] = song.youtubeId;
      st._engineSet({ status: "paused", position: song.hookStartSec, duration: song.durationSec });
      return;
    }

    const playing = cur.getPlayerState() === this.yt!.PlayerState.PLAYING;
    const fade = manualFadeSec(st.fadeSec);
    if (playing && fade > 0) {
      await this.fadeThrough(song, fade, tok, false);
    } else {
      this.hardLoad(song);
    }
  }

  play() {
    const st = usePlayer.getState();
    const song = st.queue[st.index];
    const deck = this.decks[this.active];
    if (!song || !deck) return;
    if (this.deckVideo[this.active] !== song.youtubeId) {
      void this.load(song, "user");
      return;
    }
    deck.setVolume(this.vol());
    deck.playVideo();
  }

  pause() {
    this.token++;
    this.transitioning = false;
    this.decks.forEach((d) => d?.pauseVideo());
    this.decks[this.active]?.setVolume(this.vol());
    usePlayer.getState()._engineSet({ status: "paused" });
  }

  seek(sec: number) {
    if (this.transitioning) {
      this.token++;
      this.transitioning = false;
      this.decks[1 - this.active]?.pauseVideo();
    }
    const d = this.decks[this.active];
    d?.seekTo(sec, true);
    d?.setVolume(this.vol());
    this.listenedFrom = sec;
  }

  applyVolume() {
    if (!this.transitioning) this.decks[this.active]?.setVolume(this.vol());
  }

  // ───────────── internals ─────────────

  private vol() {
    const { volume, muted } = usePlayer.getState();
    return muted ? 0 : volume;
  }

  private setActive(d: Deck) {
    this.active = d;
    this.onActiveChange(d);
  }

  private hardLoad(song: SongRowData) {
    const other = (1 - this.active) as Deck;
    this.decks[other]?.pauseVideo();
    // If the song is already cued on the other deck, just flip to it.
    if (this.deckVideo[other] === song.youtubeId) {
      this.setActive(other);
      const d = this.decks[other]!;
      d.seekTo(startPoint(song), true);
      d.setVolume(this.vol());
      d.playVideo();
    } else {
      const d = this.decks[this.active]!;
      d.setVolume(this.vol());
      d.loadVideoById({ videoId: song.youtubeId!, startSeconds: startPoint(song) });
      this.deckVideo[this.active] = song.youtubeId;
    }
    usePlayer.getState()._engineSet({ status: "loading", position: song.hookStartSec });
  }

  private cue(deck: Deck, song: SongRowData) {
    const d = this.decks[deck];
    if (!d || !song.youtubeId || this.deckVideo[deck] === song.youtubeId) return;
    d.setVolume(0);
    d.cueVideoById({ videoId: song.youtubeId, startSeconds: startPoint(song) });
    this.deckVideo[deck] = song.youtubeId;
  }

  private ramp(seconds: number, apply: (t: number) => void, tok: number): Promise<boolean> {
    if (seconds <= 0) {
      apply(1);
      return Promise.resolve(tok === this.token);
    }
    const start = performance.now();
    return new Promise((resolve) => {
      const step = () => {
        if (tok !== this.token) return resolve(false);
        const t = Math.min(1, (performance.now() - start) / (seconds * 1000));
        apply(t);
        if (t >= 1) resolve(true);
        else setTimeout(step, RAMP_STEP_MS);
      };
      step();
    });
  }

  private waitForPlaying(deck: Deck, tok: number, timeoutMs = 4000): Promise<void> {
    const start = performance.now();
    return new Promise((resolve) => {
      const check = () => {
        const d = this.decks[deck];
        if (
          tok !== this.token ||
          !d ||
          d.getPlayerState() === this.yt!.PlayerState.PLAYING ||
          performance.now() - start > timeoutMs
        )
          return resolve();
        setTimeout(check, 60);
      };
      check();
    });
  }

  /** Fade A out → pause A → show + start B at its hook → fade B in. */
  private async fadeThrough(song: SongRowData, fadeSec: number, tok: number, auto: boolean) {
    const st = usePlayer.getState();
    const fromIdx = this.active;
    const toIdx = (1 - fromIdx) as Deck;
    const from = this.decks[fromIdx]!;
    const to = this.decks[toIdx]!;
    const { out, in: fadeIn } = fadeHalves(fadeSec);

    this.transitioning = true;
    st._engineSet({ status: "fading" });
    this.cue(toIdx, song);

    if (!(await this.ramp(out, (t) => from.setVolume(this.vol() * fadeOutGain(t)), tok))) return;
    from.pauseVideo();

    this.setActive(toIdx);
    if (auto) usePlayer.getState()._advanced();
    to.setVolume(0);
    to.seekTo(startPoint(song), true);
    to.playVideo();
    await this.waitForPlaying(toIdx, tok);
    if (!(await this.ramp(fadeIn, (t) => to.setVolume(this.vol() * fadeInGain(t)), tok))) return;
    to.setVolume(this.vol());
    from.setVolume(this.vol());
    this.transitioning = false;
    usePlayer.getState()._engineSet({ status: "playing" });
  }

  private tick() {
    const deck = this.decks[this.active];
    if (!deck || !this.yt || typeof deck.getCurrentTime !== "function") return;
    const st = usePlayer.getState();
    const song = st.queue[st.index];
    if (!song) return;

    const pos = deck.getCurrentTime() || 0;
    const dur = deck.getDuration() || song.durationSec;
    if (this.transitioning) return;
    if (Math.abs(pos - st.position) > 0.2 || dur !== st.duration)
      st._engineSet({ position: pos, duration: dur });
    if (deck.getPlayerState() !== this.yt.PlayerState.PLAYING) return;

    // count a play after PLAY_LOG_AFTER_SEC of listening
    if (this.trackingSongId !== song.id) {
      this.trackingSongId = song.id;
      this.listenedFrom = pos;
    } else if (this.loggedSongId !== song.id && pos - this.listenedFrom >= PLAY_LOG_AFTER_SEC) {
      this.loggedSongId = song.id;
      void logPlay(song.id);
    }

    const end = endPoint(song, dur, st.hookOnly);
    const next = st.queue[st.index + 1];
    if (next && shouldPreload(pos, end, st.fadeSec)) this.cue((1 - this.active) as Deck, next);

    if (shouldStartTransition(pos, end, st.fadeSec) || pos >= end) {
      if (next) void this.fadeThrough(next, st.fadeSec, ++this.token, true);
      else if (pos >= end) {
        deck.pauseVideo(); // end of set in hook-only mode
        st._engineSet({ status: "idle" });
      }
    }
  }

  private onState(deck: Deck, state: YT.PlayerState) {
    if (deck !== this.active || !this.yt) return;
    const st = usePlayer.getState();
    const S = this.yt.PlayerState;
    if (state === S.ENDED && !this.transitioning) {
      const next = st.queue[st.index + 1];
      if (next) void this.fadeThrough(next, 0, ++this.token, true);
      else st._engineSet({ status: "idle" });
      return;
    }
    if (this.transitioning) return;
    if (state === S.PLAYING) st._engineSet({ status: "playing" });
    else if (state === S.PAUSED) st._engineSet({ status: "paused" });
    else if (state === S.BUFFERING) st._engineSet({ status: "loading" });
  }

  private onError(deck: Deck, code: number) {
    const st = usePlayer.getState();
    const videoId = this.deckVideo[deck];
    const idx = st.queue.findIndex((s) => s.youtubeId === videoId);
    const song = st.queue[idx];
    if (song) st._markError(song.id, youTubeErrorMessage(code));
    this.deckVideo[deck] = null;

    if (deck !== this.active) {
      // the preloaded next song is broken → drop it so the set keeps flowing
      if (idx > st.index) st.removeAt(idx);
      return;
    }
    this.token++;
    this.transitioning = false;
    const next = st.queue[st.index + 1];
    if (next) {
      st._advanced();
      this.hardLoad(next);
    } else {
      st._engineSet({ status: "error" });
    }
  }
}

async function logPlay(songId: string) {
  try {
    await fetch("/api/plays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ songId }),
      keepalive: true,
    });
  } catch {
    // analytics are best-effort
  }
}

/** Mounts the engine once for the whole app and renders the video stage. */
export function PlayerEngine() {
  const deckA = useRef<HTMLDivElement>(null);
  const deckB = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Deck>(0);
  const [failed, setFailed] = useState(false);
  const hasQueue = useHasQueue();
  const spot = usePlayer((s) => s.stageSpot);
  const side = usePlayer((s) => s.stageSide);

  useEffect(() => {
    const engine = new Engine([deckA.current!, deckB.current!], setActive);
    let cancelled = false;
    // The YouTube API (~1 MB of third-party script) is fetched on first use, not on every
    // page view: `load`/`play` start it, everything else is a no-op until it is running.
    let started: Promise<boolean> | null = null;
    const start = () =>
      (started ??= engine.init().then(
        () => !cancelled,
        () => {
          if (!cancelled) setFailed(true);
          return false;
        },
      ));
    const whenStarted = (fn: () => void) => void start().then((ok) => ok && fn());
    const ifStarted = (fn: () => void) => {
      if (started) void started.then((ok) => ok && fn());
    };
    registerEngine({
      load: (s, r) => whenStarted(() => void engine.load(s, r)),
      play: () => whenStarted(() => engine.play()),
      pause: () => ifStarted(() => engine.pause()),
      seek: (sec) => ifStarted(() => engine.seek(sec)),
      applyVolume: () => ifStarted(() => engine.applyVolume()),
    });
    // Rehydrate the persisted queue/settings on the client only (avoids SSR mismatch);
    // a restored queue cues its current song, which starts the engine.
    void Promise.resolve(usePlayer.persist.rehydrate()).then(() => {
      const st = usePlayer.getState();
      const cur = st.queue[st.index];
      if (cur && !cancelled) whenStarted(() => void engine.load(cur, "resume"));
    });
    return () => {
      cancelled = true;
      registerEngine(null);
      engine.destroy();
    };
  }, []);

  // reserve room for the dock + stage so page content isn't hidden behind them
  useEffect(() => {
    document.documentElement.style.setProperty("--player-h", hasQueue ? "4.75rem" : "0rem");
  }, [hasQueue]);

  return (
    <div
      aria-label="Video player"
      role="region"
      className={cn(
        "fixed z-[60] overflow-hidden rounded-xl bg-black shadow-2xl shadow-black/60",
        !hasQueue && "hidden",
        spot === "dock" && [
          "size-[200px] md:h-[200px] md:w-[356px]",
          "bottom-[calc(var(--mobile-nav-h)+var(--player-h)+env(safe-area-inset-bottom)+0.5rem)] md:bottom-[calc(var(--player-h)+1rem)]",
          side === "right" ? "right-2 md:right-4" : "left-2 md:left-4",
        ],
        spot === "party" &&
          "top-16 left-1/2 h-[max(200px,min(52vw,52vh))] w-[min(94vw,calc(max(200px,min(52vw,52vh))*16/9))] min-w-[200px] -translate-x-1/2",
      )}
    >
      {/* Decks: only the active one is visible; the other just buffers the next song. */}
      <div
        ref={deckA}
        className={cn("absolute inset-0 [&_iframe]:size-full", active !== 0 && "invisible")}
      />
      <div
        ref={deckB}
        className={cn("absolute inset-0 [&_iframe]:size-full", active !== 1 && "invisible")}
      />
      {failed && (
        <p className="absolute inset-0 grid place-items-center p-4 text-center text-xs text-muted-foreground">
          Couldn’t load the YouTube player. Check your connection or ad-blocker.
        </p>
      )}
    </div>
  );
}
