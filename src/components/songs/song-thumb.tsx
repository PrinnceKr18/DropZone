import Image from "next/image";

import { cn } from "@/lib/utils";

export function SongThumb({
  youtubeId,
  title,
  className,
}: {
  youtubeId: string | null;
  title: string;
  className?: string;
}) {
  if (youtubeId) {
    return (
      <Image
        src={`https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`}
        alt=""
        width={96}
        height={54}
        className={cn("aspect-square size-11 rounded-md object-cover", className)}
      />
    );
  }
  // No official video linked yet → initials tile
  const initials = title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-11 place-items-center rounded-md bg-gradient-to-br from-neon-pink/40 to-neon-cyan/30 font-display text-sm",
        className,
      )}
    >
      {initials}
    </span>
  );
}
