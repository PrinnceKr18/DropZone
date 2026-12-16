import "server-only";
import Pusher from "pusher";

import { ROOM_UPDATE_EVENT, roomChannel } from "./core";

const { PUSHER_APP_ID, PUSHER_SECRET, NEXT_PUBLIC_PUSHER_KEY, NEXT_PUBLIC_PUSHER_CLUSTER } =
  process.env;

const pusher =
  PUSHER_APP_ID && PUSHER_SECRET && NEXT_PUBLIC_PUSHER_KEY
    ? new Pusher({
        appId: PUSHER_APP_ID,
        key: NEXT_PUBLIC_PUSHER_KEY,
        secret: PUSHER_SECRET,
        cluster: NEXT_PUBLIC_PUSHER_CLUSTER || "ap2",
        useTLS: true,
      })
    : null;

if (!pusher && process.env.NODE_ENV === "production") {
  console.warn("[rooms] Pusher not configured — party rooms fall back to polling");
}

/**
 * Tell everyone in the room something changed. The event carries no data (no guest names over
 * the wire); clients re-fetch the room state, which is per-viewer anyway ("did I vote?").
 * Never throws: a realtime hiccup must not fail the request that caused it — clients also poll.
 */
export async function publishRoomUpdate(code: string): Promise<void> {
  if (!pusher) return;
  try {
    await pusher.trigger(roomChannel(code), ROOM_UPDATE_EVENT, { at: Date.now() });
  } catch (err) {
    console.error("[rooms] Pusher trigger failed", err);
  }
}
