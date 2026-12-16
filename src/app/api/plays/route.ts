import { cookies } from "next/headers";
import { z } from "zod";

import { auth } from "@/auth";
import { cityBySlug } from "@/lib/concerts/cities";
import { db } from "@/lib/db";
import { clientKey, enforceRateLimit, limiters } from "@/lib/rate-limit";

const bodySchema = z.object({
  songId: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z0-9]+$/i),
});

/** POST /api/plays { songId } — counts a play (after ~10s of listening). */
export async function POST(req: Request) {
  const limited = await enforceRateLimit(limiters.plays, clientKey(req));
  if (limited) return limited;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid body" }, { status: 400 });

  const { songId } = parsed.data;
  const exists = await db.song.findUnique({ where: { id: songId }, select: { id: true } });
  if (!exists) return Response.json({ error: "Unknown song" }, { status: 404 });

  const session = await auth();
  const city = (await cookies()).get("dz_city")?.value;
  await db.$transaction([
    db.song.update({ where: { id: songId }, data: { playCount: { increment: 1 } } }),
    db.playEvent.create({
      data: {
        songId,
        userId: session?.user?.id ?? null,
        city: city && cityBySlug(city) ? city : null, // only known city slugs, for the admin dashboard
      },
    }),
  ]);
  return new Response(null, { status: 204 });
}
