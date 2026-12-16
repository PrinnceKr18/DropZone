import { auth } from "@/auth";
import { db } from "@/lib/db";

/**
 * GET /api/me — the signed-in user + ids of what they liked/saved/follow.
 * Public pages stay static (ISR); personal state is layered on top client-side.
 */
export async function GET() {
  const session = await auth();
  const headers = { "Cache-Control": "private, no-store" };
  if (!session?.user?.id) return Response.json({ user: null }, { headers });

  const userId = session.user.id;
  const [user, likes, saved, follows] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        city: true,
        emailAlerts: true,
      },
    }),
    db.like.findMany({ where: { userId }, select: { songId: true } }),
    db.savedSet.findMany({ where: { userId }, select: { listId: true } }),
    db.follow.findMany({ where: { userId }, select: { artistId: true, city: true } }),
  ]);
  if (!user) return Response.json({ user: null }, { headers });

  return Response.json(
    {
      user,
      likedSongIds: likes.map((l) => l.songId),
      savedListIds: saved.map((s) => s.listId),
      followedArtistIds: follows.flatMap((f) => (f.artistId ? [f.artistId] : [])),
      followedCities: follows.flatMap((f) => (f.city ? [f.city] : [])),
    },
    { headers },
  );
}
