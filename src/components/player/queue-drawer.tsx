"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { Equalizer } from "@/components/home/equalizer";
import { SongThumb } from "@/components/songs/song-thumb";
import { ORDER_MODE_LABELS, ORDER_MODES, type OrderMode } from "@/lib/player/ordering";
import { MAX_FADE_SEC } from "@/lib/player/transition";
import { cn, formatDuration } from "@/lib/utils";
import { usePlayer } from "@/stores/player";

/**
 * Queue + player settings. Its bottom edge stops above the video stage so nothing is
 * ever drawn over the YouTube player (policy).
 */
export function QueueDrawer() {
  const open = usePlayer((s) => s.queueOpen);
  const setOpen = usePlayer((s) => s.setQueueOpen);
  const spot = usePlayer((s) => s.stageSpot);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          ref={panelRef}
          tabIndex={-1}
          aria-label="Queue and settings"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.2 }}
          className={cn(
            "fixed right-2 left-2 z-50 flex flex-col overflow-hidden rounded-xl border border-border bg-card/98 shadow-2xl backdrop-blur-md outline-none md:left-auto md:w-96",
            spot === "dock"
              ? "top-2 bottom-[calc(var(--mobile-nav-h)+var(--player-h)+env(safe-area-inset-bottom)+216px)] md:top-16 md:bottom-[calc(var(--player-h)+216px+1rem)]"
              : // party mode: the stage is at the top centre, so the drawer lives below it
                "top-[calc(4.5rem+max(200px,min(52vw,52vh)))] bottom-2",
          )}
        >
          <header className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-2xl">Up next</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close queue"
              className="grid size-9 place-items-center rounded-full hover:bg-secondary"
            >
              <X className="size-5" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto">
            <Settings />
            <QueueList />
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function Settings() {
  const fadeSec = usePlayer((s) => s.fadeSec);
  const hookOnly = usePlayer((s) => s.hookOnly);
  const shuffle = usePlayer((s) => s.shuffle);
  const orderMode = usePlayer((s) => s.orderMode);
  const a = usePlayer.getState();

  return (
    <section aria-label="Player settings" className="space-y-4 border-b border-border p-4 text-sm">
      <label className="block">
        <span className="flex justify-between">
          <span>Transition fade</span>
          <span className="text-muted-foreground tabular-nums">{fadeSec}s</span>
        </span>
        <input
          type="range"
          min={0}
          max={MAX_FADE_SEC}
          step={1}
          value={fadeSec}
          onChange={(e) => a.setFadeSec(Number(e.target.value))}
          className="mt-2 w-full accent-neon-pink"
        />
      </label>
      <label className="block">
        <span>Set order</span>
        <select
          value={shuffle ? "shuffle" : orderMode}
          onChange={(e) =>
            e.target.value === "shuffle"
              ? !shuffle && a.toggleShuffle()
              : a.setOrderMode(e.target.value as OrderMode)
          }
          className="mt-2 h-10 w-full rounded-lg border border-input bg-background px-3"
        >
          {ORDER_MODES.map((m) => (
            <option key={m} value={m}>
              {ORDER_MODE_LABELS[m]}
            </option>
          ))}
          <option value="shuffle">Shuffle</option>
        </select>
      </label>
      <Toggle
        label="Hook-only mode"
        hint="Play just the hook of each song, then move on"
        checked={hookOnly}
        onChange={a.toggleHookOnly}
      />
    </section>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative h-6 w-10 shrink-0 rounded-full bg-secondary transition-colors peer-checked:bg-neon-pink peer-focus-visible:outline-2 peer-focus-visible:outline-ring after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-foreground after:transition-transform peer-checked:after:translate-x-4"
      />
    </label>
  );
}

function QueueList() {
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const errors = usePlayer((s) => s.errors);
  const status = usePlayer((s) => s.status);
  const a = usePlayer.getState();

  return (
    <ol aria-label="Queue" className="p-2">
      {queue.map((song, i) => {
        const current = i === index;
        const played = i < index;
        return (
          <li
            key={song.id}
            aria-current={current ? "true" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg p-2",
              current && "bg-neon-pink/10",
              played && "opacity-50",
            )}
          >
            <button
              type="button"
              onClick={() => a.jumpTo(i)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
              aria-label={`Play ${song.title}`}
            >
              <span className="w-5 text-right text-xs text-muted-foreground tabular-nums">
                {current && (status === "playing" || status === "fading") ? (
                  <Equalizer bars={3} className="h-3 text-neon-pink" />
                ) : (
                  i + 1
                )}
              </span>
              <SongThumb youtubeId={song.youtubeId} title={song.title} className="size-9" />
              <span className="min-w-0">
                <span
                  className={cn("block truncate text-sm font-medium", current && "text-neon-pink")}
                >
                  {song.title}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {errors[song.id] ??
                    `${song.artists.map((x) => x.name).join(", ")} · ${song.bpm} BPM · ${formatDuration(song.durationSec)}`}
                </span>
              </span>
            </button>
            {i > index && (
              <span className="flex shrink-0 opacity-100 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                <QueueButton
                  label={`Move ${song.title} up`}
                  disabled={i - 1 <= index}
                  onClick={() => a.move(i, i - 1)}
                >
                  <ChevronUp className="size-4" />
                </QueueButton>
                <QueueButton
                  label={`Move ${song.title} down`}
                  disabled={i + 1 >= queue.length}
                  onClick={() => a.move(i, i + 1)}
                >
                  <ChevronDown className="size-4" />
                </QueueButton>
                <QueueButton
                  label={`Remove ${song.title} from queue`}
                  onClick={() => a.removeAt(i)}
                >
                  <X className="size-4" />
                </QueueButton>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function QueueButton({
  label,
  children,
  ...props
}: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground disabled:opacity-30"
      {...props}
    >
      {children}
    </button>
  );
}
