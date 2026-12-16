import { notFound } from "next/navigation";

import { AdminHeader } from "@/components/admin/page-header";
import { SetMetaForm, SetSongsEditor } from "@/components/admin/set-editor";
import { idSchema } from "@/lib/admin/schemas";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

export default async function AdminSetPage({ params }: Props) {
  const { id } = await params;
  if (id === "new")
    return (
      <>
        <AdminHeader title="New set" sub="Create it, then add and order songs" />
        <SetMetaForm set={null} />
      </>
    );
  if (!idSchema.safeParse(id).success) notFound();
  const list = await db.list.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      intro: true,
      coverImage: true,
      songs: {
        orderBy: { position: "asc" },
        select: {
          song: {
            select: {
              id: true,
              title: true,
              bpm: true,
              durationSec: true,
              youtubeId: true,
              artists: {
                orderBy: { position: "asc" },
                select: { artist: { select: { name: true } } },
              },
            },
          },
        },
      },
    },
  });
  if (!list) notFound();
  const songs = list.songs.map(({ song: s }) => ({
    id: s.id,
    title: s.title,
    bpm: s.bpm,
    durationSec: s.durationSec,
    hasVideo: Boolean(s.youtubeId),
    artists: s.artists.map((a) => a.artist.name).join(", "),
  }));
  return (
    <>
      <AdminHeader
        title={list.title}
        sub={
          <a className="text-accent" href={`/songs/${list.slug}`}>
            View public page
          </a>
        }
      />
      <div className="space-y-6">
        <SetMetaForm key={`meta-${list.id}`} set={{ ...list, coverImage: list.coverImage ?? "" }} />
        <SetSongsEditor key={`songs-${list.id}`} listId={list.id} initial={songs} />
      </div>
    </>
  );
}
