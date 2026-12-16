"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ListMusic,
  Maximize,
  Loader2,
  Minimize,
  PartyPopper,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";

import { startRoom } from "@/app/actions/rooms";
import { Button } from "@/components/ui/button";
import type { SongRowData } from "@/lib/music/types";
import { cn, formatDuration } from "@/lib/utils";
import { useHostRoom } from "@/stores/host-room";
import { useCurrentSong, usePlayer } from "@/stores/player";
import { SeekBar } from "./player-dock";

// only hosts who open a room pay for the room UI (QR, realtime, host actions)
const RoomHost = dynamic(() => import("@/components/rooms/room-host").then((m) => m.RoomHost), {
  ssr: false,
});

type Props = { set: { slug: string; title: string; songs: SongRowData[] } | null };

/** Two neon hues derived from the song id so every track gets its own colours. */
function hues(id: string | undefined): [number, number] {
  let h = 0;
  for (const c of id ?? "dropzone") h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [h % 360, (h % 360) + 140];
}

export function PartyMode({ set }: Props) {
  const router = useRouter();
  const song = useCurrentSong();
  const status = usePlayer((s) => s.status);
  const source = usePlayer((s) => s.source);
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const a = usePlayer.getState();
  const [isFullscreen, setFullscreen] = useState(false);
  const roomCode = useHostRoom((s) => s.code);
  const [showRoom, setShowRoom] = useState(true);
  const [startingRoom, setStartingRoom] = useState(false);

  useEffect(() => {
    void useHostRoom.persist.rehydrate();
  }, []);

  async function toggleRoom() {
    if (roomCode) return setShowRoom((v) => !v);
    setStartingRoom(true);
    const r = await startRoom({ title: set?.title ?? source?.title });
    setStartingRoom(false);
    if (r.ok) {
      useHostRoom.getState().setCode(r.data.code);
      setShowRoom(true);
    } else if (r.error === "unauthenticated") {
      router.push(`/signin?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
    }
  }

  // Move the (single, persistent) video stage into the big centre slot while mounted.
  useEffect(() => {
    usePlayer.getState().setStageSpot("party");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      usePlayer.getState().setStageSpot("dock");
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("fullscreenchange", onFs);
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, []);

  const toggleFullscreen = () =>
    document.fullscreenElement
      ? void document.exitFullscreen()
      : void document.documentElement.requestFullscreen?.().catch(() => undefined);

  const playing = status === "playing" || status === "fading";
  const thisSetLoaded = set ? source?.slug === set.slug && index >= 0 : index >= 0;
  const playableCount = set?.songs.filter((s) => s.youtubeId).length ?? 0;
  const [h1, h2] = hues(song?.id);
  const beat = `${(60 / (song?.bpm || 100)).toFixed(3)}s`;
  const upNext = queue.slice(index + 1, index + 4);

  return (
    <div
      className="fixed inset-0 z-[41] flex flex-col overflow-hidden bg-background"
      style={{ ["--beat" as string]: beat }}
    >
      {/* Visualiser: BPM-synced gradient blobs + blurred artwork, all BEHIND the video. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0">
        {song?.youtubeId && (
          <div
            className="absolute inset-0 scale-110 bg-cover bg-center opacity-30 blur-3xl"
            style={{
              backgroundImage: `url(https://i.ytimg.com/vi/${song.youtubeId}/hqdefault.jpg)`,
            }}
          />
        )}
        <div
          className={cn(
            "absolute -top-1/4 -left-1/4 size-[80vmax] animate-beat rounded-full opacity-60 blur-3xl",
            !playing && "[animation-play-state:paused]",
          )}
          style={{
            background: `radial-gradient(circle, hsl(${h1} 95% 58% / .55), transparent 60%)`,
          }}
        />
        <div
          className={cn(
            "absolute -right-1/4 -bottom-1/4 size-[80vmax] animate-beat rounded-full opacity-60 blur-3xl [animation-delay:calc(var(--beat)/2)]",
            !playing && "[animation-play-state:paused]",
          )}
          style={{
            background: `radial-gradient(circle, hsl(${h2} 95% 55% / .5), transparent 60%)`,
          }}
        />
        <div className="absolute inset-0 animate-gradient-pan bg-[linear-gradient(120deg,#ff2e8822,transparent_40%,#22d3ee22_70%,transparent)] bg-[length:200%_200%]" />
      </div>

      <header className="relative z-10 flex h-14 shrink-0 items-center gap-2 px-3">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/songs"))}
          aria-label="Exit party mode"
          className="grid size-10 place-items-center rounded-full bg-black/30 hover:bg-black/50"
        >
          <ArrowLeft className="size-5" />
        </button>
        <p className="min-w-0 flex-1 truncate font-display text-xl tracking-wider uppercase">
          {source?.title ?? set?.title ?? "Party mode"}
        </p>
        <button
          type="button"
          onClick={() => void toggleRoom()}
          disabled={startingRoom}
          aria-pressed={Boolean(roomCode) && showRoom}
          aria-label={
            roomCode ? (showRoom ? "Hide party room" : "Show party room") : "Start a party room"
          }
          title={roomCode ? "Party room requests" : "Let guests request songs with a QR code"}
          className={cn(
            "grid size-10 place-items-center rounded-full bg-black/30 hover:bg-black/50",
            roomCode && showRoom && "text-neon-pink",
          )}
        >
          {startingRoom ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <PartyPopper className="size-5" />
          )}
        </button>
        {thisSetLoaded && (
          <button
            type="button"
            onClick={() => a.setQueueOpen(!usePlayer.getState().queueOpen)}
            aria-label="Queue and settings"
            className="grid size-10 place-items-center rounded-full bg-black/30 hover:bg-black/50"
          >
            <ListMusic className="size-5" />
          </button>
        )}
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
          className="grid size-10 place-items-center rounded-full bg-black/30 hover:bg-black/50"
        >
          {isFullscreen ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
        </button>
      </header>

      {/* Reserved slot — the fixed video stage (z-60) sits exactly here. */}
      <div
        aria-hidden
        className="relative mx-auto mt-2 h-[max(200px,min(52vw,52vh))] w-full shrink-0"
      />

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col px-4 pt-4 pb-[env(safe-area-inset-bottom)]">
        {!thisSetLoaded ? (
          <StartCard set={set} playableCount={playableCount} />
        ) : song ? (
          <>
            <div className="text-center">
              <h1 className="truncate text-4xl leading-none md:text-6xl">{song.title}</h1>
              <p className="mt-2 truncate text-muted-foreground">
                {song.artists.map((x) => x.name).join(", ")} · {song.bpm} BPM
              </p>
            </div>

            <div className="relative mx-auto mt-5 h-3 w-full max-w-2xl">
              <SeekBar song={song} className="top-0" />
            </div>

            <div className="mt-4 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={a.prev}
                aria-label="Previous"
                className="grid size-12 place-items-center rounded-full hover:bg-white/10"
              >
                <SkipBack className="size-6 fill-current" />
              </button>
              <button
                type="button"
                onClick={a.togglePlay}
                aria-label={playing ? "Pause" : "Play"}
                className="grid size-16 place-items-center rounded-full bg-foreground text-background glow-pink active:scale-95"
              >
                {playing ? (
                  <Pause className="size-7 fill-current" />
                ) : (
                  <Play className="size-7 translate-x-0.5 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={a.next}
                aria-label="Next"
                disabled={index + 1 >= queue.length}
                className="grid size-12 place-items-center rounded-full hover:bg-white/10 disabled:opacity-30"
              >
                <SkipForward className="size-6 fill-current" />
              </button>
            </div>

            {roomCode && showRoom
              ? null
              : upNext.length > 0 && (
                  <section aria-labelledby="up-next" className="mt-6 min-h-0 overflow-y-auto">
                    <h2 id="up-next" className="text-sm tracking-widest text-neon-cyan">
                      Up next
                    </h2>
                    <ol className="mt-2 space-y-1">
                      {upNext.map((s, i) => (
                        <li key={s.id}>
                          <button
                            type="button"
                            onClick={() => a.jumpTo(index + 1 + i)}
                            className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-white/10"
                          >
                            <span className="w-4 text-xs text-muted-foreground">{i + 1}</span>
                            <span className="min-w-0 flex-1 truncate">
                              {s.title}{" "}
                              <span className="text-muted-foreground">
                                · {s.artists.map((x) => x.name).join(", ")}
                              </span>
                            </span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {formatDuration(s.durationSec)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
          </>
        ) : null}
        {roomCode && showRoom && (
          <section
            aria-label="Party room"
            className="mt-5 min-h-0 overflow-y-auto rounded-2xl bg-black/40 p-3 backdrop-blur"
          >
            <RoomHost code={roomCode} compact />
          </section>
        )}
      </div>
    </div>
  );
}

function StartCard({ set, playableCount }: { set: Props["set"]; playableCount: number }) {
  const playSet = usePlayer((s) => s.playSet);
  if (!set) {
    return (
      <div className="mx-auto max-w-md text-center">
        <h1 className="text-4xl">Nothing playing</h1>
        <p className="mt-2 text-muted-foreground">
          Pick a set and come back for the full-screen party view.
        </p>
        <Button asChild variant="neon" size="lg" className="mt-6">
          <Link href="/songs">Browse sets</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-md text-center">
      <h1 className="text-5xl">{set.title}</h1>
      <p className="mt-2 text-muted-foreground">
        {playableCount > 0
          ? `${playableCount} songs ready. Put it on the big screen.`
          : "No official videos are linked to this set yet."}
      </p>
      <Button
        variant="neon"
        size="xl"
        className="mt-6"
        disabled={playableCount === 0}
        onClick={() => playSet(set.songs, { source: { slug: set.slug, title: set.title } })}
      >
        <Play className="size-5 fill-current" aria-hidden /> Start the set
      </Button>
    </div>
  );
}
