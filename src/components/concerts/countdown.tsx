"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

/** Live countdown to the show. Renders nothing on the server to avoid a hydration mismatch. */
export function Countdown({
  startsAt,
  endsAt,
  cancelled,
}: {
  startsAt: Date;
  endsAt: Date;
  cancelled: boolean;
}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (now == null || cancelled) return <div className="h-16" aria-hidden />;
  if (now >= endsAt.getTime())
    return <p className="text-muted-foreground">This event has ended.</p>;
  if (now >= startsAt.getTime())
    return (
      <p className="font-display text-3xl tracking-wide text-neon-pink uppercase">Happening now</p>
    );

  const { d, h, m, s } = parts(startsAt.getTime() - now);
  const units = [
    ["days", d],
    ["hrs", h],
    ["min", m],
    ["sec", s],
  ] as const;
  return (
    <div
      role="timer"
      aria-label={`Starts in ${d} days, ${h} hours and ${m} minutes`}
      className="flex gap-2"
    >
      {units.map(([label, v]) => (
        <div key={label} className="w-16 rounded-lg bg-secondary py-2 text-center">
          <span className="block font-display text-3xl leading-none tabular-nums" aria-hidden>
            {String(v).padStart(2, "0")}
          </span>
          <span
            className="text-[0.65rem] tracking-wider text-muted-foreground uppercase"
            aria-hidden
          >
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
