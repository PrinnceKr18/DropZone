"use client";

import { Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { SongRowData } from "@/lib/music/types";
import { usePlayer } from "@/stores/player";

export function PlaySetButton({
  songs,
  source,
  className,
}: {
  songs: SongRowData[];
  source?: { slug: string; title: string };
  className?: string;
}) {
  const playSet = usePlayer((s) => s.playSet);
  const playableCount = songs.filter((s) => s.youtubeId).length;
  const disabled = playableCount === 0;

  return (
    <Button
      variant="neon"
      size="xl"
      className={className}
      disabled={disabled}
      onClick={() => playSet(songs, { source })}
      title={disabled ? "No official videos linked for this set yet" : undefined}
    >
      <Play className="size-5 fill-current" aria-hidden />
      Play as a set
      {!disabled && playableCount < songs.length && (
        <span className="text-xs normal-case opacity-80">
          ({playableCount}/{songs.length})
        </span>
      )}
    </Button>
  );
}
