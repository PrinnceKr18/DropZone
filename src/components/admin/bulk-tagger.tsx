"use client";

import { useState } from "react";
import { Loader2, Minus, Plus } from "lucide-react";

import { bulkTagAction } from "@/app/actions/admin/catalog";
import { Button } from "@/components/ui/button";
import { SONG_TAGS } from "@/lib/admin/schemas";
import { MOODS, MOOD_LABELS, SONG_TAG_LABELS } from "@/lib/music/constants";
import { cn } from "@/lib/utils";
import { inputClass, useAdminSubmit } from "./form-kit";
import type { GenreNode } from "./pickers";

export type BulkSong = {
  id: string;
  title: string;
  artists: string;
  year: number;
  genres: string[];
  moods: string[];
};
type Kind = "genre" | "occasion" | "mood" | "tag";

export function BulkTagger({
  songs,
  genreTree,
  occasions,
}: {
  songs: BulkSong[];
  genreTree: GenreNode[];
  occasions: { id: string; name: string }[];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [kind, setKind] = useState<Kind>("genre");
  const [value, setValue] = useState("");
  const { run, pending, message } = useAdminSubmit();
  const allOn = songs.length > 0 && songs.every((s) => selected.has(s.id));

  const valueOptions: { value: string; label: string }[] =
    kind === "genre"
      ? genreTree.flatMap((p) => [
          { value: p.id, label: p.name },
          ...p.children.map((c) => ({ value: c.id, label: `  ${p.name} › ${c.name}` })),
        ])
      : kind === "occasion"
        ? occasions.map((o) => ({ value: o.id, label: o.name }))
        : kind === "mood"
          ? MOODS.map((m) => ({ value: m, label: MOOD_LABELS[m] }))
          : SONG_TAGS.map((t) => ({ value: t, label: SONG_TAG_LABELS[t] }));

  const apply = (action: "add" | "remove") =>
    run(() => bulkTagAction({ kind, value, action, songIds: [...selected] }), {
      okMessage: (d) =>
        `${action === "add" ? "Added to" : "Removed from"} ${d.changed} song(s)${d.changed < selected.size ? ` — the rest already ${action === "add" ? "had" : "didn't have"} it` : ""}`,
    });

  return (
    <div className="space-y-4">
      <div className="sticky top-16 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background/95 p-3 backdrop-blur">
        <span className="text-sm font-semibold">{selected.size} selected</span>
        <select
          aria-label="What to change"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as Kind);
            setValue("");
          }}
          className={cn(inputClass, "w-36")}
        >
          <option value="genre">Genre</option>
          <option value="occasion">Occasion</option>
          <option value="mood">Mood</option>
          <option value="tag">Badge</option>
        </select>
        <select
          aria-label="Value"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={cn(inputClass, "w-64")}
        >
          <option value="">Choose…</option>
          {valueOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <Button
          type="button"
          size="sm"
          disabled={pending || !value || selected.size === 0}
          onClick={() => apply("add")}
        >
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />} Add
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending || !value || selected.size === 0}
          onClick={() => apply("remove")}
        >
          <Minus aria-hidden /> Remove
        </Button>
        <p
          role="status"
          aria-live="polite"
          className={cn(
            "text-sm",
            message?.kind === "error" ? "text-destructive" : "text-neon-cyan",
          )}
        >
          {message?.text}
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-left text-sm">
          <thead className="text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-2">
                <input
                  type="checkbox"
                  aria-label="Select all shown songs"
                  checked={allOn}
                  onChange={() => setSelected(allOn ? new Set() : new Set(songs.map((s) => s.id)))}
                />
              </th>
              <th className="px-3 py-2 font-medium">Song</th>
              <th className="px-3 py-2 font-medium">Year</th>
              <th className="px-3 py-2 font-medium">Genres</th>
              <th className="px-3 py-2 font-medium">Moods</th>
            </tr>
          </thead>
          <tbody>
            {songs.map((s) => (
              <tr
                key={s.id}
                className={cn("border-t border-border", selected.has(s.id) && "bg-accent/10")}
              >
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    aria-label={`Select ${s.title}`}
                    checked={selected.has(s.id)}
                    onChange={() =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (next.has(s.id)) next.delete(s.id);
                        else next.add(s.id);
                        return next;
                      })
                    }
                  />
                </td>
                <td className="px-3 py-2">
                  {s.title} <span className="text-muted-foreground">· {s.artists}</span>
                </td>
                <td className="px-3 py-2">{s.year}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {s.genres.join(", ") || "—"}
                </td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {s.moods.join(", ") || "—"}
                </td>
              </tr>
            ))}
            {songs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                  No songs match the filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
