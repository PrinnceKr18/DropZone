import Link from "next/link";
import { z } from "zod";

import { AdminHeader, tableClass } from "@/components/admin/page-header";
import { formatEventDate } from "@/lib/concerts/dates";
import { db } from "@/lib/db";

export const metadata = { title: "Concerts" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ show?: string }> };

export default async function AdminConcertsPage({ searchParams }: Props) {
  const show = z
    .enum(["upcoming", "past"])
    .catch("upcoming")
    .parse((await searchParams).show);
  const now = new Date();
  const concerts = await db.concert.findMany({
    where: show === "upcoming" ? { endsAt: { gte: now } } : { endsAt: { lt: now } },
    orderBy: { startsAt: show === "upcoming" ? "asc" : "desc" },
    take: 200,
    select: {
      id: true,
      title: true,
      slug: true,
      startsAt: true,
      status: true,
      isDemo: true,
      notifiedAt: true,
      venue: { select: { name: true, city: true } },
    },
  });
  return (
    <>
      <AdminHeader
        title="Concerts"
        sub={`${concerts.length} ${show}`}
        newHref="/admin/concerts/new"
        newLabel="New concert"
      >
        <Link
          className="self-center text-sm text-accent"
          href={`/admin/concerts?show=${show === "upcoming" ? "past" : "upcoming"}`}
        >
          Show {show === "upcoming" ? "past" : "upcoming"}
        </Link>
      </AdminHeader>
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className={tableClass}>
          <thead>
            <tr>
              <th scope="col">Date (IST)</th>
              <th scope="col">Title</th>
              <th scope="col">Venue</th>
              <th scope="col">Status</th>
              <th scope="col">Alerts sent</th>
            </tr>
          </thead>
          <tbody>
            {concerts.map((c) => (
              <tr key={c.id}>
                <td className="whitespace-nowrap">{formatEventDate.format(c.startsAt)}</td>
                <td>
                  <Link
                    href={`/admin/concerts/${c.id}`}
                    className="font-semibold hover:text-accent"
                  >
                    {c.title}
                  </Link>
                  {c.isDemo && (
                    <span className="ml-2 rounded bg-secondary px-1.5 text-xs">DEMO</span>
                  )}
                </td>
                <td className="text-muted-foreground">
                  {c.venue.name}, {c.venue.city}
                </td>
                <td>{c.status.replace("_", " ").toLowerCase()}</td>
                <td>{c.notifiedAt ? "✓" : c.isDemo ? "—" : "pending"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
