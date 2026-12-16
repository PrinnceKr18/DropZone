// Pure matching of new concerts → followers (unit tested). No I/O here.

import { citySlug } from "@/lib/concerts/cities";

export type NotifyConcert = {
  id: string;
  city: string; // venue city name, e.g. "Jaipur"
  artistIds: string[];
};

export type NotifyFollow = {
  userId: string;
  artistId: string | null;
  city: string | null; // city slug
};

export type NotifyReason = { kind: "artist"; artistId: string } | { kind: "city"; city: string };

export type Plan = Map<string, { concertId: string; reasons: NotifyReason[] }[]>;

/**
 * For each user, the concerts they should hear about and why.
 * `alreadySent` holds "userId:concertId" keys from NotificationLog, so re-runs never repeat an email.
 */
export function planNotifications(
  concerts: NotifyConcert[],
  follows: NotifyFollow[],
  alreadySent: Set<string> = new Set(),
): Plan {
  const plan: Plan = new Map();
  for (const c of concerts) {
    const cCity = citySlug(c.city);
    const byUser = new Map<string, NotifyReason[]>();
    for (const f of follows) {
      let reason: NotifyReason | null = null;
      if (f.artistId && c.artistIds.includes(f.artistId))
        reason = { kind: "artist", artistId: f.artistId };
      else if (f.city && f.city === cCity) reason = { kind: "city", city: f.city };
      if (!reason || alreadySent.has(`${f.userId}:${c.id}`)) continue;
      byUser.set(f.userId, [...(byUser.get(f.userId) ?? []), reason]);
    }
    for (const [userId, reasons] of byUser) {
      plan.set(userId, [...(plan.get(userId) ?? []), { concertId: c.id, reasons }]);
    }
  }
  return plan;
}
