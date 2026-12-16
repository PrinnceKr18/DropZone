"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  ERA_LABELS,
  ERAS,
  LANGUAGE_LABELS,
  LANGUAGES,
  MOOD_LABELS,
  MOODS,
  SORT_LABELS,
  SORTS,
  type SortValue,
} from "@/lib/music/constants";
import {
  activeFilterCount,
  parseSongFilter,
  songFilterSchema,
  songFilterToSearchParams,
  type SongFilter,
} from "@/lib/music/filters";
import type { GenreOption, SongRowData } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { SongTable } from "./song-table";

type Result = { total: number; nextOffset: number | null; songs: SongRowData[] };
type ListKey = "genres" | "moods" | "eras" | "languages" | "occasions";

export function SongBrowser({
  genres,
  occasions,
}: {
  genres: GenreOption[];
  occasions: { slug: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [filter, setFilter] = useState<SongFilter>(() => parseSongFilter(searchParams));
  const [panelOpen, setPanelOpen] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const debounced = useDebouncedValue(filter, 250);
  const query = useMemo(() => songFilterToSearchParams(debounced).toString(), [debounced]);

  // Sync URL (shareable) + fetch results whenever the debounced filter changes.
  useEffect(() => {
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    fetch(`/api/songs?${query}`, { signal: ctrl.signal })
      .then(async (r) => {
        if (r.status === 429) throw new Error("Slow down a little — too many searches.");
        if (!r.ok) throw new Error("Search failed. Try again.");
        return (await r.json()) as Result;
      })
      .then(setResult)
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Search failed.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [query, pathname, router]);

  // "/" focuses search (unless typing in a field)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || t?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function loadMore() {
    if (result?.nextOffset == null) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/songs?${query}${query ? "&" : ""}offset=${result.nextOffset}`);
      if (!r.ok) throw new Error();
      const more = (await r.json()) as Result;
      setResult({ ...more, songs: [...result.songs, ...more.songs] });
    } catch {
      setError("Couldn't load more songs.");
    } finally {
      setLoading(false);
    }
  }

  const toggle = (key: ListKey, value: string) =>
    setFilter((f) => {
      const list = f[key] as string[];
      const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
      return { ...f, [key]: next } as SongFilter;
    });

  const setNum = (key: "yearMin" | "yearMax" | "bpmMin" | "bpmMax", raw: string) =>
    setFilter((f) => ({ ...f, [key]: raw === "" ? undefined : Number(raw) }));

  const count = activeFilterCount(filter);
  const selectedParents = genres.filter((g) => filter.genres.includes(g.slug));

  return (
    <section aria-labelledby="browse-heading">
      <h2 id="browse-heading" className="text-4xl">
        Browse all songs
      </h2>

      <div className="sticky top-14 z-30 -mx-4 mt-4 bg-background/90 px-4 py-3 backdrop-blur-md">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Search by title, artist or movie</span>
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              ref={searchRef}
              type="search"
              inputMode="search"
              placeholder="Search title, artist or movie…  ( / )"
              value={filter.q ?? ""}
              onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value || undefined }))}
              className="h-11 w-full rounded-full border border-input bg-card pr-4 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring md:text-sm"
            />
          </label>
          <Button
            variant="outline"
            className="h-11"
            aria-expanded={panelOpen}
            aria-controls="filter-panel"
            aria-label={count > 0 ? `Filters (${count} active)` : "Filters"}
            onClick={() => setPanelOpen((o) => !o)}
          >
            <SlidersHorizontal aria-hidden />
            <span className="hidden sm:inline">Filters</span>
            {count > 0 && (
              <span className="grid size-5 place-items-center rounded-full bg-neon-pink text-[0.65rem] text-ink">
                {count}
              </span>
            )}
          </Button>
          <label className="hidden sm:block">
            <span className="sr-only">Sort by</span>
            <select
              value={filter.sort}
              onChange={(e) => setFilter((f) => ({ ...f, sort: e.target.value as SortValue }))}
              className="h-11 rounded-full border border-input bg-card px-4 text-sm"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {SORT_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
        </div>

        {panelOpen && (
          <div
            id="filter-panel"
            className="mt-3 max-h-[60dvh] space-y-4 overflow-y-auto rounded-xl border border-border bg-card p-4"
          >
            <label className="block sm:hidden">
              <FilterLabel>Sort</FilterLabel>
              <select
                value={filter.sort}
                onChange={(e) => setFilter((f) => ({ ...f, sort: e.target.value as SortValue }))}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {SORT_LABELS[s]}
                  </option>
                ))}
              </select>
            </label>

            <ChipGroup label="Genre">
              {genres.map((g) => (
                <Chip
                  key={g.slug}
                  active={filter.genres.includes(g.slug)}
                  color={g.color}
                  onClick={() => toggle("genres", g.slug)}
                >
                  {g.name}
                </Chip>
              ))}
            </ChipGroup>
            {selectedParents.map((p) => (
              <ChipGroup key={p.slug} label={`${p.name} sub-genres`}>
                {p.children.map((c) => (
                  <Chip
                    key={c.slug}
                    active={filter.genres.includes(c.slug)}
                    color={p.color}
                    onClick={() => toggle("genres", c.slug)}
                  >
                    {c.name}
                  </Chip>
                ))}
              </ChipGroup>
            ))}

            <ChipGroup label="Mood">
              {MOODS.map((m) => (
                <Chip key={m} active={filter.moods.includes(m)} onClick={() => toggle("moods", m)}>
                  {MOOD_LABELS[m]}
                </Chip>
              ))}
            </ChipGroup>

            <ChipGroup label="Occasion">
              {occasions.map((o) => (
                <Chip
                  key={o.slug}
                  active={filter.occasions.includes(o.slug)}
                  onClick={() => toggle("occasions", o.slug)}
                >
                  {o.name}
                </Chip>
              ))}
            </ChipGroup>

            <ChipGroup label="Era">
              {ERAS.map((e) => (
                <Chip key={e} active={filter.eras.includes(e)} onClick={() => toggle("eras", e)}>
                  {ERA_LABELS[e]}
                </Chip>
              ))}
            </ChipGroup>

            <ChipGroup label="Language">
              {LANGUAGES.map((l) => (
                <Chip
                  key={l}
                  active={filter.languages.includes(l)}
                  onClick={() => toggle("languages", l)}
                >
                  {LANGUAGE_LABELS[l]}
                </Chip>
              ))}
            </ChipGroup>

            <div className="grid gap-4 sm:grid-cols-2">
              <RangeInputs
                label="Year"
                min={filter.yearMin}
                max={filter.yearMax}
                bounds={[1950, new Date().getFullYear()]}
                onMin={(v) => setNum("yearMin", v)}
                onMax={(v) => setNum("yearMax", v)}
              />
              <RangeInputs
                label="BPM"
                min={filter.bpmMin}
                max={filter.bpmMax}
                bounds={[60, 200]}
                onMin={(v) => setNum("bpmMin", v)}
                onMax={(v) => setNum("bpmMax", v)}
              />
            </div>

            {count > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setFilter((f) => ({ ...songFilterSchema.parse({}), q: f.q, sort: f.sort }))
                }
              >
                <X aria-hidden /> Clear filters
              </Button>
            )}
          </div>
        )}
      </div>

      <div
        aria-live="polite"
        className="mt-2 flex h-6 items-center gap-2 text-sm text-muted-foreground"
      >
        {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {error ? (
          <span className="text-destructive">{error}</span>
        ) : result ? (
          <span>
            {result.total} {result.total === 1 ? "song" : "songs"}
          </span>
        ) : null}
      </div>

      <div className={cn("mt-2 transition-opacity", loading && "opacity-60")}>
        {result && result.songs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            No songs match. Try removing a filter.
          </p>
        ) : result ? (
          <SongTable songs={result.songs} label="Search results" />
        ) : null}
      </div>

      {result?.nextOffset != null && (
        <div className="mt-6 flex justify-center">
          <Button variant="outline" onClick={loadMore} disabled={loading}>
            Load more
          </Button>
        </div>
      )}
    </section>
  );
}

function FilterLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-2 block text-xs font-semibold tracking-wider text-muted-foreground uppercase">
      {children}
    </span>
  );
}

function ChipGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Chip({
  active,
  color,
  onClick,
  children,
}: {
  active: boolean;
  color?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      style={active && color ? { backgroundColor: color, borderColor: color } : undefined}
      className={cn(
        "rounded-full border border-border px-3 py-1.5 text-xs font-medium transition-colors",
        active ? "border-neon-pink bg-neon-pink text-ink" : "hover:border-foreground/40",
      )}
    >
      {children}
    </button>
  );
}

function RangeInputs({
  label,
  min,
  max,
  bounds,
  onMin,
  onMax,
}: {
  label: string;
  min: number | undefined;
  max: number | undefined;
  bounds: [number, number];
  onMin: (v: string) => void;
  onMax: (v: string) => void;
}) {
  const cls = "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm tabular-nums";
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </legend>
      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          aria-label={`${label} from`}
          placeholder={String(bounds[0])}
          min={bounds[0]}
          max={bounds[1]}
          value={min ?? ""}
          onChange={(e) => onMin(e.target.value)}
          className={cls}
        />
        <span aria-hidden className="text-muted-foreground">
          –
        </span>
        <input
          type="number"
          inputMode="numeric"
          aria-label={`${label} to`}
          placeholder={String(bounds[1])}
          min={bounds[0]}
          max={bounds[1]}
          value={max ?? ""}
          onChange={(e) => onMax(e.target.value)}
          className={cls}
        />
      </div>
    </fieldset>
  );
}
