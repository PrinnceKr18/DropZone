import Link from "next/link";

import { AdminHeader, tableClass } from "@/components/admin/page-header";
import { db } from "@/lib/db";

export const metadata = { title: "Artists" };
export const dynamic = "force-dynamic";

export default async function AdminArtistsPage() {
  const artists = await db.artist.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { songs: true, concerts: true, follows: true } },
    },
  });
  return (
    <>
      <AdminHeader
        title="Artists"
        sub={`${artists.length} artists`}
        newHref="/admin/artists/new"
        newLabel="New artist"
      />
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className={tableClass}>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Slug</th>
              <th scope="col">Songs</th>
              <th scope="col">Concerts</th>
              <th scope="col">Followers</th>
            </tr>
          </thead>
          <tbody>
            {artists.map((a) => (
              <tr key={a.id}>
                <td>
                  <Link href={`/admin/artists/${a.id}`} className="font-semibold hover:text-accent">
                    {a.name}
                  </Link>
                </td>
                <td className="text-muted-foreground">{a.slug}</td>
                <td>{a._count.songs}</td>
                <td>{a._count.concerts}</td>
                <td>{a._count.follows}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
