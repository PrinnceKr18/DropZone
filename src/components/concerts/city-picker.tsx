"use client";

import { Loader2, LocateFixed } from "lucide-react";
import { useEffect, useState } from "react";

import { CITIES } from "@/lib/concerts/cities";
import { cn } from "@/lib/utils";
import { hydrateCity, useCity, type DetectResult } from "@/stores/city";

const MESSAGES: Record<Exclude<DetectResult, "ok">, string> = {
  denied: "Location permission was denied — pick your city instead.",
  unsupported: "Your browser can't share location — pick your city instead.",
  far: "You're not near a city we cover yet.",
  error: "Couldn't get your location. Try again or pick a city.",
};

type Props = {
  /** controlled value (e.g. a URL filter); falls back to the remembered city */
  value?: string | null;
  onChange?: (slug: string | null) => void;
  /** label for the "no city" option */
  allLabel?: string;
  className?: string;
};

/** City select + "near me". Choosing a city also remembers it for next time. */
export function CityPicker({ value, onChange, allLabel = "All cities", className }: Props) {
  const remembered = useCity((s) => s.city);
  const setCity = useCity((s) => s.setCity);
  const detect = useCity((s) => s.detect);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(hydrateCity, []);

  const current = value !== undefined ? value : remembered;
  const choose = (slug: string | null) => {
    setMessage(null);
    if (slug) setCity(slug);
    onChange?.(slug);
  };

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">City</span>
          <select
            value={current ?? ""}
            onChange={(e) => choose(e.target.value || null)}
            className="h-11 w-full rounded-full border border-input bg-card px-4 text-sm"
          >
            <option value="">{allLabel}</option>
            {CITIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMessage(null);
            const r = await detect();
            setBusy(false);
            if (r === "ok") onChange?.(useCity.getState().city);
            else setMessage(MESSAGES[r]);
          }}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-input px-4 text-sm hover:border-accent hover:text-accent"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <LocateFixed className="size-4" aria-hidden />
          )}
          <span>Near me</span>
        </button>
      </div>
      <p aria-live="polite" className="min-h-4 px-2 text-xs text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
