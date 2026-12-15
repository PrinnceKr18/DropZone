import Link from "next/link";

import { ConcertCard } from "@/components/concerts/concert-card";
import { Hero } from "@/components/home/hero";
import { SetCard } from "@/components/sets/set-card";
import { getTrendingSets, getUpcomingConcerts } from "@/lib/queries/home";

// ISR: rebuild at most hourly
export const revalidate = 3600;

export default async function HomePage() {
  const [sets, concerts] = await Promise.all([getTrendingSets(), getUpcomingConcerts()]);

  return (
    <>
      <Hero />

      <section aria-labelledby="trending" className="mx-auto max-w-6xl px-4">
        <SectionHeader id="trending" title="Trending sets" href="/songs" />
        {sets.length === 0 ? (
          <EmptyState>No sets yet — run the seed script.</EmptyState>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
            {sets.map((s) => (
              <SetCard key={s.id} set={s} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="concerts" className="mx-auto mt-16 max-w-6xl px-4">
        <SectionHeader id="concerts" title="Upcoming concerts" href="/concerts" />
        {concerts.length === 0 ? (
          <EmptyState>No upcoming concerts.</EmptyState>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {concerts.map((c) => (
              <ConcertCard key={c.id} concert={c} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function SectionHeader({ id, title, href }: { id: string; title: string; href: string }) {
  return (
    <div className="mb-5 flex items-end justify-between">
      <h2 id={id} className="text-4xl">
        {title}
      </h2>
      <Link href={href} className="text-sm font-semibold text-neon-cyan hover:underline">
        See all
      </Link>
    </div>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
      {children}
    </p>
  );
}
