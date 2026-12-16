import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ConcertCard } from "@/components/concerts/concert-card";
import { FollowButton } from "@/components/library/follow-button";
import { JsonLd } from "@/components/seo/json-ld";
import { PlaySetButton } from "@/components/songs/play-set-button";
import { SongTable } from "@/components/songs/song-table";
import { db } from "@/lib/db";
import { getUpcomingConcerts } from "@/lib/queries/concerts";
import { songRowSelect, toSongRow } from "@/lib/queries/songs";
import { siteConfig } from "@/lib/site";

export const revalidate = 3600;
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

const getArtist = cache(async (slug: string) => {
  const artist = await db.artist.findUnique({
    where: { slug },
    select: { id: true, slug: true, name: true, bio: true, genres: true, image: true },
  });
  if (!artist) return null;
  const [songs, allUpcoming] = await Promise.all([
    db.song.findMany({
      where: { artists: { some: { artistId: artist.id } } },
      orderBy: [{ playCount: "desc" }, { year: "desc" }],
      take: 50,
      select: songRowSelect,
    }),
    getUpcomingConcerts(),
  ]);
  return {
    artist,
    songs: songs.map(toSongRow),
    concerts: allUpcoming.filter((c) => c.artists.some((a) => a.slug === slug)),
  };
});

export async function generateStaticParams() {
  return (await db.artist.findMany({ select: { slug: true } })).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getArtist(slug);
  if (!data) return {};
  const { artist, songs } = data;
  return {
    title: `${artist.name} — songs, party set & upcoming concerts`,
    description: `${artist.bio} Top songs: ${songs
      .slice(0, 3)
      .map((s) => s.title)
      .join(", ")}.`,
    alternates: { canonical: `/artist/${artist.slug}` },
  };
}

export default async function ArtistPage({ params }: Props) {
  const { slug } = await params;
  const data = await getArtist(slug);
  if (!data) notFound();
  const { artist, songs, concerts } = data;
  const source = { slug: `artist-${artist.slug}`, title: `${artist.name} set` };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "MusicGroup",
          name: artist.name,
          description: artist.bio,
          url: `${siteConfig.url}/artist/${artist.slug}`,
          genre: artist.genres,
        }}
      />
      <p className="text-sm tracking-widest text-neon-cyan uppercase">
        {artist.genres.join(" · ")}
      </p>
      <h1 className="mt-2 text-6xl leading-[0.9] md:text-8xl">{artist.name}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{artist.bio}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {songs.length > 0 && (
          <PlaySetButton songs={songs} label="Play artist set" source={source} />
        )}
        <FollowButton artistId={artist.id} name={artist.name} size="lg" />
      </div>

      <section aria-labelledby="artist-concerts" className="mt-12">
        <h2 id="artist-concerts" className="text-4xl">
          Upcoming concerts
        </h2>
        {concerts.length ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {concerts.map((c) => (
              <ConcertCard key={c.id} concert={c} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-muted-foreground">
            No upcoming shows. Tap “Notify me” to get an email when one is announced.
          </p>
        )}
      </section>

      <section aria-labelledby="artist-songs" className="mt-12">
        <h2 id="artist-songs" className="text-4xl">
          Top songs
        </h2>
        <div className="mt-4">
          <SongTable songs={songs} asSet label={`${artist.name} songs`} source={source} />
        </div>
        <Link
          href={`/songs?q=${encodeURIComponent(artist.name)}`}
          className="mt-4 inline-block text-sm font-semibold text-neon-cyan hover:underline"
        >
          Search all {artist.name} songs →
        </Link>
      </section>
    </div>
  );
}
