import { describe, expect, it } from "vitest";

import { applyOrder, energyCurve, shuffle, smoothOrder, transitionCost } from "./ordering";

const s = (id: string, bpm: number, energy: number) => ({ id, bpm, energy });
const set = [
  s("a", 128, 9),
  s("b", 90, 3),
  s("c", 100, 6),
  s("d", 124, 8),
  s("e", 95, 4),
  s("f", 64, 5),
];

describe("transitionCost", () => {
  it("treats half/double time as compatible", () => {
    expect(transitionCost(s("x", 64, 5), s("y", 128, 5))).toBe(0);
  });
  it("penalises energy jumps", () => {
    expect(transitionCost(s("x", 100, 2), s("y", 100, 9))).toBeGreaterThan(
      transitionCost(s("x", 100, 2), s("y", 100, 3)),
    );
  });
});

describe("smoothOrder", () => {
  it("keeps every song exactly once", () => {
    const out = smoothOrder(set);
    expect(out.map((x) => x.id).sort()).toEqual(set.map((x) => x.id).sort());
  });
  it("starts from the calmest song by default", () => {
    expect(smoothOrder(set)[0]!.id).toBe("b");
  });
  it("starts from the chosen song", () => {
    expect(smoothOrder(set, set[3])[0]!.id).toBe("d");
  });
  it("has a lower total cost than the listed order", () => {
    const cost = (xs: typeof set) =>
      xs.slice(1).reduce((n, x, i) => n + transitionCost(xs[i]!, x), 0);
    expect(cost(smoothOrder(set))).toBeLessThan(cost(set));
  });
});

describe("energyCurve", () => {
  it("rises to a single peak, then falls", () => {
    const e = energyCurve(set).map((x) => x.energy);
    const peak = e.indexOf(Math.max(...e));
    expect(peak).toBeGreaterThan(0);
    expect(peak).toBeLessThan(e.length - 1);
    for (let i = 1; i <= peak; i++) expect(e[i]!).toBeGreaterThanOrEqual(e[i - 1]!);
    for (let i = peak + 1; i < e.length; i++) expect(e[i]!).toBeLessThanOrEqual(e[i - 1]!);
  });
});

describe("applyOrder", () => {
  it("always plays the clicked song first", () => {
    for (const mode of ["listed", "smooth", "curve"] as const) {
      const out = applyOrder(mode, set, set[2]);
      expect(out[0]!.id).toBe("c");
      expect(out).toHaveLength(set.length);
    }
  });
});

describe("shuffle", () => {
  it("is a permutation", () => {
    let seed = 1;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    expect(
      shuffle(set, rand)
        .map((x) => x.id)
        .sort(),
    ).toEqual(set.map((x) => x.id).sort());
  });
});
