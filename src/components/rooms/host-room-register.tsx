"use client";

import { useEffect } from "react";

import { useHostRoom } from "@/stores/host-room";

/** Remembers the room this browser hosts, so party mode can show its QR code and requests. */
export function HostRoomRegister({ code }: { code: string }) {
  useEffect(() => {
    void Promise.resolve(useHostRoom.persist.rehydrate()).then(() =>
      useHostRoom.getState().setCode(code),
    );
  }, [code]);
  return null;
}
