import Link from "next/link";

import { AdminHeader, tableClass } from "@/components/admin/page-header";
import { db } from "@/lib/db";

export const metadata = { title: "Sets" };
export const dynamic = "force-dynamic";

export default async function AdminSetsPage() {
  const [lists, smart] = await Promise.all([
    db.list.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        updatedAt: true,
        _count: { select: { songs: true, savedBy: true } },
      },
    }),
    db.smartList.findMany({ orderBy: { title: "asc" }, select: { slug: true, title: true } }),
  ]);
  return (
    <>
      <AdminHeader
        title="Sets"
        sub="Curated, hand-ordered party sets"
        newHref="/admin/sets/new"
        newLabel="New set"
      />
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className={tableClass}>
          <thead>
            <tr>
              <th scope="col">Title</th>
              <th scope="col">Slug</th>
              <th scope="col">Songs</th>
              <th scope="col">Saved by</th>
              <th scope="col">Updated</th>
            </tr>
          </thead>
          <tbody>
            {lists.map((l) => (
              <tr key={l.id}>
                <td>
                  <Link href={`/admin/sets/${l.id}`} className="font-semibold hover:text-accent">
                    {l.title}
                  </Link>
                </td>
                <td className="text-muted-foreground">{l.slug}</td>
                <td>{l._count.songs}</td>
                <td>{l._count.savedBy}</td>
                <td className="text-muted-foreground">{l.updatedAt.toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Auto mixes (tag filters, not editable here):{" "}
        {smart.map((s) => s.title).join(", ") || "none"}. Use bulk tags to change which songs they
        pick up.
      </p>
    </>
  );
}
