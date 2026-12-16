"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Loader2, Plus, Search, X } from "lucide-react";

import { deleteListAction, saveListAction, saveListSongsAction } from "@/app/actions/admin/catalog";
import { Button } from "@/components/ui/button";
import { slugify } from "@/lib/admin/parse";
import { cn, formatDuration } from "@/lib/utils";
import {
  Field,
  SaveBar,
  Section,
  errProps,
  inputClass,
  textareaClass,
  useAdminSubmit,
} from "./form-kit";

export type SetSong = {
  id: string;
  title: string;
  artists: string;
  bpm: number;
  durationSec: number;
  hasVideo: boolean;
};
type SetMeta = { title: string; slug: string; intro: string; coverImage: string };

export function SetMetaForm({ set }: { set: (SetMeta & { id: string }) | null }) {
  const router = useRouter();
  const [m, setM] = useState<SetMeta>(set ?? { title: "", slug: "", intro: "", coverImage: "" });
  const [slugTouched, setSlugTouched] = useState(Boolean(set));
  const { run, pending, errors, message } = useAdminSubmit();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveListAction({ id: set?.id ?? null, list: m }), {
          onOk: (d) => !set && router.replace(`/admin/sets/${d.id}`),
        });
      }}
    >
      <Section title="Set details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="title" error={errors.title}>
            <input
              {...errProps("title", errors.title)}
              required
              value={m.title}
              onChange={(e) =>
                setM((p) => ({
                  ...p,
                  title: e.target.value,
                  slug: slugTouched ? p.slug : slugify(e.target.value),
                }))
              }
              className={inputClass}
            />
          </Field>
          <Field
            label="URL slug"
            htmlFor="slug"
            error={errors.slug}
            hint={`/songs/${m.slug || "…"}`}
          >
            <input
              {...errProps("slug", errors.slug)}
              required
              value={m.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setM((p) => ({ ...p, slug: e.target.value }));
              }}
              className={inputClass}
            />
          </Field>
          <Field
            label="Cover image URL (optional)"
            htmlFor="cover"
            error={errors.coverImage}
            className="sm:col-span-2"
          >
            <input
              {...errProps("cover", errors.coverImage)}
              value={m.coverImage}
              onChange={(e) => setM((p) => ({ ...p, coverImage: e.target.value }))}
              className={inputClass}
            />
          </Field>
        </div>
        <Field
          label="Intro"
          htmlFor="intro"
          error={errors.intro}
          hint="1–3 sentences shown on the set page (and used for SEO)"
        >
          <textarea
            {...errProps("intro", errors.intro)}
            value={m.intro}
            onChange={(e) => setM((p) => ({ ...p, intro: e.target.value }))}
            maxLength={1000}
            className={textareaClass}
          />
        </Field>
      </Section>
      <SaveBar
        pending={pending}
        message={message}
        saveLabel={set ? "Save details" : "Create set"}
        onDelete={
          set
            ? () =>
                confirm(`Delete the set “${set.title}”? Songs stay in the catalogue.`) &&
                run(() => deleteListAction({ id: set.id }), {
                  onOk: () => router.replace("/admin/sets"),
                  okMessage: "Deleted",
                })
            : undefined
        }
      />
    </form>
  );
}

