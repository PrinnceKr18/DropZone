import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { z } from "zod";

import { AdminHeader, Pager, tableClass } from "@/components/admin/page-header";
import { inputClass } from "@/components/admin/form-kit";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { LANGUAGE_LABELS } from "@/lib/music/constants";
import { formatDuration } from "@/lib/utils";

export const metadata = { title: "Songs" };
export const dynamic = "force-dynamic";

const PER_PAGE = 50;
const paramsSchema = z.object({
  q: z.string().max(100).catch("").default(""),
  missing: z.enum(["video", "genre", "hook"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1).default(1),
});

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function AdminSongsPage({ searchParams }: Props) {
  const { q, missing, page } = paramsSchema.parse(await searchParams);
  const where: Prisma.SongWhereInput = {
    ...(q && {
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { movie: { contains: q, mode: "insensitive" } },
        { artists: { some: { artist: { name: { contains: q, mode: "insensitive" } } } } },
      ],
    }),
    ...(missing === "video" && { youtubeId: null }),
    ...(missing === "genre" && { genres: { none: {} } }),
    ...(missing === "hook" && { hookStartSec: 0 }),
  };
  const [total, songs] = await Promise.all([
    db.song.count({ where }),
    db.song.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: {
        id: true,
        title: true,
        year: true,
        language: true,
        bpm: true,
        durationSec: true,
        hookStartSec: true,
        youtubeId: true,
        artists: { orderBy: { position: "asc" }, select: { artist: { select: { name: true } } } },
        _count: { select: { genres: true } },
      },
    }),
  ]);
  const href = (p: number) =>
    `/admin/songs?${new URLSearchParams({ ...(q && { q }), ...(missing && { missing }), page: String(p) })}`;

  return (
    <>
      <AdminHeader
        title="Songs"
        sub={`${total} song${total === 1 ? "" : "s"}`}
        newHref="/admin/songs/new"
        newLabel="New song"
      />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Title, movie or artist"
          aria-label="Search songs"
          className={`${inputClass} max-w-xs`}
        />
        <select
          name="missing"
          defaultValue={missing ?? ""}
          aria-label="Show only songs missing"
          className={`${inputClass} max-w-56`}
        >
          <option value="">All songs</option>
          <option value="video">Missing YouTube video</option>
          <option value="genre">Missing genres</option>
          <option value="hook">Hook not set</option>
        </select>
        <Button type="submit" variant="outline">
          Filter
        </Button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className={tableClass}>
          <thead>
            <tr>
              <th scope="col">Title</th>
              <th scope="col">Artists</th>
              <th scope="col">Year</th>
              <th scope="col">Lang</th>
              <th scope="col">BPM</th>
              <th scope="col">Length</th>
              <th scope="col">Hook</th>
              <th scope="col">Video</th>
              <th scope="col">Genres</th>
            </tr>
          </thead>
          <tbody>
            {songs.map((s) => (
              <tr key={s.id}>
                <td>
                  <Link href={`/admin/songs/${s.id}`} className="font-semibold hover:text-accent">
                    {s.title}
                  </Link>
                </td>
                <td className="text-muted-foreground">
                  {s.artists.map((a) => a.artist.name).join(", ")}
                </td>
                <td>{s.year}</td>
                <td>{LANGUAGE_LABELS[s.language]}</td>
                <td>{s.bpm}</td>
                <td>{formatDuration(s.durationSec)}</td>
                <td>
                  {s.hookStartSec ? (
                    formatDuration(s.hookStartSec)
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td>{s.youtubeId ? "✓" : <span className="text-destructive">missing</span>}</td>
                <td>{s._count.genres || <span className="text-destructive">0</span>}</td>
              </tr>
            ))}
            {songs.length === 0 && (
              <tr>
                <td colSpan={9} className="py-8 text-center text-muted-foreground">
                  No songs match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={Math.ceil(total / PER_PAGE)} href={href} />
    </>
  );
}
