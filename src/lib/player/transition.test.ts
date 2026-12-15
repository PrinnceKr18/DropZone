import { describe, expect, it } from "vitest";

import {
  endPoint,
  fadeHalves,
  fadeInGain,
  fadeOutGain,
  manualFadeSec,
  shouldPreload,
  shouldStartTransition,
  startPoint,
} from "./transition";

const song = { hookStartSec: 40, hookEndSec: 95 };

describe("hook points", () => {
  it("starts at the hook", () => expect(startPoint(song, 200)).toBe(40));
  it("never starts in the last 5 seconds", () =>
    expect(startPoint({ hookStartSec: 198, hookEndSec: null }, 200)).toBe(195));
  it("ends at the hook end only in hook-only mode", () => {
    expect(endPoint(song, 200, true)).toBe(95);
    expect(endPoint(song, 200, false)).toBe(200);
  });
  it("ignores a missing/invalid hook end", () => {
    expect(endPoint({ hookStartSec: 40, hookEndSec: null }, 200, true)).toBe(200);
    expect(endPoint({ hookStartSec: 40, hookEndSec: 30 }, 200, true)).toBe(200);
  });
  it("treats unknown duration as open-ended", () =>
    expect(endPoint(song, 0, false)).toBe(Infinity));
});

describe("fades", () => {
  it("splits the fade into out + in halves and clamps to 0–10s", () => {
    expect(fadeHalves(4)).toEqual({ out: 2, in: 2 });
    expect(fadeHalves(30)).toEqual({ out: 5, in: 5 });
    expect(fadeHalves(-1)).toEqual({ out: 0, in: 0 });
  });
  it("uses equal-power curves", () => {
    expect(fadeOutGain(0)).toBe(1);
    expect(fadeInGain(0)).toBe(0);
    expect(fadeOutGain(1)).toBeCloseTo(0);
    expect(fadeInGain(1)).toBe(1);
    expect(fadeOutGain(0.5) ** 2 + fadeInGain(0.5) ** 2).toBeCloseTo(1);
  });
  it("caps manual skips at 1.5s", () => expect(manualFadeSec(8)).toBe(1.5));
  it("starts the transition half a fade before the end", () => {
    expect(shouldStartTransition(92.9, 95, 4)).toBe(false);
    expect(shouldStartTransition(93, 95, 4)).toBe(true);
    expect(shouldStartTransition(1e6, Infinity, 4)).toBe(false);
  });
  it("preloads 15s before the transition", () => {
    expect(shouldPreload(77, 95, 4)).toBe(false);
    expect(shouldPreload(78, 95, 4)).toBe(true);
  });
});
