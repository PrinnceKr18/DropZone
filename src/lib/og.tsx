// Shared artwork for generated icons and social cards (next/og ImageResponse, edge-safe JSX).
// Original DROPZONE mark: a "DZ" monogram on a pink→cyan gradient — no third-party branding.

export const OG_SIZE = { width: 1200, height: 630 };

export function Monogram({ size }: { size: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: size * 0.22,
        background: "linear-gradient(135deg, #ff2e88 0%, #8b5cf6 55%, #22d3ee 100%)",
        color: "#0B0B10",
        fontSize: size * 0.46,
        fontWeight: 900,
        letterSpacing: -size * 0.03,
      }}
    >
      DZ
    </div>
  );
}

/** 1200×630 social card: eyebrow, big title, optional subtitle. */
export function OgCard({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  const long = title.length > 38;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#0B0B10",
        backgroundImage:
          "radial-gradient(circle at 0% 0%, rgba(255,46,136,.45), transparent 55%), radial-gradient(circle at 100% 100%, rgba(34,211,238,.35), transparent 55%)",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Monogram size={72} />
        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: 6 }}>DROPZONE</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{ fontSize: 28, color: "#22d3ee", textTransform: "uppercase", letterSpacing: 4 }}
        >
          {eyebrow}
        </div>
        <div
          style={{
            fontSize: long ? 64 : 84,
            fontWeight: 900,
            lineHeight: 1.05,
            textTransform: "uppercase",
          }}
        >
          {title.length > 80 ? `${title.slice(0, 77)}…` : title}
        </div>
        {subtitle && <div style={{ fontSize: 30, color: "#c4c4d4" }}>{subtitle}</div>}
      </div>
    </div>
  );
}
