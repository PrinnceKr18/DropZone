"use client";

import { useEffect } from "react";

import { usePlayer } from "@/stores/player";

const SEEK_STEP_SEC = 10;

/** Space play/pause · ←/→ seek ±10s · N next · P previous · Q queue · M mute */
export function usePlayerShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      // never hijack typing, or keys that a focused control already handles
      if (t?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === " " && t?.closest("button, a, [role='button']")) return;

      const s = usePlayer.getState();
      if (s.index < 0) return;

      switch (e.key) {
        case " ":
          s.togglePlay();
          break;
        case "ArrowRight":
          s.seekBy(SEEK_STEP_SEC);
          break;
        case "ArrowLeft":
          s.seekBy(-SEEK_STEP_SEC);
          break;
        case "n":
        case "N":
          s.next();
          break;
        case "p":
        case "P":
          s.prev();
          break;
        case "q":
        case "Q":
          s.setQueueOpen(!s.queueOpen);
          break;
        case "m":
        case "M":
          s.toggleMute();
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