/** Drag-and-drop (or arrow-button) ordering of a set's songs, plus add/remove via search. */
export function SetSongsEditor({ listId, initial }: { listId: string; initial: SetSong[] }) {
  const [songs, setSongs] = useState(initial);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const { run, pending, message } = useAdminSubmit();

  const update = (next: SetSong[]) => {
    setSongs(next);
    setDirty(true);
  };
  const moveTo = (from: number, to: number) => {
    if (from === to || to < 0 || to >= songs.length) return;
    const next = [...songs];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    update(next);
  };
  const total = songs.reduce((t, s) => t + s.durationSec, 0);

  return (
    <Section title={`Songs (${songs.length}) · ${formatDuration(total)}`}>
      <p className="text-sm text-muted-foreground">
        Drag rows to reorder, or use the arrows. The order here is the “Listed” order on the site.
      </p>
      <ol className="space-y-1" aria-label="Songs in this set">
        {songs.map((s, i) => (
          <li
            key={s.id}
            draggable
            onDragStart={(e) => {
              setDragIndex(i);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setOverIndex(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null) moveTo(dragIndex, i);
              setDragIndex(null);
              setOverIndex(null);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
            className={cn(
              "flex items-center gap-2 rounded-lg border border-transparent bg-secondary/50 px-2 py-1.5 text-sm",
              dragIndex === i && "opacity-40",
              overIndex === i && dragIndex !== i && "border-accent",
            )}
          >
            <GripVertical className="size-4 cursor-grab text-muted-foreground" aria-hidden />
            <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">
              {i + 1}
            </span>
            <span className="min-w-0 flex-1 truncate">
              {s.title} <span className="text-muted-foreground">· {s.artists}</span>
              {!s.hasVideo && <span className="ml-2 text-xs text-destructive">no video</span>}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">{s.bpm} BPM</span>
            <button
              type="button"
              onClick={() => moveTo(i, i - 1)}
              disabled={i === 0}
              aria-label={`Move ${s.title} up`}
              className="disabled:opacity-30"
            >
              <ArrowUp className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => moveTo(i, i + 1)}
              disabled={i === songs.length - 1}
              aria-label={`Move ${s.title} down`}
              className="disabled:opacity-30"
            >
              <ArrowDown className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => update(songs.filter((x) => x.id !== s.id))}
              aria-label={`Remove ${s.title} from the set`}
            >
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ol>
      <AddSongSearch
        exclude={new Set(songs.map((s) => s.id))}
        onAdd={(s) => update([...songs, s])}
      />
      <div className="flex items-center gap-3">
        <Button
          type="button"
          disabled={pending || !dirty}
          onClick={() =>
            run(() => saveListSongsAction({ listId, songIds: songs.map((s) => s.id) }), {
              okMessage: (d) => `Saved order of ${d.count} songs`,
              onOk: () => setDirty(false),
            })
          }
        >
          {pending && <Loader2 className="animate-spin" aria-hidden />} Save order
        </Button>
        <p
          role="status"
          aria-live="polite"
          className={cn(
            "text-sm",
            message?.kind === "error" ? "text-destructive" : "text-neon-cyan",
          )}
        >
          {dirty && !pending ? "Unsaved changes" : message?.text}
        </p>
      </div>
    </Section>
  );
}

type ApiSong = {
  id: string;
  title: string;
  bpm: number;
  durationSec: number;
  youtubeId: string | null;
  artists: { name: string }[];
};

function AddSongSearch({ exclude, onAdd }: { exclude: Set<string>; onAdd: (s: SetSong) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ApiSong[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return setResults([]);
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/songs?${new URLSearchParams({ q: q.trim(), limit: "10" })}`, {
        signal: ctrl.signal,
      })
        .then((r) => (r.ok ? r.json() : { songs: [] }))
        .then((d: { songs: ApiSong[] }) => setResults(d.songs))
        .catch(() => undefined);
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);
  const shown = results.filter((r) => !exclude.has(r.id));
  return (
    <div>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Add a song: search title, artist, movie"
          aria-label="Search songs to add"
          className={cn(inputClass, "pl-9")}
        />
      </div>
      {shown.length > 0 && (
        <ul className="mt-1 rounded-lg border border-border bg-card">
          {shown.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-secondary"
                onClick={() =>
                  onAdd({
                    id: s.id,
                    title: s.title,
                    artists: s.artists.map((a) => a.name).join(", "),
                    bpm: s.bpm,
                    durationSec: s.durationSec,
                    hasVideo: Boolean(s.youtubeId),
                  })
                }
              >
                <Plus className="size-4" aria-hidden /> {s.title}
                <span className="text-muted-foreground">
                  · {s.artists.map((a) => a.name).join(", ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
