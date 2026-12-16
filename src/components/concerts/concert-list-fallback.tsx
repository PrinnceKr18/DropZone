import type { ConcertListItem } from "@/lib/concerts/types";
import { ConcertCard } from "./concert-card";

/**
 * Server-rendered stand-in for <ConcertBrowser /> while it hydrates (it reads the URL, so on
 * static pages it only renders in the browser). Same cards, same spacing: the list is in the
 * HTML for crawlers and nothing below it jumps when the interactive version takes over.
 */
export function ConcertListFallback({ concerts }: { concerts: ConcertListItem[] }) {
  return (
    <div>
      {/* filter bar placeholder (date chips row) */}
      <div className="h-11" aria-hidden />
      <p className="mt-4 text-sm text-muted-foreground">
        {concerts.length} {concerts.length === 1 ? "event" : "events"}
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {concerts.map((c) => (
          <ConcertCard key={c.id} concert={c} />
        ))}
      </div>
    </div>
  );
}
