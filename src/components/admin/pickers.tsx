"use client";

import { useId, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { inputClass } from "./form-kit";

export type Option = { id: string; name: string; hint?: string };

/** Ordered multi-select (first = main artist / headliner) with type-to-search. */
export function OrderedPicker({
  label,
  options,
  value,
  onChange,
  error,
  firstLabel,
}: {
  label: string;
  options: Option[];
  value: string[];
  onChange: (ids: string[]) => void;
  error?: string;
  firstLabel?: string;
}) {
  const [q, setQ] = useState("");
  const id = useId();
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const matches = q.trim()
    ? options
        .filter(
          (o) => !value.includes(o.id) && o.name.toLowerCase().includes(q.trim().toLowerCase()),
        )
        .slice(0, 8)
    : [];
  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d]!, next[i]!];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {value.length > 0 && (
        <ol className="space-y-1">
          {value.map((v, i) => (
            <li
              key={v}
              className="flex items-center gap-2 rounded-lg bg-secondary/60 px-3 py-1.5 text-sm"
            >
              <span className="flex-1">
                {byId.get(v)?.name ?? "(deleted)"}
                {i === 0 && firstLabel && (
                  <span className="ml-2 text-xs text-neon-cyan">{firstLabel}</span>
                )}
              </span>
              <button
                type="button"
                disabled={i === 0}
                onClick={() => move(i, -1)}
                aria-label={`Move ${byId.get(v)?.name} up`}
                className="disabled:opacity-30"
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                disabled={i === value.length - 1}
                onClick={() => move(i, 1)}
                aria-label={`Move ${byId.get(v)?.name} down`}
                className="disabled:opacity-30"
              >
                <ArrowDown className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x !== v))}
                aria-label={`Remove ${byId.get(v)?.name}`}
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ol>
      )}
      <input
        id={id}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Type to add…"
        aria-invalid={Boolean(error) || undefined}
        className={inputClass}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (matches[0]) {
              onChange([...value, matches[0].id]);
              setQ("");
            }
          }
        }}
      />
      {matches.length > 0 && (
        <ul className="rounded-lg border border-border bg-card">
          {matches.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                onClick={() => {
                  onChange([...value, o.id]);
                  setQ("");
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-secondary"
              >
                <Plus className="size-4" aria-hidden /> {o.name}
                {o.hint && <span className="text-xs text-muted-foreground">{o.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export type GenreNode = {
  id: string;
  name: string;
  color: string;
  children: { id: string; name: string }[];
};

/** Genre tag editor: parent genres with their sub-genres, filterable, as checkboxes. */
export function GenrePicker({
  tree,
  value,
  onChange,
  error,
}: {
  tree: GenreNode[];
  value: string[];
  onChange: (ids: string[]) => void;
  error?: string;
}) {
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const names = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of tree) {
      m.set(p.id, p.name);
      for (const c of p.children) m.set(c.id, c.name);
    }
    return m;
  }, [tree]);
  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  const visible = tree
    .map((p) => ({
      ...p,
      children: p.children.filter(
        (c) => !term || c.name.toLowerCase().includes(term) || p.name.toLowerCase().includes(term),
      ),
    }))
    .filter((p) => !term || p.name.toLowerCase().includes(term) || p.children.length);

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected genres">
          {value.map((id) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => toggle(id)}
                className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs text-accent-foreground"
                aria-label={`Remove ${names.get(id)}`}
              >
                {names.get(id) ?? "?"} <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter genres…"
        aria-label="Filter genres"
        className={inputClass}
      />
      <div className="max-h-72 space-y-3 overflow-y-auto rounded-lg border border-border p-3">
        {visible.map((p) => (
          <fieldset key={p.id}>
            <legend className="flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: p.color }} />
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={value.includes(p.id)}
                  onChange={() => toggle(p.id)}
                />{" "}
                {p.name}
              </label>
            </legend>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 pl-5">
              {p.children.map((c) => (
                <label
                  key={c.id}
                  className={cn(
                    "flex items-center gap-1.5 text-sm",
                    value.includes(c.id) && "text-accent",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={value.includes(c.id)}
                    onChange={() => toggle(c.id)}
                  />{" "}
                  {c.name}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {visible.length === 0 && (
          <p className="text-sm text-muted-foreground">No genre matches “{q}”.</p>
        )}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
