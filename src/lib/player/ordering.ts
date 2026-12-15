// Pure set-ordering helpers (no React / DOM) — unit tested in ordering.test.ts.

export type Orderable = { id: string; bpm: number; energy: number };

export const ORDER_MODES = ["listed", "smooth", "curve"] as const;
export type OrderMode = (typeof ORDER_MODES)[number];

export const ORDER_MODE_LABELS: Record<OrderMode, string> = {
  listed: "As listed",
  smooth: "Smooth (BPM + energy)",
  curve: "Energy curve: warm-up → peak → cool-down",
};

/**
 * How jarring a transition a → b feels. BPM distance treats half/double time as
 * compatible (a DJ can mix 64 → 128), plus a penalty for energy jumps.
 */
export function transitionCost(a: Orderable, b: Orderable): number {
  const bpmDiff = Math.min(
    Math.abs(a.bpm - b.bpm),
    Math.abs(a.bpm * 2 - b.bpm),
    Math.abs(a.bpm - b.bpm * 2),
  );
  return bpmDiff / 4 + Math.abs(a.energy - b.energy) * 1.5;
}

/** Greedy nearest-neighbour walk: each next song is the cheapest transition from the current. */
export function smoothOrder<T extends Orderable>(songs: T[], first?: T): T[] {
  if (songs.length <= 2) return [...songs];
  const pool = [...songs];
  const startIdx = first
    ? pool.findIndex((s) => s.id === first.id)
    : pool.reduce((best, s, i, arr) => {
        const b = arr[best]!;
        return s.energy < b.energy || (s.energy === b.energy && s.bpm < b.bpm) ? i : best;
      }, 0);
  const out: T[] = pool.splice(Math.max(0, startIdx), 1);
  while (pool.length) {
    const cur = out[out.length - 1]!;
    let bestI = 0;
    let bestCost = Infinity;
    pool.forEach((s, i) => {
      const c = transitionCost(cur, s);
      if (c < bestCost) [bestI, bestCost] = [i, c];
    });
    out.push(pool.splice(bestI, 1)[0]!);
  }
  return out;
}

/**
 * Warm-up → peak → cool-down. Songs are sorted by energy; roughly two thirds build up
 * (ascending) and one third winds down (descending), so the peak sits ~2/3 through.
 */
export function energyCurve<T extends Orderable>(songs: T[]): T[] {
  const sorted = [...songs].sort((a, b) => a.energy - b.energy || a.bpm - b.bpm);
  if (sorted.length < 3) return sorted;
  const rise: T[] = [];
  const fall: T[] = [];
  sorted.forEach((s, i) => (i % 3 === 1 ? fall : rise).push(s));
  return [...rise, ...fall.reverse()];
}

export function shuffle<T>(xs: T[], rand: () => number = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Order a set. If `first` is given (user clicked a row), it always plays first. */
export function applyOrder<T extends Orderable>(mode: OrderMode, songs: T[], first?: T): T[] {
  const rest = first ? songs.filter((s) => s.id !== first.id) : songs;
  let ordered: T[];
  switch (mode) {
    case "smooth":
      return first ? smoothOrder(songs, first) : smoothOrder(songs);
    case "curve":
      ordered = energyCurve(rest);
      break;
    case "listed":
    default:
      ordered = [...rest];
  }
  return first ? [first, ...ordered] : ordered;
}
