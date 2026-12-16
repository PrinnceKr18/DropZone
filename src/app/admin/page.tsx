import Link from "next/link";

import { DailyColumns } from "@/components/admin/daily-columns";
import { AdminHeader, tableClass } from "@/components/admin/page-header";
import { formatDayShort, istDayKey } from "@/lib/concerts/dates";
import { db } from "@/lib/db";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

const DAY = 86_400_000;

function StatTile({
  label,
  value,
  sub,
  href,
}: {
  label: string;
  value: number;
  sub?: React.ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-4xl font-semibold tabular-nums">{value.toLocaleString("en-IN")}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="rounded-2xl border border-border bg-card p-4 hover:border-accent">
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl border border-border bg-card p-4">{body}</div>
  );
}

export default async function AdminDashboard() {
  const now = new Date();
  const since14 = new Date(now.getTime() - 14 * DAY);
  const since7 = new Date(now.getTime() - 7 * DAY);
  const since30 = new Date(now.getTime() - 30 * DAY);

  const [
    songs,
    noVideo,
    noGenre,
    noHook,
    upcoming,
    users,
    newUsers,
    activeRooms,
    plays14,
    topPlays,
    topRequests,
  ] = await Promise.all([
    db.song.count(),
    db.song.count({ where: { youtubeId: null } }),
    db.song.count({ where: { genres: { none: {} } } }),
    db.song.count({ where: { hookStartSec: 0 } }),
    db.concert.count({ where: { endsAt: { gte: now }, status: { not: "CANCELLED" } } }),
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: since7 } } }),
    db.room.count({ where: { isActive: true, expiresAt: { gt: now } } }),
    // counted per IST calendar day in the database (createdAt is stored as UTC)
    db.$queryRaw<{ day: string; n: number }[]>`
      SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS day,
             count(*)::int AS n
      FROM "PlayEvent" WHERE "createdAt" >= ${since14}
      GROUP BY 1`,
    db.playEvent.groupBy({
      by: ["songId"],
      where: { createdAt: { gte: since7 } },
      _count: { _all: true },
      orderBy: { _count: { songId: "desc" } },
      take: 10,
    }),
    db.roomRequest.groupBy({
      by: ["songId"],
      where: { createdAt: { gte: since30 } },
      _sum: { votes: true },
      _count: { _all: true },
      orderBy: { _sum: { votes: "desc" } },
      take: 10,
    }),
  ]);

  // plays per IST day, oldest → newest, zero-filled
  const perDay = new Map(plays14.map((r) => [r.day, r.n]));
  const days = Array.from({ length: 14 }, (_, i) => new Date(now.getTime() - (13 - i) * DAY));
  const daily = days.map((d) => ({
    label: formatDayShort.format(d),
    short: String(Number(istDayKey(d).slice(8))),
    value: perDay.get(istDayKey(d)) ?? 0,
  }));

  const songIds = [
    ...new Set([...topPlays.map((t) => t.songId), ...topRequests.map((t) => t.songId)]),
  ];
  const titles = new Map(
    (
      await db.song.findMany({ where: { id: { in: songIds } }, select: { id: true, title: true } })
    ).map((s) => [s.id, s.title]),
  );

  return (
    <>
      <AdminHeader title="Dashboard" sub="Catalogue health and what people are playing" />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatTile
          label="Songs"
          value={songs}
          href="/admin/songs"
          sub={`${noVideo} without a video`}
        />
        <StatTile label="Upcoming concerts" value={upcoming} href="/admin/concerts" />
        <StatTile label="Users" value={users} sub={`+${newUsers} this week`} />
        <StatTile label="Plays (7 days)" value={daily.slice(-7).reduce((t, d) => t + d.value, 0)} />
        <StatTile label="Live party rooms" value={activeRooms} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <DailyColumns title="Plays per day (last 14 days, IST)" unit="plays" data={daily} />
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-semibold">Needs attention</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link className="hover:text-accent" href="/admin/songs?missing=video">
                <strong className="tabular-nums">{noVideo}</strong> songs have no official video —
                they can&apos;t play
              </Link>
            </li>
            <li>
              <Link className="hover:text-accent" href="/admin/tags?untagged=1">
                <strong className="tabular-nums">{noGenre}</strong> songs have no genre
              </Link>
            </li>
            <li>
              <Link className="hover:text-accent" href="/admin/songs?missing=hook">
                <strong className="tabular-nums">{noHook}</strong> songs start at 0:00 (hook not
                set)
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-2 font-semibold">Most played (7 days)</h2>
          <div className="rounded-2xl border border-border">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Song</th>
                  <th scope="col" className="text-right">
                    Plays
                  </th>
                </tr>
              </thead>
              <tbody>
                {topPlays.map((t, i) => (
                  <tr key={t.songId}>
                    <td className="text-muted-foreground">{i + 1}</td>
                    <td>
                      <Link className="hover:text-accent" href={`/admin/songs/${t.songId}`}>
                        {titles.get(t.songId) ?? "?"}
                      </Link>
                    </td>
                    <td className="text-right tabular-nums">{t._count._all}</td>
                  </tr>
                ))}
                {topPlays.length === 0 && (
                  <tr>
                    <td colSpan={3} className="text-muted-foreground">
                      No plays yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="mb-2 font-semibold">Most requested in party rooms (30 days)</h2>
          <div className="rounded-2xl border border-border">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Song</th>
                  <th scope="col" className="text-right">
                    Rooms
                  </th>
                  <th scope="col" className="text-right">
                    Votes
                  </th>
                </tr>
              </thead>
              <tbody>
                {topRequests.map((t, i) => (
                  <tr key={t.songId}>
                    <td className="text-muted-foreground">{i + 1}</td>
                    <td>
                      <Link className="hover:text-accent" href={`/admin/songs/${t.songId}`}>
                        {titles.get(t.songId) ?? "?"}
                      </Link>
                    </td>
                    <td className="text-right tabular-nums">{t._count._all}</td>
                    <td className="text-right tabular-nums">{t._sum.votes ?? 0}</td>
                  </tr>
                ))}
                {topRequests.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-muted-foreground">
                      No requests yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
