// Event dates are always shown and bucketed in IST (UTC+5:30, no DST).

export const IST_TZ = "Asia/Kolkata";
const OFFSET_MS = 330 * 60_000;

export type DatePreset = "all" | "weekend" | "month" | "custom";

/** Calendar fields of an instant, in IST. `month` is 0-based, `dow` 0 = Sunday. */
export function istParts(d: Date) {
  const t = new Date(d.getTime() + OFFSET_MS);
  return {
    year: t.getUTCFullYear(),
    month: t.getUTCMonth(),
    day: t.getUTCDate(),
    dow: t.getUTCDay(),
  };
}

/** The UTC instant of 00:00 IST on y-m-d (month 0-based; overflow is fine, e.g. day 32). */
export function istMidnight(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day) - OFFSET_MS);
}

/** "2026-12-19" for the IST calendar day of `d`. */
export function istDayKey(d: Date): string {
  const { year, month, day } = istParts(d);
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseDayKey(key: string): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return undefined;
  return istMidnight(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/**
 * Half-open [start, end) range for a date preset, or null for "all".
 *  - weekend: Fri 00:00 → Mon 00:00 IST (from now if the weekend has started)
 *  - month:   now → 1st of next month
 *  - custom:  from-day 00:00 → day after to-day 00:00 (either side optional)
 */
export function dateRange(
  preset: DatePreset,
  now: Date,
  from?: string,
  to?: string,
): { start: Date; end: Date } | null {
  const { year, month, day, dow } = istParts(now);
  switch (preset) {
    case "weekend": {
      if (dow === 5 || dow === 6 || dow === 0) {
        const daysToMon = dow === 0 ? 1 : 8 - dow;
        return { start: now, end: istMidnight(year, month, day + daysToMon) };
      }
      const toFri = 5 - dow;
      return {
        start: istMidnight(year, month, day + toFri),
        end: istMidnight(year, month, day + toFri + 3),
      };
    }
    case "month":
      return { start: now, end: istMidnight(year, month + 1, 1) };
    case "custom": {
      const start = (from && parseDayKey(from)) || new Date(0);
      const toDay = to && parseDayKey(to);
      const end = toDay ? new Date(toDay.getTime() + 86_400_000) : new Date(8.64e15);
      return { start, end };
    }
    default:
      return null;
  }
}

/** An event matches a range when it overlaps it at all. */
export function overlaps(
  ev: { startsAt: Date; endsAt: Date },
  r: { start: Date; end: Date },
): boolean {
  return ev.startsAt < r.end && ev.endsAt > r.start;
}

const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: IST_TZ, ...opts });
export const formatEventDate = fmt({
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
export const formatEventTime = fmt({ hour: "numeric", minute: "2-digit" });
export const formatMonthYear = fmt({ month: "long", year: "numeric" });
export const formatDayShort = fmt({ weekday: "short", day: "numeric", month: "short" });
