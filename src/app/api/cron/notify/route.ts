import { cityBySlug, citySlug } from "@/lib/concerts/cities";
import { formatEventDate, formatEventTime } from "@/lib/concerts/dates";
import { db } from "@/lib/db";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import { concertDigestEmail, type DigestConcert } from "@/lib/email/templates";
import { unsubscribeUrl } from "@/lib/email/unsubscribe";
import { planNotifications, type NotifyReason } from "@/lib/notifications/match";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_EMAILS_PER_RUN = 200;

const mask = (email: string) => email.replace(/^(.).*(@.*)$/, "$1***$2");

/**
 * Daily (Vercel Cron, see vercel.json): email followers about concerts added since the last run.
 *  - Auth: `Authorization: Bearer $CRON_SECRET` (Vercel sends this automatically).
 *  - ?dryRun=1 returns the plan without sending.
 *  - ?includeDemo=1 (non-production only) lets you test with seeded demo concerts.
 *  Idempotent: NotificationLog stops repeats; a concert is marked notified only when every
 *  email for it went out, so failures are retried on the next run.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const params = new URL(req.url).searchParams;
  const dryRun = params.get("dryRun") === "1";
  const includeDemo = params.get("includeDemo") === "1" && process.env.NODE_ENV !== "production";
  const now = new Date();

  const concerts = await db.concert.findMany({
    where: {
      notifiedAt: null,
      endsAt: { gt: now },
      status: { not: "CANCELLED" },
      ...(includeDemo ? {} : { isDemo: false }),
    },
    orderBy: { startsAt: "asc" },
    take: 200,
    select: {
      id: true,
      slug: true,
      title: true,
      startsAt: true,
      venue: { select: { name: true, city: true } },
      artists: {
        orderBy: { headliner: "desc" },
        select: { artist: { select: { id: true, name: true } } },
      },
    },
  });
  if (!concerts.length) return Response.json({ concerts: 0, emails: 0 });

  const artistIds = [...new Set(concerts.flatMap((c) => c.artists.map((a) => a.artist.id)))];
  const cities = [...new Set(concerts.map((c) => citySlug(c.venue.city)))];
  const [follows, sentRows] = await Promise.all([
    db.follow.findMany({
      where: {
        OR: [{ artistId: { in: artistIds } }, { city: { in: cities } }],
        user: { emailAlerts: true, email: { not: null } },
      },
      select: { userId: true, artistId: true, city: true },
    }),
    db.notificationLog.findMany({
      where: { concertId: { in: concerts.map((c) => c.id) } },
      select: { userId: true, concertId: true },
    }),
  ]);

  const plan = planNotifications(
    concerts.map((c) => ({
      id: c.id,
      city: c.venue.city,
      artistIds: c.artists.map((a) => a.artist.id),
    })),
    follows,
    new Set(sentRows.map((r) => `${r.userId}:${r.concertId}`)),
  );
  const users = await db.user.findMany({
    where: { id: { in: [...plan.keys()] } },
    select: { id: true, email: true, name: true },
  });
  const byId = new Map(concerts.map((c) => [c.id, c]));
  const artistName = new Map(
    concerts.flatMap((c) => c.artists.map((a) => [a.artist.id, a.artist.name] as const)),
  );
  const because = (r: NotifyReason) =>
    r.kind === "artist"
      ? `You follow ${artistName.get(r.artistId) ?? "this artist"}`
      : `New in ${cityBySlug(r.city)?.name ?? r.city}`;

  const emails = users.flatMap((u) => {
    if (!u.email) return [];
    const items = plan.get(u.id) ?? [];
    const digest: DigestConcert[] = items.map(({ concertId, reasons }) => {
      const c = byId.get(concertId)!;
      return {
        title: c.title,
        url: `${siteConfig.url}/concerts/${c.slug}`,
        when: `${formatEventDate.format(c.startsAt)}, ${formatEventTime.format(c.startsAt)} IST`,
        venue: `${c.venue.name}, ${c.venue.city}`,
        artists: c.artists.map((a) => a.artist.name).join(", "),
        because: because(reasons[0]!),
      };
    });
    const unsub = unsubscribeUrl(siteConfig.url, u.id);
    return [
      {
        user: u,
        email: u.email,
        concertIds: items.map((i) => i.concertId),
        mail: concertDigestEmail(u.name, digest, unsub, `${siteConfig.url}/me`),
        unsub,
      },
    ];
  });

  if (dryRun) {
    return Response.json({
      dryRun: true,
      concerts: concerts.length,
      emails: emails.map((e) => ({
        to: mask(e.email),
        subject: e.mail.subject,
        concerts: e.concertIds.map((id) => byId.get(id)!.slug),
      })),
    });
  }
  if (emails.length && !emailConfigured()) {
    return Response.json(
      { error: "Email is not configured (RESEND_API_KEY / EMAIL_FROM)" },
      { status: 503 },
    );
  }

  const failedConcertIds = new Set<string>();
  let sent = 0;
  for (const [i, e] of emails.entries()) {
    if (i >= MAX_EMAILS_PER_RUN) {
      e.concertIds.forEach((id) => failedConcertIds.add(id)); // finish next run
      continue;
    }
    try {
      await sendEmail({
        to: e.email,
        ...e.mail,
        headers: {
          "List-Unsubscribe": `<${e.unsub}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });
      await db.notificationLog.createMany({
        data: e.concertIds.map((concertId) => ({ userId: e.user.id, concertId })),
        skipDuplicates: true,
      });
      sent++;
    } catch (err) {
      console.error(`[notify] failed for user ${e.user.id}:`, err);
      e.concertIds.forEach((id) => failedConcertIds.add(id));
    }
  }

  const done = concerts.map((c) => c.id).filter((id) => !failedConcertIds.has(id));
  await db.concert.updateMany({ where: { id: { in: done } }, data: { notifiedAt: now } });
  return Response.json({
    concerts: concerts.length,
    emails: sent,
    failed: emails.length - sent,
    markedNotified: done.length,
  });
}
