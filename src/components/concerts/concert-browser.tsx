"use client";

import { CalendarDays, List, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cityBySlug } from "@/lib/concerts/cities";
import {
  activeConcertFilterCount,
  concertFilterSchema,
  concertFilterToSearchParams,
  filterConcerts,
  parseConcertFilter,
  type ConcertFilter,
} from "@/lib/concerts/filters";
import { VENUE_TYPE_LABELS, VENUE_TYPES, type ConcertListItem } from "@/lib/concerts/types";
import type { GenreOption } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { hydrateCity, useCity } from "@/stores/city";
import { CityPicker } from "./city-picker";
import { ConcertCalendar } from "./concert-calendar";
import { ConcertCard } from "./concert-card";

const WHEN = [
  ["all", "Any date"],
  ["weekend", "This weekend"],
  ["month", "This month"],
  ["custom", "Pick dates"],
] as const;

export function ConcertBrowser({
  concerts,
  genres,
  artists,
  lockedCity,
}: {
  concerts: ConcertListItem[];
  genres: GenreOption[];
  artists: { slug: string; name: string }[];
  /** on /concerts/city/[city] the city is fixed by the URL path */
  lockedCity?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState<ConcertFilter>(() => ({
    ...parseConcertFilter(searchParams),
    ...(lockedCity ? { city: lockedCity } : {}),
  }));
  const [panelOpen, setPanelOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const appliedRemembered = useRef(false);

  // refresh "now" every minute so events drop off as they end
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  // First visit without ?city → use the remembered city (if it has concerts).
  const remembered = useCity((s) => s.city);
  const hydrated = useCity((s) => s.hydrated);
  useEffect(hydrateCity, []);
  useEffect(() => {
    if (!hydrated || appliedRemembered.current || lockedCity) return;
    appliedRemembered.current = true;
    if (
      !searchParams.get("city") &&
      remembered &&
      concerts.some(
        (c) => c.venue.city.toLowerCase() === cityBySlug(remembered)?.name.toLowerCase(),
      )
    ) {
      setFilter((f) => ({ ...f, city: remembered }));
    }
  }, [hydrated, remembered, lockedCity, concerts, searchParams]);

  // keep the URL shareable
  const query = useMemo(() => {
    const p = concertFilterToSearchParams(filter);
    if (lockedCity) p.delete("city");
    return p.toString();
  }, [filter, lockedCity]);
  useEffect(() => {
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [query, pathname, router]);

  const results = useMemo(() => filterConcerts(concerts, filter, now), [concerts, filter, now]);
  const set = (patch: Partial<ConcertFilter>) => setFilter((f) => ({ ...f, ...patch }));
  const toggle = (key: "genres" | "venueTypes", v: string) =>
    setFilter((f) => {
      const list = f[key] as string[];
      return {
        ...f,
        [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v],
      } as ConcertFilter;
    });
  const extra = activeConcertFilterCount(filter);
  const selectedParents = genres.filter((g) => filter.genres.includes(g.slug));

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-start">
        {!lockedCity && (
          <CityPicker
            className="md:w-96"
            value={filter.city ?? null}
            onChange={(slug) => set({ city: slug ?? undefined })}
          />
        )}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Date">
          {WHEN.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter.when === value}
              onClick={() => set({ when: value })}
              className={cn(
                "h-11 rounded-full border px-4 text-sm",
                filter.when === value
                  ? "border-neon-pink bg-neon-pink text-ink"
                  : "border-border hover:border-foreground/40",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filter.when === "custom" && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            From
            <input
              type="date"
              value={filter.from ?? ""}
              onChange={(e) => set({ from: e.target.value || undefined })}
              className="h-10 rounded-lg border border-input bg-card px-3"
            />
          </label>
          <label className="flex items-center gap-2">
            To
            <input
              type="date"
              value={filter.to ?? ""}
              min={filter.from}
              onChange={(e) => set({ to: e.target.value || undefined })}
              className="h-10 rounded-lg border border-input bg-card px-3"
            />
          </label>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <Button
          variant="outline"
          aria-expanded={panelOpen}
          aria-controls="concert-filters"
          onClick={() => setPanelOpen((o) => !o)}
        >
          <SlidersHorizontal aria-hidden /> More filters
          {extra > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-neon-pink text-[0.65rem] text-ink">
              {extra}
            </span>
          )}
        </Button>
        <div
          role="group"
          aria-label="View"
          className="flex rounded-full border border-border p-0.5"
        >
          {(
            [
              ["list", "List", List],
              ["calendar", "Calendar", CalendarDays],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={v}
              type="button"
              aria-pressed={filter.view === v}
              onClick={() => set({ view: v })}
              className={cn(
                "flex h-9 items-center gap-1.5 rounded-full px-3 text-sm",
                filter.view === v ? "bg-secondary text-foreground" : "text-muted-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      {panelOpen && (
        <div
          id="concert-filters"
          className="mt-3 space-y-4 rounded-xl border border-border bg-card p-4"
        >
          <fieldset>
            <legend className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Genre
            </legend>
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <Chip
                  key={g.slug}
                  active={filter.genres.includes(g.slug)}
                  onClick={() => toggle("genres", g.slug)}
                >
                  {g.name}
                </Chip>
              ))}
            </div>
            {selectedParents.map((p) => (
              <div key={p.slug} className="mt-2 flex flex-wrap gap-2">
                {p.children.map((c) => (
                  <Chip
                    key={c.slug}
                    active={filter.genres.includes(c.slug)}
                    onClick={() => toggle("genres", c.slug)}
                  >
                    {c.name}
                  </Chip>
                ))}
              </div>
            ))}
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Venue
            </legend>
            <div className="flex flex-wrap gap-2">
              {VENUE_TYPES.map((t) => (
                <Chip
                  key={t}
                  active={filter.venueTypes.includes(t)}
                  onClick={() => toggle("venueTypes", t)}
                >
                  {VENUE_TYPE_LABELS[t]}
                </Chip>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-2 block text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Artist
              </span>
              <select
                value={filter.artist ?? ""}
                onChange={(e) => set({ artist: e.target.value || undefined })}
                className="h-10 w-full rounded-lg border border-input bg-background px-3"
              >
                <option value="">Any artist</option>
                {artists.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Price (₹)
              </legend>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="Min"
                  aria-label="Minimum price"
                  value={filter.priceMin ?? ""}
                  onChange={(e) =>
                    set({ priceMin: e.target.value === "" ? undefined : Number(e.target.value) })
                  }
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                />
                <span aria-hidden>–</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="Max"
                  aria-label="Maximum price"
                  value={filter.priceMax ?? ""}
                  onChange={(e) =>
                    set({ priceMax: e.target.value === "" ? undefined : Number(e.target.value) })
                  }
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
            </fieldset>
          </div>
          {extra > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setFilter((f) => ({
                  ...concertFilterSchema.parse({}),
                  city: f.city,
                  when: f.when,
                  from: f.from,
                  to: f.to,
                  view: f.view,
                }))
              }
            >
              <X aria-hidden /> Clear filters
            </Button>
          )}
        </div>
      )}

      <p aria-live="polite" className="mt-4 text-sm text-muted-foreground">
        {results.length} {results.length === 1 ? "event" : "events"}
        {filter.city && !lockedCity && ` in ${cityBySlug(filter.city)?.name ?? filter.city}`}
      </p>

      <div className="mt-3">
        {results.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            No concerts match. Try another date or city.
          </p>
        ) : filter.view === "calendar" ? (
          <ConcertCalendar concerts={results} now={now} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {results.map((c) => (
              <ConcertCard key={c.id} concert={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs font-medium",
        active
          ? "border-neon-pink bg-neon-pink text-ink"
          : "border-border hover:border-foreground/40",
      )}
    >
      {children}
    </button>
  );
}
