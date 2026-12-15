import Image from "next/image";

import { formatEventDate } from "@/lib/concerts/dates";
import { cn } from "@/lib/utils";

/** Real poster when an admin uploaded one, otherwise a generated typographic poster. */
export function ConcertPoster({
  title,
  artists,
  startsAt,
  city,
  posterUrl,
  className,
}: {
  title: string;
  artists: string[];
  startsAt: Date;
  city: string;
  posterUrl: string | null;
  className?: string;
}) {
  if (posterUrl) {
    return (
      <Image
        src={posterUrl}
        alt={`${title} poster`}
        width={600}
        height={800}
        unoptimized
        priority
        className={cn("aspect-[3/4] w-full rounded-xl object-cover", className)}
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={`${title} — ${artists.join(", ")}`}
      className={cn(
        "relative flex aspect-[3/4] w-full flex-col justify-end overflow-hidden rounded-xl bg-[linear-gradient(160deg,#ff2e88_0%,#7c3aed_45%,#0b0b10_80%)] p-6",
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute -top-10 -right-10 size-56 rounded-full bg-neon-cyan/40 blur-3xl"
      />
      <p className="relative text-xs font-bold tracking-[0.3em] text-white/80 uppercase">{city}</p>
      <p className="relative mt-2 font-display text-5xl leading-[0.9] uppercase">
        {artists[0] ?? title}
      </p>
      {artists.length > 1 && (
        <p className="relative mt-1 text-sm text-white/80">with {artists.slice(1).join(", ")}</p>
      )}
      <p className="relative mt-4 text-sm font-semibold">{formatEventDate.format(startsAt)}</p>
    </div>
  );
}
