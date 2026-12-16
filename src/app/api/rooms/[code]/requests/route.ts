import { z } from "zod";

import { noStore, readJson } from "@/lib/http";
import { clientKey, enforceRateLimit, limiters } from "@/lib/rate-limit";
import { cuidSchema, guestNameSchema, normalizeRoomCode } from "@/lib/rooms/core";
import { getOrCreateGuestKey } from "@/lib/rooms/guest";
import { requestSong, type RequestOutcome } from "@/lib/rooms/service";

type Ctx = { params: Promise<{ code: string }> };

const bodySchema = z.object({ songId: cuidSchema, guestName: guestNameSchema });

const ERRORS: Record<Extract<RequestOutcome, { ok: false }>["error"], [number, string]> = {
  not_found: [404, "Room not found"],
  closed: [410, "This party room has ended"],
  song_not_found: [404, "Song not found"],
  skipped: [409, "The host skipped this one"],
  played: [409, "Already played tonight"],
  guest_cap: [429, "You have 3 requests waiting — vote for others until one plays"],
  room_full: [409, "The request list is full right now"],
};

/** POST /api/rooms/:code/requests { songId, guestName } — request a song (or upvote it if already requested). */
export async function POST(req: Request, { params }: Ctx) {
  const code = normalizeRoomCode((await params).code);
  if (!code)
    return Response.json({ error: "Invalid room code" }, { status: 400, headers: noStore });

  const guestKey = await getOrCreateGuestKey();
  const limited =
    (await enforceRateLimit(limiters.roomRequest, guestKey)) ??
    (await enforceRateLimit(limiters.roomRequestIp, clientKey(req)));
  if (limited) return limited;

  const body = await readJson(req, bodySchema);
  if ("response" in body) return body.response;

  const outcome = await requestSong(code, body.data, guestKey);
  if (!outcome.ok) {
    const [status, error] = ERRORS[outcome.error];
    return Response.json({ error, code: outcome.error }, { status, headers: noStore });
  }
  return Response.json(
    { result: outcome.result },
    { status: outcome.result === "requested" ? 201 : 200, headers: noStore },
  );
}
