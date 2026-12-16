"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** The party room this browser is hosting, so party mode and the host page share it. */
type HostRoomState = {
  code: string | null;
  setCode: (code: string | null) => void;
};

export const useHostRoom = create<HostRoomState>()(
  persist(
    (set) => ({
      code: null,
      setCode: (code) => set({ code }),
    }),
    {
      name: "dropzone-host-room",
      storage: createJSONStorage(() => localStorage),
      // rehydrated in an effect by its users, so server and first client render match
      skipHydration: true,
    },
  ),
);
