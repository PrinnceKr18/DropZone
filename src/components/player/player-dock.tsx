"use client";

import Link from "next/link";
import {
  ArrowLeftRight,
  ListMusic,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Scissors,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";

import { SongThumb } from "@/components/songs/song-thumb";
import { cn, formatDuration } from "@/lib/utils";
import { useCurrentSong, useHasQueue, usePlayer } from "@/stores/player";
import { QueueDrawer } from "./queue-drawer";
import { usePlayerShortcuts } from "./use-player-shortcuts";

export function PlayerDock() {
  const hasQueue = useHasQueue();
  const spot = usePlayer((s) => s.stageSpot);
  usePlayerShortcuts();

  if (!hasQueue) return null;
  return (
    <>
      {spot === "dock" && <Dock />}
      <QueueDrawer />
    </>
  );
}

function Dock() {
  const song = useCurrentSong();
  const status = usePlayer((s) => s.status);
  const index = usePlayer((s) => s.index);
  const total = usePlayer((s) => s.queue.length);
  const shuffle = usePlayer((s) => s.shuffle);
  const hookOnly = usePlayer((s) => s.hookOnly);
  const queueOpen = usePlayer((s) => s.queueOpen);
  const a = usePlayer.getState();
  if (!song) return null;

  const isPlaying = status === "playing" || status === "fading";

  return (
    <div
      role="region"
      aria-label="Player"
      className="fixed inset-x-0 bottom-[calc(var(--mobile-nav-h)+env(safe-area-inset-bottom))] z-[45] h-[var(--player-h)] border-t border-border/60 bg-card/95 backdrop-blur-md md:bottom-0"
    >
      <SeekBar song={song} />
      <div className="mx-auto flex h-full max-w-6xl items-center gap-3 px-3 pt-1 md:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <SongThumb youtubeId={song.youtubeId} title={song.title} className="size-11" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{song.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {song.artists.map((x) => x.name).join(", ")}
              <span className="hidden sm:inline">
                {" "}
                · {index + 1}/{total}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <DockButton label="Previous" onClick={a.prev} className="hidden sm:grid">
            <SkipBack className="size-5 fill-current" />
          </DockButton>
          <button
            type="button"
            onClick={a.togglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="grid size-11 place-items-center rounded-full bg-foreground text-background transition-transform active:scale-95"
          >
            {status === "loading" ? (
              <Loader2 className="size-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="size-5 fill-current" />
            ) : (
              <Play className="size-5 translate-x-px fill-current" />
            )}
          </button>
          <DockButton label="Next" onClick={a.next} disabled={index + 1 >= total}>
            <SkipForward className="size-5 fill-current" />
          </DockButton>
        </div>

        <div className="hidden flex-1 items-center justify-end gap-1 md:flex">
          <DockButton label="Shuffle" pressed={shuffle} onClick={a.toggleShuffle}>
            <Shuffle className="size-4" />
          </DockButton>
          <DockButton label="Hook-only mode" pressed={hookOnly} onClick={a.toggleHookOnly}>
            <Scissors className="size-4" />
          </DockButton>
          <VolumeControl />
          <DockButton label="Move video to the other side" onClick={a.flipStageSide}>
            <ArrowLeftRight className="size-4" />
          </DockButton>
          <Link
            href="/set/now"
            aria-label="Party mode (full screen)"
            title="Party mode"
            className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Maximize2 className="size-4" />
          </Link>
        </div>
        <DockButton
          label="Queue and settings"
          pressed={queueOpen}
          onClick={() => a.setQueueOpen(!queueOpen)}
        >
          <ListMusic className="size-5" />
        </DockButton>
      </div>
    </div>
  );
}

export function SeekBar({
  song,
  className,
}: {
  song: { hookStartSec: number; hookEndSec: number | null };
  className?: string;
}) {
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration);
  const seek = usePlayer((s) => s.seek);
  const max = Math.max(1, Math.floor(duration));
  const pct = (n: number) => `${Math.min(100, (n / max) * 100)}%`;

  return (
    <div className={cn("group absolute inset-x-0 -top-1.5 h-3", className)}>
      {/* hook window marker */}
      {song.hookEndSec != null && (
        <span
          aria-hidden
          className="absolute top-1/2 h-1 -translate-y-1/2 bg-neon-cyan/30"
          style={{ left: pct(song.hookStartSec), width: pct(song.hookEndSec - song.hookStartSec) }}
        />
      )}
      <span
        aria-hidden
        className="absolute top-1/2 left-0 h-1 -translate-y-1/2 bg-neon-pink"
        style={{ width: pct(position) }}
      />
      <input
        type="range"
        min={0}
        max={max}
        step={1}
        value={Math.min(max, Math.floor(position))}
        onChange={(e) => seek(Number(e.target.value))}
        aria-label="Seek"
        aria-valuetext={`${formatDuration(position)} of ${formatDuration(duration)}`}
        className="absolute inset-0 w-full cursor-pointer appearance-none bg-transparent opacity-0 focus-visible:opacity-100 [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-foreground"
      />
      <span className="pointer-events-none absolute -top-5 right-2 hidden text-[0.65rem] text-muted-foreground tabular-nums group-hover:block">
        {formatDuration(position)} / {formatDuration(duration)}
      </span>
    </div>
  );
}

function VolumeControl() {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const { setVolume, toggleMute } = usePlayer.getState();
  return (
    <div className="flex items-center gap-1">
      <DockButton label={muted ? "Unmute" : "Mute"} onClick={toggleMute}>
        {muted || volume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      </DockButton>
      <input
        type="range"
        min={0}
        max={100}
        value={muted ? 0 : volume}
        onChange={(e) => setVolume(Number(e.target.value))}
        aria-label="Volume"
        className="w-20 accent-neon-pink"
      />
    </div>
  );
}

export function DockButton({
  label,
  pressed,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { label: string; pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={cn(
        "grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-30",
        pressed && "text-neon-pink",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
