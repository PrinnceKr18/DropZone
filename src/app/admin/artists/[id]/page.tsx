import { notFound } from "next/navigation";

import { ArtistForm } from "@/components/admin/artist-form";
import { AdminHeader } from "@/components/admin/page-header";
import { idSchema } from "@/lib/admin/schemas";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

export default async function AdminArtistPage({ params }: Props) {
  const { id } = await params;
  if (id === "new")
    return (
      <>
        <AdminHeader title="New artist" />
        <ArtistForm artist={null} />
      </>
    );
  if (!idSchema.safeParse(id).success) notFound();
  const a = await db.artist.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true, bio: true, image: true, genres: true },
  });
  if (!a) notFound();
  return (
    <>
      <AdminHeader
        title={a.name}
        sub={
          <a className="text-accent" href={`/artist/${a.slug}`}>
            View public page
          </a>
        }
      />
      <ArtistForm key={a.id} artist={{ ...a, image: a.image ?? "" }} />
    </>
  );
}
