import Link from "next/link";
import { MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { UpcomingConcert } from "@/lib/queries/home";
import { formatIST, formatPriceRange } from "@/lib/utils";

const dayFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit" });
const monFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", month: "short" });

export function ConcertCard({ concert }: { concert: UpcomingConcert }) {
  const price = formatPriceRange(concert.priceMin, concert.priceMax);
  return (
    <Link
      href={`/concerts/${concert.slug}`}
      className="flex gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-neon-cyan/60"
    >
      <div className="grid w-14 shrink-0 place-items-center rounded-lg bg-secondary py-2 text-center">
        <span className="font-display text-2xl leading-none">
          {dayFmt.format(concert.startsAt)}
        </span>
        <span className="text-xs text-muted-foreground uppercase">
          {monFmt.format(concert.startsAt)}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {concert.status === "SOLD_OUT" && <Badge variant="danger">Sold out</Badge>}
          {concert.status === "FEW_LEFT" && <Badge variant="warning">Few left</Badge>}
          {concert.isDemo && <Badge variant="demo">Demo</Badge>}
        </div>
        <p className="mt-1 truncate font-semibold">{concert.title}</p>
        <p className="truncate text-sm text-muted-foreground">
          {concert.artists.map((a) => a.artist.name).join(" · ")}
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3" aria-hidden />
          {concert.venue.name}, {concert.venue.city} · {formatIST(concert.startsAt)}
        </p>
        {price && <p className="mt-1 text-xs font-medium text-neon-cyan">{price}</p>}
      </div>
    </Link>
  );
}
