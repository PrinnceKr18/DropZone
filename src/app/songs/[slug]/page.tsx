import type { Metadata } from "next";
import Link from "next/link";
import { MonitorPlay } from "lucide-react";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/json-ld";
import { SaveSetButton } from "@/components/library/save-set-button";
import { PlaySetButton } from "@/components/songs/play-set-button";
import { SongTable } from "@/components/songs/song-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAllSetSlugs, getSetBySlug } from "@/lib/queries/lists";
import { siteConfig } from "@/lib/site";
import { formatDuration } from "@/lib/utils";

export const revalidate = 3600;
export const dynamicParams = true; // new lists render on first request, then cache

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getAllSetSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const set = await getSetBySlug(slug);
  if (!set) return {};
  const description = `${set.intro} ${set.songs.length} songs${
    set.featuredArtists.length
      ? ` featuring ${set.featuredArtists.map((a) => a.name).join(", ")}`
      : ""
  }.`;
  return {
    title: set.seoTitle,
    description,
    alternates: { canonical: `/songs/${set.slug}` },
    openGraph: {
      title: set.seoTitle,
      description,
      url: `/songs/${set.slug}`,
      type: "music.playlist",
    },
    // thin auto-mixes shouldn't be indexed until they have enough songs
    robots: set.songs.length < 5 ? { index: false, follow: true } : undefined,
  };
}

const updatedFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

export default async function SetPage({ params }: Props) {
  const { slug } = await params;
  const set = await getSetBySlug(slug);
  if (!set) notFound();

  const totalSec = set.songs.reduce((n, s) => n + s.durationSec, 0);
  const url = `${siteConfig.url}/songs/${set.slug}`;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "MusicPlaylist",
          name: set.title,
          description: set.intro,
          url,
          numTracks: set.songs.length,
          dateModified: set.updatedAt.toISOString(),
          track: set.songs.map((s, i) => ({
            "@type": "MusicRecording",
            position: i + 1,
            name: s.title,
            byArtist: s.artists.map((a) => ({
              "@type": "MusicGroup",
              name: a.name,
              url: `${siteConfig.url}/artist/${a.slug}`,
            })),
            duration: `PT${Math.floor(s.durationSec / 60)}M${s.durationSec % 60}S`,
            ...(s.movie ? { inAlbum: { "@type": "MusicAlbum", name: s.movie } } : {}),
          })),
        }}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/songs" className="hover:text-foreground">
          Sets
        </Link>{" "}
        / <span>{set.title}</span>
      </nav>

      <header className="mt-4">
        {set.kind === "smart" && <Badge variant="muted">Auto mix</Badge>}
        <h1 className="mt-2 text-6xl leading-[0.9] md:text-8xl">{set.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{set.intro}</p>
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div>
            <dt className="sr-only">Songs</dt>
            <dd>
              <strong>{set.songs.length}</strong> songs · {formatDuration(totalSec)}
            </dd>
          </div>
          <div>
            <dt className="inline text-muted-foreground">Updated </dt>
            <dd className="inline">
              <time dateTime={set.updatedAt.toISOString()}>{updatedFmt.format(set.updatedAt)}</time>
            </dd>
          </div>
          {set.featuredArtists.length > 0 && (
            <div>
              <dt className="inline text-muted-foreground">Featuring </dt>
              <dd className="inline">
                {set.featuredArtists.map((a, i) => (
                  <span key={a.slug}>
                    {i > 0 && ", "}
                    <Link
                      href={`/artist/${a.slug}`}
                      className="hover:text-neon-cyan hover:underline"
                    >
                      {a.name}
                    </Link>
                  </span>
                ))}
              </dd>
            </div>
          )}
        </dl>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <PlaySetButton songs={set.songs} source={{ slug: set.slug, title: set.title }} />
          <Button asChild variant="outline" size="xl">
            <Link href={`/set/${set.slug}`}>
              <MonitorPlay aria-hidden /> Party mode
            </Link>
          </Button>
          {set.listId && <SaveSetButton listId={set.listId} />}
        </div>
      </header>

      <div className="mt-10">
        {set.songs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            No songs match this mix yet — check back soon.
          </p>
        ) : (
          <SongTable
            songs={set.songs}
            asSet
            label={`${set.title} tracklist`}
            source={{ slug: set.slug, title: set.title }}
          />
        )}
      </div>

      {set.songs.length > 8 && (
        <div className="mt-10 flex justify-center">
          <PlaySetButton songs={set.songs} source={{ slug: set.slug, title: set.title }} />
        </div>
      )}
    </div>
  );
}
