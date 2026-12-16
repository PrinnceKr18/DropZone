"use client";

import { useEffect, useRef, useState } from "react";
import { Crosshair, Loader2, Pause, Play, Repeat } from "lucide-react";

import { Button } from "@/components/ui/button";
import { loadYouTubeApi, youTubeErrorMessage } from "@/lib/player/youtube-api";
import { formatDuration } from "@/lib/utils";
import { usePlayer } from "@/stores/player";

type Props = {
  youtubeId: string;
  hookStartSec: number;
  hookEndSec: number | null;
  onChange: (p: {
    hookStartSec?: number;
    hookEndSec?: number | null;
    durationSec?: number;
  }) => void;
};

/**
 * Visible ≥200 px official YouTube embed for picking the hook: play, then
 * "Set start/end = now". Pauses the site player first so only one video plays at a time.
 */
export function HookSetter({ youtubeId, hookStartSec, hookEndSec, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YT.Player | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const previewEnd = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setError(null);
    void loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !host.current) return;
        const el = document.createElement("div");
        host.current.replaceChildren(el);
        player.current = new YT.Player(el, {
          videoId: youtubeId,
          width: "100%",
          height: "100%",
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
          events: {
            onReady: () => !cancelled && setReady(true),
            onError: (e) => setError(youTubeErrorMessage(e.data)),
            onStateChange: (e) => setPlaying(e.data === YT.PlayerState.PLAYING),
          },
        });
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      cancelled = true;
      player.current?.destroy();
      player.current = null;
    };
  }, [youtubeId]);

  // position readout + stop at the end of a hook preview
  useEffect(() => {
    if (!ready) return;
    const t = setInterval(() => {
      const p = player.current;
      if (!p?.getCurrentTime) return;
      const cur = p.getCurrentTime();
      setNow(cur);
      if (previewEnd.current !== null && cur >= previewEnd.current) {
        p.pauseVideo();
        previewEnd.current = null;
      }
    }, 200);
    return () => clearInterval(t);
  }, [ready]);

  const pauseSite = () => {
    const s = usePlayer.getState();
    if (s.status === "playing" || s.status === "fading") s.togglePlay();
  };
  const toggle = () => {
    const p = player.current;
    if (!p) return;
    if (playing) p.pauseVideo();
    else {
      pauseSite();
      p.playVideo();
    }
  };
  const previewHook = () => {
    const p = player.current;
    if (!p) return;
    pauseSite();
    previewEnd.current = hookEndSec ?? hookStartSec + 30;
    p.seekTo(hookStartSec, true);
    p.playVideo();
  };
  const at = () => Math.floor(player.current?.getCurrentTime() ?? 0);

  return (
    <div className="space-y-3">
      <div className="relative aspect-video w-full max-w-md min-w-[356px] overflow-hidden rounded-xl bg-black">
        <div ref={host} className="absolute inset-0 [&>iframe]:size-full" />
        {!ready && !error && (
          <Loader2
            className="absolute inset-0 m-auto size-6 animate-spin text-muted-foreground"
            aria-label="Loading video"
          />
        )}
      </div>
      {error && (
        <p className="text-sm text-destructive">
          {error} — check the video id is the official upload and allows embedding.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={toggle} disabled={!ready}>
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />} {playing ? "Pause" : "Play"}
        </Button>
        <span className="font-mono text-sm tabular-nums" aria-live="off">
          {formatDuration(Math.floor(now))}
        </span>
        <Button
          type="button"
          size="sm"
          disabled={!ready}
          onClick={() => onChange({ hookStartSec: at() })}
        >
          <Crosshair aria-hidden /> Hook start = now
        </Button>
        <Button
          type="button"
          size="sm"
          variant="accent"
          disabled={!ready}
          onClick={() => onChange({ hookEndSec: at() })}
        >
          <Crosshair aria-hidden /> Hook end = now
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={!ready} onClick={previewHook}>
          <Repeat aria-hidden /> Preview hook
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={!ready}
          title="Take the song length from the video"
          onClick={() => {
            const d = Math.round(player.current?.getDuration() ?? 0);
            if (d > 0) onChange({ durationSec: d });
          }}
        >
          Use video length
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Hook: {formatDuration(hookStartSec)} →{" "}
        {hookEndSec !== null ? formatDuration(hookEndSec) : "(+30 s default)"}
      </p>
    </div>
  );
}
