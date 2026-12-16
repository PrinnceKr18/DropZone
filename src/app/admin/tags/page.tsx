import { BulkTagger } from "@/components/admin/bulk-tagger";
import { inputClass } from "@/components/admin/form-kit";
import { AdminHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { getGenreTreeWithIds, getOccasionOptions } from "@/lib/admin/queries";
import { db } from "@/lib/db";
import { parseSongFilter } from "@/lib/music/filters";
import {
  LANGUAGES,
  LANGUAGE_LABELS,
  MOOD_LABELS,
  MOODS,
  type MoodValue,
} from "@/lib/music/constants";
import { buildSongWhere } from "@/lib/queries/songs";

export const metadata = { title: "Bulk tags" };
export const dynamic = "force-dynamic";

const MAX_SHOWN = 300;
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminTagsPage({ searchParams }: Props) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string" && v) params.set(k, v);
  // the same validated filter as the public /songs page: q, genres, moods, languages, eras…
  const filter = parseSongFilter(params);
  const untagged = params.get("untagged") === "1";

  const where = await buildSongWhere(filter);
  const [songs, genreTree, occasions, allGenres] = await Promise.all([
    db.song.findMany({
      where: untagged ? { AND: [where, { genres: { none: {} } }] } : where,
      orderBy: [{ title: "asc" }],
      take: MAX_SHOWN,
      select: {
        id: true,
        title: true,
        year: true,
        moods: true,
        artists: { orderBy: { position: "asc" }, select: { artist: { select: { name: true } } } },
        genres: { select: { genre: { select: { name: true } } } },
      },
    }),
    getGenreTreeWithIds(),
    getOccasionOptions(),
    db.genre.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
  ]);

  return (
    <>
      <AdminHeader
        title="Bulk tags"
        sub="Filter songs, tick them, then add or remove a genre, occasion, mood or badge in one go."
      />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input
          name="q"
          defaultValue={filter.q ?? ""}
          placeholder="Search"
          aria-label="Search songs"
          className={`${inputClass} max-w-56`}
        />
        <select
          name="genres"
          defaultValue={filter.genres[0] ?? ""}
          aria-label="Genre"
          className={`${inputClass} max-w-52`}
        >
          <option value="">Any genre</option>
          {allGenres.map((g) => (
            <option key={g.slug} value={g.slug}>
              {g.name}
            </option>
          ))}
        </select>
        <select
          name="moods"
          defaultValue={filter.moods[0] ?? ""}
          aria-label="Mood"
          className={`${inputClass} max-w-40`}
        >
          <option value="">Any mood</option>
          {MOODS.map((m: MoodValue) => (
            <option key={m} value={m}>
              {MOOD_LABELS[m]}
            </option>
          ))}
        </select>
        <select
          name="languages"
          defaultValue={filter.languages[0] ?? ""}
          aria-label="Language"
          className={`${inputClass} max-w-40`}
        >
          <option value="">Any language</option>
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {LANGUAGE_LABELS[l]}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="untagged" value="1" defaultChecked={untagged} /> No genre yet
        </label>
        <Button type="submit" variant="outline">
          Filter
        </Button>
      </form>
      {songs.length === MAX_SHOWN && (
        <p className="mb-2 text-sm text-muted-foreground">
          Showing the first {MAX_SHOWN} — narrow the filter to see the rest.
        </p>
      )}
      <BulkTagger
        key={params.toString()}
        genreTree={genreTree}
        occasions={occasions}
        songs={songs.map((s) => ({
          id: s.id,
          title: s.title,
          year: s.year,
          artists: s.artists.map((a) => a.artist.name).join(", "),
          genres: s.genres.map((g) => g.genre.name),
          moods: s.moods.map((m) => MOOD_LABELS[m]),
        }))}
      />
    </>
  );
}
