"use client";

import { useState, useTransition } from "react";

import { setEmailAlerts } from "@/app/actions/library";

export function EmailAlertsToggle({ initial }: { initial: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);

  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
      <span>
        <span className="block font-semibold">Concert emails</span>
        <span className="block text-sm text-muted-foreground">
          {error
            ? "Couldn't save — try again."
            : "One email when a followed artist or city gets a new show. Never more than once a day."}
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={enabled}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          setEnabled(next);
          setError(false);
          start(async () => {
            const r = await setEmailAlerts({ enabled: next }).catch(() => null);
            if (!r?.ok) {
              setEnabled(!next);
              setError(true);
            }
          });
        }}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative h-6 w-10 shrink-0 rounded-full bg-secondary transition-colors peer-checked:bg-neon-pink peer-focus-visible:outline-2 peer-focus-visible:outline-ring after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-foreground after:transition-transform peer-checked:after:translate-x-4"
      />
    </label>
  );
}
