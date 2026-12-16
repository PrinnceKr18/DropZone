import Link from "next/link";

import { AdminHeader, tableClass } from "@/components/admin/page-header";
import { db } from "@/lib/db";

export const metadata = { title: "Venues" };
export const dynamic = "force-dynamic";

export default async function AdminVenuesPage() {
  const venues = await db.venue.findMany({
    orderBy: [{ city: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      city: true,
      type: true,
      capacity: true,
      _count: { select: { concerts: true } },
    },
  });
  return (
    <>
      <AdminHeader
        title="Venues"
        sub={`${venues.length} venues`}
        newHref="/admin/venues/new"
        newLabel="New venue"
      />
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className={tableClass}>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">City</th>
              <th scope="col">Type</th>
              <th scope="col">Capacity</th>
              <th scope="col">Concerts</th>
            </tr>
          </thead>
          <tbody>
            {venues.map((v) => (
              <tr key={v.id}>
                <td>
                  <Link href={`/admin/venues/${v.id}`} className="font-semibold hover:text-accent">
                    {v.name}
                  </Link>
                </td>
                <td>{v.city}</td>
                <td>{v.type.replace("_", " ").toLowerCase()}</td>
                <td>{v.capacity?.toLocaleString("en-IN") ?? "—"}</td>
                <td>{v._count.concerts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
