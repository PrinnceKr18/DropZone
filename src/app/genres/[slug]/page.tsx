import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ConcertCard } from "@/components/concerts/concert-card";
import { SetCard } from "@/components/sets/set-card";
import { PlaySetButton } from "@/components/songs/play-set-button";
import { SongTable } from "@/components/songs/song-table";
import { getAllGenreSlugs, getGenrePage } from "@/lib/queries/genres";

export const revalidate = 3600;
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getAllGenreSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getGenrePage(slug);
  if (!data) return {};
  const { genre, total } = data;
  const fullName = genre.parent ? `${genre.parent.name} ${genre.name}` : genre.name;
  return {
    title: `${fullName} songs, party sets & concerts`,
    description: `${total} ${fullName} songs, party sets and upcoming ${fullName} concerts in India.`,
    alternates: { canonical: `/genres/${genre.slug}` },
    robots: total === 0 ? { index: false, follow: true } : undefined,
  };
}

export default async function GenrePage({ params }: Props) {
  const { slug } = await params;
  const data = await getGenrePage(slug);
  if (!data) notFound();
  const { genre, songs, total, sets, concerts } = data;

  return (
    <div className="relative">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-80"
        style={{ backgroundImage: `linear-gradient(180deg, ${genre.color}55, transparent)` }}
      />
      <div className="mx-auto max-w-6xl px-4 pt-10">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <Link href="/genres" className="hover:text-foreground">
            Genres
          </Link>
          {genre.parent && (
            <>
              {" "}
              /{" "}
              <Link href={`/genres/${genre.parent.slug}`} className="hover:text-foreground">
                {genre.parent.name}
              </Link>
            </>
          )}
        </nav>
        <h1 className="mt-3 text-6xl leading-[0.9] md:text-8xl">{genre.name}</h1>
        {genre.nameHi && (
          <p lang="hi" className="mt-2 text-xl text-muted-foreground">
            {genre.nameHi}
          </p>
        )}

        {genre.children.length > 0 && (
          <ul aria-label="Sub-genres" className="mt-6 flex flex-wrap gap-2">
            {genre.children.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/genres/${c.slug}`}
                  className="block rounded-full border border-border bg-background/60 px-3 py-1.5 text-sm hover:border-foreground/50"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {sets.length > 0 && (
          <section aria-labelledby="genre-sets" className="mt-12">
            <h2 id="genre-sets" className="text-4xl">
              Sets
            </h2>
            <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
              {sets.map((s) => (
                <SetCard key={s.slug} set={s} />
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="genre-songs" className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="genre-songs" className="text-4xl">
              Songs <span className="text-2xl text-muted-foreground">({total})</span>
            </h2>
            {songs.length > 0 && <PlaySetButton songs={songs} />}
          </div>
          <div className="mt-5">
            {songs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                No {genre.name} songs yet.
              </p>
            ) : (
              <SongTable songs={songs} asSet label={`${genre.name} songs`} />
            )}
          </div>
          {total > songs.length && (
            <Link
              href={`/songs?genres=${genre.slug}`}
              className="mt-4 inline-block text-sm font-semibold text-neon-cyan hover:underline"
            >
              See all {total} songs →
            </Link>
          )}
        </section>

        <section aria-labelledby="genre-concerts" className="mt-12">
          <h2 id="genre-concerts" className="text-4xl">
            Upcoming concerts
          </h2>
          {concerts.length === 0 ? (
            <p className="mt-5 text-muted-foreground">No upcoming {genre.name} concerts.</p>
          ) : (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {concerts.map((c) => (
                <ConcertCard key={c.id} concert={c} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
