// Pure timing helpers for hook-start, hook-only mode and fade-through transitions.

type HookSong = { hookStartSec: number; hookEndSec: number | null };

export const MIN_FADE_SEC = 0;
export const MAX_FADE_SEC = 10;
export const DEFAULT_FADE_SEC = 4;
/** start buffering the next song this long before the transition begins */
export const PRELOAD_LEAD_SEC = 15;
/** count a play after this much listening */
export const PLAY_LOG_AFTER_SEC = 10;

/** Where a song starts: its hook (clamped so we never start in the last 5 seconds). */
export function startPoint(song: HookSong, durationSec = 0): number {
  const s = Math.max(0, song.hookStartSec);
  return durationSec > 0 ? Math.min(s, Math.max(0, durationSec - 5)) : s;
}

/** Where a song should end: the hook end in hook-only mode, otherwise the real end. */
export function endPoint(song: HookSong, durationSec: number, hookOnly: boolean): number {
  const d = durationSec > 0 ? durationSec : Number.POSITIVE_INFINITY;
  if (hookOnly && song.hookEndSec != null && song.hookEndSec > song.hookStartSec) {
    return Math.min(song.hookEndSec, d);
  }
  return d;
}

/**
 * Fade-through: the outgoing song fades out over the first half, the incoming one
 * fades in over the second half. Only one YouTube player is ever audible (policy).
 */
export function fadeHalves(fadeSec: number): { out: number; in: number } {
  const f = Math.min(MAX_FADE_SEC, Math.max(MIN_FADE_SEC, fadeSec));
  return { out: f / 2, in: f / 2 };
}

/** Faster fade for manual skips so buttons feel responsive. */
export function manualFadeSec(fadeSec: number): number {
  return Math.min(fadeSec, 1.5);
}

/** Equal-power gain curves, t ∈ [0,1]. */
export const fadeOutGain = (t: number) => Math.cos((Math.min(1, Math.max(0, t)) * Math.PI) / 2);
export const fadeInGain = (t: number) => Math.sin((Math.min(1, Math.max(0, t)) * Math.PI) / 2);

export function shouldStartTransition(
  positionSec: number,
  endSec: number,
  fadeSec: number,
): boolean {
  if (!Number.isFinite(endSec)) return false;
  return positionSec >= endSec - fadeHalves(fadeSec).out;
}

export function shouldPreload(positionSec: number, endSec: number, fadeSec: number): boolean {
  if (!Number.isFinite(endSec)) return false;
  return positionSec >= endSec - fadeHalves(fadeSec).out - PRELOAD_LEAD_SEC;
}
