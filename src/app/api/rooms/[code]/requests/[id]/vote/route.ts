import { z } from "zod";

import { noStore, readJson } from "@/lib/http";
import { clientKey, enforceRateLimit, limiters } from "@/lib/rate-limit";
import { cuidSchema, normalizeRoomCode } from "@/lib/rooms/core";
import { getOrCreateGuestKey } from "@/lib/rooms/guest";
import { setVote } from "@/lib/rooms/service";

type Ctx = { params: Promise<{ code: string; id: string }> };

const bodySchema = z.object({ vote: z.boolean() });

/** POST /api/rooms/:code/requests/:id/vote { vote: true | false } — one vote per guest per song. */
export async function POST(req: Request, { params }: Ctx) {
  const p = await params;
  const code = normalizeRoomCode(p.code);
  const id = cuidSchema.safeParse(p.id);
  if (!code || !id.success)
    return Response.json({ error: "Invalid request" }, { status: 400, headers: noStore });

  const guestKey = await getOrCreateGuestKey();
  const limited =
    (await enforceRateLimit(limiters.roomVote, guestKey)) ??
    (await enforceRateLimit(limiters.roomVoteIp, clientKey(req)));
  if (limited) return limited;

  const body = await readJson(req, bodySchema);
  if ("response" in body) return body.response;

  const outcome = await setVote(code, id.data, body.data.vote, guestKey);
  if (!outcome.ok) {
    const [status, error] =
      outcome.error === "closed"
        ? [410, "This party room has ended"]
        : outcome.error === "not_open"
          ? [409, "Voting is closed for this song"]
          : [404, "Request not found"];
    return Response.json({ error }, { status, headers: noStore });
  }
  return Response.json({ voted: outcome.voted }, { headers: noStore });
}
