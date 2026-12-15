"use client";

import "leaflet/dist/leaflet.css";

import type { Map as LeafletMap } from "leaflet";
import { useEffect, useRef, useState } from "react";

/**
 * OpenStreetMap via Leaflet, loaded only when the map scrolls into view (keeps
 * Leaflet out of the initial bundle for Lighthouse).
 *
 * `isolate` creates a stacking context so Leaflet's internal z-indexes (400+) can never
 * paint over the fixed YouTube player stage.
 */
export function ConcertMap({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let map: LeafletMap | null = null;
    let cancelled = false;

    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        setState("loading");
        try {
          const L = (await import("leaflet")).default;
          if (cancelled) return;
          map = L.map(el, { scrollWheelZoom: false, attributionControl: true }).setView(
            [lat, lng],
            15,
          );
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          }).addTo(map);
          // CSS marker — avoids Leaflet's default PNG icons (which break under bundlers)
          const icon = L.divIcon({
            className: "",
            html: '<span style="display:block;width:18px;height:18px;border-radius:9999px;background:#ff2e88;border:3px solid #0b0b10;box-shadow:0 0 0 2px #ff2e88,0 0 18px #ff2e88"></span>',
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          });
          L.marker([lat, lng], { icon, title: label, alt: label }).addTo(map);
          setState("ready");
        } catch {
          setState("error");
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      map?.remove();
    };
  }, [lat, lng, label]);

  return (
    <div className="isolate overflow-hidden rounded-xl border border-border">
      <div
        ref={ref}
        role="region"
        aria-label={`Map showing ${label}`}
        className="h-72 w-full bg-secondary"
      >
        {state !== "ready" && (
          <p className="grid h-full place-items-center text-sm text-muted-foreground">
            {state === "error" ? "Map couldn’t load." : "Loading map…"}
          </p>
        )}
      </div>
    </div>
  );
}
