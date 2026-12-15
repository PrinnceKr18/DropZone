"use client";

import { Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { SongRowData } from "@/lib/music/types";
import { usePlayer } from "@/stores/player";

export function PlaySetButton({
  songs,
  source,
  label = "Play as a set",
  variant = "neon",
  className,
}: {
  songs: SongRowData[];
  source?: { slug: string; title: string };
  label?: string;
  variant?: "neon" | "outline";
  className?: string;
}) {
  const playSet = usePlayer((s) => s.playSet);
  const playableCount = songs.filter((s) => s.youtubeId).length;
  const disabled = playableCount === 0;

  return (
    <Button
      variant={variant}
      size="xl"
      className={className}
      disabled={disabled}
      onClick={() => playSet(songs, { source })}
      title={disabled ? "No official videos linked for this set yet" : undefined}
    >
      <Play className="size-5 fill-current" aria-hidden />
      {label}
      {!disabled && playableCount < songs.length && (
        <span className="text-xs normal-case opacity-80">
          ({playableCount}/{songs.length})
        </span>
      )}
    </Button>
  );
}
