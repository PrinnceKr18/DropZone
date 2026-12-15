"use client";

import Link from "next/link";
import { Heart, ListPlus, Play } from "lucide-react";

import { Equalizer } from "@/components/home/equalizer";
import { Badge } from "@/components/ui/badge";
import { MOOD_LABELS, SONG_TAG_LABELS } from "@/lib/music/constants";
import type { SongRowData } from "@/lib/music/types";
import { cn, formatDuration } from "@/lib/utils";
import { useCurrentSongId, usePlayer } from "@/stores/player";
import { SongThumb } from "./song-thumb";

const tagVariant = { NEW: "new", OG: "og", TRENDING: "trending" } as const;

type Props = {
  songs: SongRowData[];
  /** when set, clicking a row plays the whole list from that row (set mode) */
  asSet?: boolean;
  startNumber?: number;
  label: string;
  /** where this list lives — shown by the player and used by party mode */
  source?: { slug: string; title: string };
};

export function SongTable({ songs, asSet = false, startNumber = 1, label, source }: Props) {
  const currentId = useCurrentSongId();
  const playSet = usePlayer((s) => s.playSet);
  const playNow = usePlayer((s) => s.playNow);
  const enqueue = usePlayer((s) => s.enqueue);

  return (
    <div role="table" aria-label={label} className="text-sm">
      <div
        role="row"
        className="hidden grid-cols-[2.5rem_3rem_minmax(0,1fr)_4rem_7rem_3.5rem_3.5rem_7.5rem] items-center gap-3 border-b border-border px-2 pb-2 text-xs tracking-wider text-muted-foreground uppercase md:grid"
      >
        <span role="columnheader" className="text-right">
          #
        </span>
        <span role="columnheader" aria-label="Artwork" />
        <span role="columnheader">Title</span>
        <span role="columnheader">Year</span>
        <span role="columnheader">Mood</span>
        <span role="columnheader">BPM</span>
        <span role="columnheader">Time</span>
        <span role="columnheader" className="sr-only">
          Actions
        </span>
      </div>

      {songs.map((song, i) => {
        const playing = song.id === currentId;
        const canPlay = song.youtubeId != null;
        const mood = song.moods[0];
        return (
          <div
            role="row"
            key={song.id}
            aria-current={playing ? "true" : undefined}
            className={cn(
              "group grid grid-cols-[1.75rem_2.75rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-secondary/70 md:grid-cols-[2.5rem_3rem_minmax(0,1fr)_4rem_7rem_3.5rem_3.5rem_7.5rem]",
              playing && "bg-neon-pink/10",
            )}
          >
            <span
              role="cell"
              className="text-right font-mono text-xs text-muted-foreground tabular-nums"
            >
              {playing ? <Equalizer bars={3} className="h-3 text-neon-pink" /> : startNumber + i}
            </span>
            <span role="cell">
              <SongThumb youtubeId={song.youtubeId} title={song.title} />
            </span>
            <span role="cell" className="min-w-0">
              <span className={cn("block truncate font-semibold", playing && "text-neon-pink")}>
                {song.title}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {song.artists.map((a, ai) => (
                  <span key={a.slug}>
                    {ai > 0 && ", "}
                    <Link
                      href={`/artist/${a.slug}`}
                      className="hover:text-foreground hover:underline"
                    >
                      {a.name}
                    </Link>
                  </span>
                ))}
                {song.movie && <span className="hidden sm:inline"> · {song.movie}</span>}
                <span className="md:hidden">
                  {" "}
                  · {song.year} · {song.bpm} BPM
                </span>
              </span>
              {song.tags.length > 0 && (
                <span className="mt-1 flex gap-1">
                  {song.tags.map((t) => (
                    <Badge key={t} variant={tagVariant[t]}>
                      {SONG_TAG_LABELS[t]}
                    </Badge>
                  ))}
                </span>
              )}
            </span>
            <span role="cell" className="hidden tabular-nums md:block">
              {song.year}
            </span>
            <span role="cell" className="hidden truncate text-muted-foreground md:block">
              {mood ? MOOD_LABELS[mood] : "—"}
            </span>
            <span role="cell" className="hidden tabular-nums md:block">
              {song.bpm}
            </span>
            <span role="cell" className="hidden text-muted-foreground tabular-nums md:block">
              {formatDuration(song.durationSec)}
            </span>
            <span role="cell" className="flex items-center justify-end gap-0.5">
              <IconButton
                label={
                  canPlay ? `Play ${song.title}` : `${song.title} — no official video linked yet`
                }
                disabled={!canPlay}
                onClick={() =>
                  asSet ? playSet(songs, { startId: song.id, source }) : playNow(song)
                }
              >
                <Play className="size-4 fill-current" />
              </IconButton>
              <IconButton
                label={`Add ${song.title} to queue`}
                disabled={!canPlay}
                onClick={() => enqueue(song)}
                className="hidden sm:grid"
              >
                <ListPlus className="size-4" />
              </IconButton>
              {/* Likes need an account — wired up in Phase 5 (Auth) */}
              <IconButton
                label={`Like ${song.title} (sign-in coming soon)`}
                disabled
                className="hidden sm:grid"
              >
                <Heart className="size-4" />
              </IconButton>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function IconButton({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-neon-pink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
