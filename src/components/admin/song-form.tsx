"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { AlertTriangle, Loader2, Wand2 } from "lucide-react";

import {
  deleteSongAction,
  lookupYouTubeAction,
  saveSongAction,
  type YouTubeLookup,
} from "@/app/actions/admin/songs";
import { Button } from "@/components/ui/button";
import { parseClock, parseYouTubeId } from "@/lib/admin/parse";
import type { SongForEdit, SongFormOptions } from "@/lib/admin/queries";
import { SONG_TAGS } from "@/lib/admin/schemas";
import {
  LANGUAGES,
  LANGUAGE_LABELS,
  MOODS,
  MOOD_LABELS,
  SONG_TAG_LABELS,
} from "@/lib/music/constants";
import { formatDuration } from "@/lib/utils";
import {
  ChipSelect,
  Field,
  SaveBar,
  Section,
  errProps,
  inputClass,
  useAdminSubmit,
} from "./form-kit";
import { HookSetter } from "./hook-setter";
import { GenrePicker, OrderedPicker } from "./pickers";

type SongState = Omit<SongForEdit, "id" | "counts">;

const EMPTY: SongState = {
  title: "",
  movie: "",
  year: new Date().getFullYear(),
  language: "HINDI",
  bpm: 120,
  energy: 7,
  durationSec: 210,
  hookStartSec: 0,
  hookEndSec: null,
  youtubeId: null,
  moods: [],
  tags: [],
  artistIds: [],
  genreIds: [],
  occasionIds: [],
};

/** m:ss input that stores seconds. Follows outside changes (hook setter, autofill). */
function ClockInput({
  id,
  value,
  onChange,
  error,
  allowEmpty,
}: {
  id: string;
  value: number | null;
  onChange: (v: number | null) => void;
  error?: string;
  allowEmpty?: boolean;
}) {
  const fmt = (v: number | null) => (v === null || Number.isNaN(v) ? "" : formatDuration(v));
  const [text, setText] = useState(fmt(value));
  const typed = useRef(text);
  useEffect(() => {
    const current = typed.current.trim() === "" ? null : parseClock(typed.current);
    if (current !== value) {
      typed.current = fmt(value);
      setText(typed.current);
    }
  }, [value]);
  const bad = text.trim() !== "" && parseClock(text) === null;
  return (
    <input
      {...errProps(id, error || (bad ? "Use m:ss" : undefined))}
      value={text}
      inputMode="numeric"
      placeholder={allowEmpty ? "—" : "3:45"}
      className={inputClass}
      onChange={(e) => {
        const t = e.target.value;
        typed.current = t;
        setText(t);
        if (t.trim() === "") return onChange(allowEmpty ? null : NaN);
        const v = parseClock(t);
        if (v !== null) onChange(v);
      }}
    />
  );
}

