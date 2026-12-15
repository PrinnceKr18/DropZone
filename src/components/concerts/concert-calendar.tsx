"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import {
  formatEventTime,
  formatMonthYear,
  istDayKey,
  istMidnight,
  istParts,
} from "@/lib/concerts/dates";
import type { ConcertListItem } from "@/lib/concerts/types";
import { cn } from "@/lib/utils";
import { StatusBadges } from "./status-badges";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Month grid in IST. Mobile shows dots; desktop shows titles. Tap a day to list its shows. */
export function ConcertCalendar({ concerts, now }: { concerts: ConcertListItem[]; now: Date }) {
  const first = concerts[0]?.startsAt ?? now;
  const [cursor, setCursor] = useState(() => {
    const p = istParts(first);
    return { year: p.year, month: p.month };
  });
  const todayKey = istDayKey(now);
  const [selected, setSelected] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, ConcertListItem[]>();
    for (const c of concerts) {
      const k = istDayKey(c.startsAt);
      map.set(k, [...(map.get(k) ?? []), c]);
    }
    return map;
  }, [concerts]);

  const cells = useMemo(() => {
    const firstOfMonth = istMidnight(cursor.year, cursor.month, 1);
    const lead = (istParts(firstOfMonth).dow + 6) % 7; // Monday-first grid
    const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month + 1, 0)).getUTCDate();
    const total = Math.ceil((lead + daysInMonth) / 7) * 7;
    return Array.from({ length: total }, (_, i) => {
      const date = istMidnight(cursor.year, cursor.month, i - lead + 1);
      return { key: istDayKey(date), date, inMonth: i >= lead && i < lead + daysInMonth };
    });
  }, [cursor]);

  const shift = (delta: number) => {
    setSelected(null);
    setCursor(({ year, month }) => {
      const d = new Date(Date.UTC(year, month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  };

  const selectedConcerts = selected ? (byDay.get(selected) ?? []) : [];
  const dayLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shift(-1)}
          aria-label="Previous month"
          className="grid size-10 place-items-center rounded-full hover:bg-secondary"
        >
          <ChevronLeft className="size-5" />
        </button>
        <h3 className="text-2xl" aria-live="polite">
          {formatMonthYear.format(istMidnight(cursor.year, cursor.month, 15))}
        </h3>
        <button
          type="button"
          onClick={() => shift(1)}
          aria-label="Next month"
          className="grid size-10 place-items-center rounded-full hover:bg-secondary"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div role="grid" aria-label="Concert calendar" className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            role="columnheader"
            className="pb-1 text-center text-xs text-muted-foreground uppercase"
          >
            {d}
          </div>
        ))}
        {cells.map(({ key, date, inMonth }) => {
          const list = byDay.get(key) ?? [];
          const isToday = key === todayKey;
          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              aria-selected={selected === key}
              aria-label={`${dayLabel.format(date)}${list.length ? `, ${list.length} concert${list.length > 1 ? "s" : ""}` : ""}`}
              disabled={!list.length}
              onClick={() => setSelected(selected === key ? null : key)}
              className={cn(
                "flex min-h-14 flex-col items-stretch gap-1 rounded-lg border p-1 text-left md:min-h-24 md:p-1.5",
                inMonth ? "border-border bg-card" : "border-transparent opacity-40",
                list.length ? "hover:border-neon-cyan/60" : "cursor-default",
                selected === key && "border-neon-pink",
              )}
            >
              <span
                className={cn(
                  "text-xs tabular-nums",
                  isToday &&
                    "grid size-5 place-items-center rounded-full bg-neon-pink font-bold text-ink",
                )}
              >
                {istParts(date).day}
              </span>
              {list.length > 0 && (
                <>
                  <span className="flex gap-0.5 md:hidden" aria-hidden>
                    {list.slice(0, 3).map((c) => (
                      <span
                        key={c.id}
                        className={cn(
                          "size-1.5 rounded-full",
                          c.status === "CANCELLED" ? "bg-muted-foreground" : "bg-neon-pink",
                        )}
                      />
                    ))}
                  </span>
                  <span className="hidden flex-col gap-0.5 md:flex" aria-hidden>
                    {list.slice(0, 2).map((c) => (
                      <span
                        key={c.id}
                        className={cn(
                          "truncate rounded bg-neon-pink/15 px-1 text-[0.65rem]",
                          c.status === "CANCELLED" && "line-through opacity-60",
                        )}
                      >
                        {c.title}
                      </span>
                    ))}
                    {list.length > 2 && (
                      <span className="text-[0.65rem] text-muted-foreground">
                        +{list.length - 2} more
                      </span>
                    )}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>

      {selected && (
        <section aria-label={`Concerts on ${selected}`} className="mt-4 space-y-2">
          {selectedConcerts.map((c) => (
            <Link
              key={c.id}
              href={`/concerts/${c.slug}`}
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 hover:border-neon-cyan/60"
            >
              <span className="w-16 text-sm text-muted-foreground tabular-nums">
                {formatEventTime.format(c.startsAt)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{c.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {c.venue.name}, {c.venue.city}
                </span>
              </span>
              <span className="flex gap-1">
                <StatusBadges status={c.status} isDemo={c.isDemo} />
              </span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
