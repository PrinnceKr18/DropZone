import { notFound } from "next/navigation";

import { ConcertForm } from "@/components/admin/concert-form";
import { AdminHeader } from "@/components/admin/page-header";
import { dateToIstLocal } from "@/lib/admin/parse";
import { getArtistOptions, getGenreTreeWithIds } from "@/lib/admin/queries";
import { idSchema } from "@/lib/admin/schemas";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

export default async function AdminConcertPage({ params }: Props) {
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !idSchema.safeParse(id).success) notFound();
  const [artists, genreTree, venues, c] = await Promise.all([
    getArtistOptions(),
    getGenreTreeWithIds(),
    db.venue.findMany({
      orderBy: [{ city: "asc" }, { name: "asc" }],
      select: { id: true, name: true, city: true },
    }),
    isNew
      ? null
      : db.concert.findUnique({
          where: { id },
          include: {
            artists: { orderBy: { headliner: "desc" }, select: { artistId: true } },
            genres: { select: { genreId: true } },
          },
        }),
  ]);
  if (!isNew && !c) notFound();
  const options = {
    artists,
    genreTree,
    venues: venues.map((v) => ({ id: v.id, name: v.name, hint: v.city })),
  };

  return (
    <>
      <AdminHeader
        title={c ? c.title : "New concert"}
        sub={
          c ? (
            <a className="text-accent" href={`/concerts/${c.slug}`}>
              View public page
            </a>
          ) : (
            "Times are India time (IST)"
          )
        }
      />
      <ConcertForm
        key={c?.id ?? "new"}
        options={options}
        concert={
          c && {
            id: c.id,
            title: c.title,
            slug: c.slug,
            startsAt: dateToIstLocal(c.startsAt),
            endsAt: dateToIstLocal(c.endsAt),
            venueId: c.venueId,
            posterUrl: c.posterUrl ?? "",
            priceMin: c.priceMin,
            priceMax: c.priceMax,
            ticketUrl: c.ticketUrl,
            status: c.status,
            isDemo: c.isDemo,
            artistIds: c.artists.map((a) => a.artistId),
            genreIds: c.genres.map((g) => g.genreId),
          }
        }
      />
    </>
  );
}