export function SongForm({
  song,
  options,
}: {
  song: SongForEdit | null;
  options: SongFormOptions;
}) {
  const router = useRouter();
  const [s, setS] = useState<SongState>(song ?? EMPTY);
  const [ytInput, setYtInput] = useState(song?.youtubeId ?? "");
  const [lookup, setLookup] = useState<YouTubeLookup | null>(null);
  const [lookupMsg, setLookupMsg] = useState<string | null>(null);
  const [looking, startLookup] = useTransition();
  const { run, pending, errors, message } = useAdminSubmit();
  const set = <K extends keyof SongState>(k: K, v: SongState[K]) => setS((p) => ({ ...p, [k]: v }));
  const num = (v: string) => (v === "" ? NaN : Number(v));

  function autofill() {
    setLookupMsg(null);
    startLookup(async () => {
      const r = await lookupYouTubeAction({ url: ytInput, songId: song?.id ?? null });
      if (!r.ok) {
        // still accept a recognised id even when the API isn't configured
        const id = parseYouTubeId(ytInput);
        if (id) set("youtubeId", id);
        return setLookupMsg(r.error);
      }
      const v = r.data;
      setLookup(v);
      setYtInput(v.id);
      setS((p) => ({
        ...p,
        youtubeId: v.id,
        title: p.title || v.title.replace(/\s*[|(\[].*$/, "").trim(),
        year: song ? p.year : v.publishedYear,
        durationSec: v.durationSec ?? p.durationSec,
      }));
    });
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveSongAction({ id: song?.id ?? null, song: s }), {
          okMessage: song ? "Saved" : "Created",
          onOk: (d) => !song && router.replace(`/admin/songs/${d.id}`),
        });
      }}
    >
      <Section title="Official video">
        <div className="flex flex-wrap items-end gap-2">
          <Field
            label="YouTube link or id"
            htmlFor="yt"
            error={errors.youtubeId}
            className="min-w-64 flex-1"
          >
            <input
              {...errProps("yt", errors.youtubeId)}
              value={ytInput}
              onChange={(e) => {
                setYtInput(e.target.value);
                const id = parseYouTubeId(e.target.value);
                set("youtubeId", e.target.value.trim() === "" ? null : id);
              }}
              placeholder="https://www.youtube.com/watch?v=…"
              className={inputClass}
            />
          </Field>
          <Button
            type="button"
            variant="outline"
            onClick={autofill}
            disabled={looking || !ytInput.trim()}
          >
            {looking ? <Loader2 className="animate-spin" aria-hidden /> : <Wand2 aria-hidden />}{" "}
            Autofill from YouTube
          </Button>
        </div>
        {ytInput.trim() && !s.youtubeId && (
          <p className="text-xs text-destructive">Not a YouTube link or id yet.</p>
        )}
        {lookupMsg && (
          <p className="text-sm text-muted-foreground" role="status">
            {lookupMsg}
          </p>
        )}
        {lookup && (
          <div className="flex gap-3 rounded-xl border border-border p-3 text-sm">
            <Image
              src={lookup.thumbnail}
              alt=""
              width={120}
              height={90}
              className="rounded-md object-cover"
            />
            <div className="space-y-1">
              <p className="font-semibold">{lookup.title}</p>
              <p>
                Channel: <strong>{lookup.channelTitle}</strong> · {lookup.publishedYear} ·{" "}
                {lookup.durationSec !== null ? formatDuration(lookup.durationSec) : "?"}
              </p>
              <p className="text-xs text-muted-foreground">
                Only use the official upload (label or artist channel) — re-uploads get taken down.
              </p>
              {!lookup.embeddable && (
                <p className="flex items-center gap-1 text-destructive">
                  <AlertTriangle className="size-4" aria-hidden /> Embedding is disabled for this
                  video — it won&apos;t play on DROPZONE.
                </p>
              )}
              {lookup.privacyStatus !== "public" && (
                <p className="text-destructive">This video is {lookup.privacyStatus}.</p>
              )}
              {lookup.usedBy && (
                <p className="text-destructive">Already used by “{lookup.usedBy.title}”.</p>
              )}
            </div>
          </div>
        )}
        {s.youtubeId && (
          <HookSetter
            youtubeId={s.youtubeId}
            hookStartSec={s.hookStartSec}
            hookEndSec={s.hookEndSec}
            onChange={(p) => setS((prev) => ({ ...prev, ...p }))}
          />
        )}
      </Section>

      <Section title="Details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="title" error={errors.title}>
            <input
              {...errProps("title", errors.title)}
              value={s.title}
              onChange={(e) => set("title", e.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <Field
            label="Movie / album"
            htmlFor="movie"
            error={errors.movie}
            hint="Leave empty for non-film songs"
          >
            <input
              {...errProps("movie", errors.movie)}
              value={s.movie}
              onChange={(e) => set("movie", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Year" htmlFor="year" error={errors.year}>
            <input
              {...errProps("year", errors.year)}
              type="number"
              value={Number.isNaN(s.year) ? "" : s.year}
              onChange={(e) => set("year", num(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Language" htmlFor="language" error={errors.language}>
            <select
              {...errProps("language", errors.language)}
              value={s.language}
              onChange={(e) => set("language", e.target.value as SongState["language"])}
              className={inputClass}
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_LABELS[l]}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="BPM"
            htmlFor="bpm"
            error={errors.bpm}
            hint="Used for smart ordering and the visualiser"
          >
            <input
              {...errProps("bpm", errors.bpm)}
              type="number"
              value={Number.isNaN(s.bpm) ? "" : s.bpm}
              onChange={(e) => set("bpm", num(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label={`Energy: ${s.energy}/10`} htmlFor="energy" error={errors.energy}>
            <input
              id="energy"
              type="range"
              min={1}
              max={10}
              value={s.energy}
              onChange={(e) => set("energy", Number(e.target.value))}
              className="w-full accent-[var(--color-neon-pink)]"
            />
          </Field>
          <Field label="Duration (m:ss)" htmlFor="duration" error={errors.durationSec}>
            <ClockInput
              id="duration"
              value={s.durationSec}
              error={errors.durationSec}
              onChange={(v) => set("durationSec", v ?? NaN)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hook start" htmlFor="hookStart" error={errors.hookStartSec}>
              <ClockInput
                id="hookStart"
                value={s.hookStartSec}
                error={errors.hookStartSec}
                onChange={(v) => set("hookStartSec", v ?? NaN)}
              />
            </Field>
            <Field label="Hook end" htmlFor="hookEnd" error={errors.hookEndSec}>
              <ClockInput
                id="hookEnd"
                value={s.hookEndSec}
                allowEmpty
                error={errors.hookEndSec}
                onChange={(v) => set("hookEndSec", v)}
              />
            </Field>
          </div>
        </div>
        <OrderedPicker
          label="Artists"
          options={options.artists}
          value={s.artistIds}
          onChange={(v) => set("artistIds", v)}
          error={errors.artistIds}
          firstLabel="main artist"
        />
      </Section>

      <Section title="Tags">
        <Field label="Moods">
          <ChipSelect
            label="Moods"
            options={MOODS.map((m) => ({ value: m, label: MOOD_LABELS[m] }))}
            value={s.moods}
            onChange={(v) => set("moods", v)}
          />
        </Field>
        <Field label="Badges">
          <ChipSelect
            label="Badges"
            options={SONG_TAGS.map((t) => ({ value: t, label: SONG_TAG_LABELS[t] }))}
            value={s.tags}
            onChange={(v) => set("tags", v)}
          />
        </Field>
        <Field label="Occasions">
          <ChipSelect
            label="Occasions"
            options={options.occasions.map((o) => ({ value: o.id, label: o.name }))}
            value={s.occasionIds}
            onChange={(v) => set("occasionIds", v)}
          />
        </Field>
        <Field label="Genres" error={errors.genreIds}>
          <GenrePicker
            tree={options.genreTree}
            value={s.genreIds}
            onChange={(v) => set("genreIds", v)}
          />
        </Field>
      </Section>

      {song && (
        <p className="text-sm text-muted-foreground">
          In {song.counts.lists} set(s) · {song.counts.plays} plays · {song.counts.likes} likes
        </p>
      )}
      <SaveBar
        pending={pending}
        message={message}
        saveLabel={song ? "Save song" : "Create song"}
        onDelete={
          song
            ? () => {
                if (
                  confirm(
                    `Delete “${song.title}”? It will be removed from every set, like and room.`,
                  )
                )
                  run(() => deleteSongAction({ id: song.id }), {
                    onOk: () => router.replace("/admin/songs"),
                    okMessage: "Deleted",
                  });
              }
            : undefined
        }
      />
    </form>
  );
}
