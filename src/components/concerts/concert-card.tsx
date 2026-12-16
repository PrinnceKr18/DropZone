import Link from "next/link";
import { MapPin } from "lucide-react";

import { formatDayShort, formatEventTime, IST_TZ } from "@/lib/concerts/dates";
import type { ConcertListItem } from "@/lib/concerts/types";
import { VENUE_TYPE_LABELS } from "@/lib/concerts/types";
import { cn, formatPriceRange } from "@/lib/utils";
import { StatusBadges } from "./status-badges";

const dayFmt = new Intl.DateTimeFormat("en-IN", { timeZone: IST_TZ, day: "2-digit" });
const monFmt = new Intl.DateTimeFormat("en-IN", { timeZone: IST_TZ, month: "short" });

type CardConcert = Pick<
  ConcertListItem,
  "slug" | "title" | "startsAt" | "priceMin" | "priceMax" | "status" | "isDemo" | "artists"
> & {
  venue: Pick<ConcertListItem["venue"], "name" | "city"> & {
    type?: ConcertListItem["venue"]["type"];
  };
};

export function ConcertCard({ concert }: { concert: CardConcert }) {
  const price = formatPriceRange(concert.priceMin, concert.priceMax);
  const cancelled = concert.status === "CANCELLED";
  return (
    <Link
      href={`/concerts/${concert.slug}`}
      className={cn(
        "flex gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-neon-cyan/60",
        cancelled && "border-dashed bg-card/40",
      )}
    >
      <div className="grid w-14 shrink-0 place-items-center self-start rounded-lg bg-secondary py-2 text-center">
        <span className="font-display text-2xl leading-none">
          {dayFmt.format(concert.startsAt)}
        </span>
        <span className="text-xs text-muted-foreground uppercase">
          {monFmt.format(concert.startsAt)}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadges status={concert.status} isDemo={concert.isDemo} />
        </div>
        <p className={cn("mt-1 truncate font-semibold", cancelled && "line-through")}>
          {concert.title}
        </p>
        <p className="truncate text-sm text-muted-foreground">
          {concert.artists.map((a) => a.name).join(" · ")}
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3 shrink-0" aria-hidden />
          <span className="truncate">
            {concert.venue.name}, {concert.venue.city}
            {concert.venue.type && ` · ${VENUE_TYPE_LABELS[concert.venue.type]}`}
          </span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatDayShort.format(concert.startsAt)} · {formatEventTime.format(concert.startsAt)} IST
          {price && <span className="ml-2 font-medium text-neon-cyan">{price}</span>}
        </p>
      </div>
    </Link>
  );
}
