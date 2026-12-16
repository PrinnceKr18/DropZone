"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/** QR code for the join link, drawn client-side (the qrcode library is loaded on demand). */
export function RoomQr({ url, className }: { url: string; className?: string }) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import("qrcode").then((QR) =>
      QR.toString(url, {
        type: "svg",
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#0b0b12", light: "#ffffff" },
      }).then((out) => {
        if (!cancelled) setSvg(out);
      }),
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <div
      role="img"
      aria-label={`QR code to join: ${url}`}
      className={cn("aspect-square rounded-xl bg-white p-2 [&>svg]:size-full", className)}
      // SVG markup produced by the qrcode library from our own URL — not user HTML
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  );
}
