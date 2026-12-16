import { ImageResponse } from "next/og";

import { Monogram } from "@/lib/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#0B0B10",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Monogram size={150} />
    </div>,
    size,
  );
}
