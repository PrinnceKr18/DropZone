"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ROOM_UPDATE_EVENT, roomChannel } from "@/lib/rooms/core";
import type { RoomStateDto } from "@/lib/rooms/types";

const PUSHER_KEY = process.env.NEXT_PUBLIC_PUSHER_KEY;
const PUSHER_CLUSTER = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap2";

/** With realtime, polling is only a safety net; without it, polling is the transport. */
const POLL_MS = PUSHER_KEY ? 30_000 : 4_000;

export type RoomFeed = {
  state: RoomStateDto | null;
  error: "not_found" | "network" | null;
  live: boolean;
  refresh: () => Promise<void>;
};

export function useRoomFeed(code: string, initial: RoomStateDto | null = null): RoomFeed {
  const [state, setState] = useState<RoomStateDto | null>(initial);
  const [error, setError] = useState<RoomFeed["error"]>(null);
  const [live, setLive] = useState(false);
  const inFlight = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    inFlight.current?.abort();
    const ctrl = new AbortController();
    inFlight.current = ctrl;
    try {
      const res = await fetch(`/api/rooms/${code}`, { signal: ctrl.signal, cache: "no-store" });
      if (res.status === 404) return setError("not_found");
      if (!res.ok) return setError("network");
      setState((await res.json()) as RoomStateDto);
      setError(null);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("network");
    }
  }, [code]);

  // polling (paused while the tab is hidden; catches up on return)
  useEffect(() => {
    void refresh();
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (!timer) timer = setInterval(() => void refresh(), POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else {
        void refresh();
        start();
      }
    };
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      inFlight.current?.abort();
    };
  }, [refresh]);

  // realtime pings (Pusher), loaded lazily so guests without it don't pay for the bundle
  useEffect(() => {
    if (!PUSHER_KEY) return;
    let cancelled = false;
    let cleanup = () => {};
    let debounce: ReturnType<typeof setTimeout> | undefined;
    void import("pusher-js").then(({ default: Pusher }) => {
      if (cancelled) return;
      const client = new Pusher(PUSHER_KEY, { cluster: PUSHER_CLUSTER });
      const channel = client.subscribe(roomChannel(code));
      // bursts of votes → one re-fetch
      channel.bind(ROOM_UPDATE_EVENT, () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => void refresh(), 250);
      });
      client.connection.bind("state_change", (s: { current: string }) =>
        setLive(s.current === "connected"),
      );
      cleanup = () => {
        clearTimeout(debounce);
        client.unsubscribe(roomChannel(code));
        client.disconnect();
      };
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [code, refresh]);

  return { state, error, live, refresh };
}
