import Image from "next/image";
import { Music2 } from "lucide-react";

import type { SongRowData } from "@/lib/music/types";
import { cn } from "@/lib/utils";

/** Thumbnail + title + artists — a compact song label used across the party room. */
export function SongLine({
  song,
  sub,
  className,
}: {
  song: SongRowData;
  sub?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <div className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary">
        {song.youtubeId ? (
          <Image
            src={`https://i.ytimg.com/vi/${song.youtubeId}/mqdefault.jpg`}
            alt=""
            fill
            sizes="44px"
            className="object-cover"
          />
        ) : (
          <Music2 aria-hidden className="size-5 text-muted-foreground" />
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate font-semibold">{song.title}</p>
        <p className="truncate text-sm text-muted-foreground">
          {song.artists.map((a) => a.name).join(", ")}
          {sub ? <> · {sub}</> : null}
        </p>
      </div>
    </div>
  );
}
