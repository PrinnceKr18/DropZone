"use client";

import { Heart } from "lucide-react";

import { cn } from "@/lib/utils";
import { useMe } from "@/stores/me";

export function LikeButton({
  songId,
  title,
  className,
}: {
  songId: string;
  title: string;
  className?: string;
}) {
  const liked = useMe((s) => Boolean(s.likes[songId]));
  const toggle = useMe((s) => s.toggleLike);
  const label = liked ? `Unlike ${title}` : `Like ${title}`;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={liked}
      onClick={() => void toggle(songId)}
      className={cn(
        "grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-neon-pink",
        liked && "text-neon-pink",
        className,
      )}
    >
      <Heart className={cn("size-4 transition-transform", liked && "scale-110 fill-current")} />
    </button>
  );
}
