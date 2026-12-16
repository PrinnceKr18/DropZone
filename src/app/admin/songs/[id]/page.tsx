import { notFound } from "next/navigation";

import { AdminHeader } from "@/components/admin/page-header";
import { SongForm } from "@/components/admin/song-form";
import { getSongForEdit, getSongFormOptions } from "@/lib/admin/queries";
import { idSchema } from "@/lib/admin/schemas";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

/** /admin/songs/new creates; /admin/songs/<id> edits. */
export default async function AdminSongPage({ params }: Props) {
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !idSchema.safeParse(id).success) notFound();
  const [song, options] = await Promise.all([
    isNew ? null : getSongForEdit(id),
    getSongFormOptions(),
  ]);
  if (!isNew && !song) notFound();
  return (
    <>
      <AdminHeader
        title={song ? song.title : "New song"}
        sub={song ? "Edit song" : "Add a song to the catalogue"}
      />
      <SongForm key={song?.id ?? "new"} song={song} options={options} />
    </>
  );
}
