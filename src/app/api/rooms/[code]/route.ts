import { auth } from "@/auth";
import { noStore } from "@/lib/http";
import { clientKey, enforceRateLimit, limiters } from "@/lib/rate-limit";
import { normalizeRoomCode } from "@/lib/rooms/core";
import { getOrCreateGuestKey } from "@/lib/rooms/guest";
import { getRoomState } from "@/lib/rooms/service";

type Ctx = { params: Promise<{ code: string }> };

/** GET /api/rooms/:code — the room as this viewer sees it (polled, and re-fetched on realtime pings). */
export async function GET(req: Request, { params }: Ctx) {
  const code = normalizeRoomCode((await params).code);
  if (!code)
    return Response.json({ error: "Invalid room code" }, { status: 400, headers: noStore });

  const guestKey = await getOrCreateGuestKey();
  const limited = await enforceRateLimit(limiters.roomRead, `${guestKey}:${clientKey(req)}`);
  if (limited) return limited;

  const session = await auth();
  const user = session?.user?.id ? { id: session.user.id, role: session.user.role } : null;
  const state = await getRoomState(code, { guestKey, user });
  if (!state) return Response.json({ error: "Room not found" }, { status: 404, headers: noStore });
  return Response.json(state, { headers: noStore });
}
