import { ImageResponse } from "next/og";

import { OG_SIZE, OgCard } from "@/lib/og";
import { siteConfig } from "@/lib/site";

export const alt = `${siteConfig.name} — Bollywood & Punjabi party sets and live gigs`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <OgCard
      eyebrow="Party sets · Live gigs"
      title="Non-stop Bollywood & Punjabi bangers"
      subtitle={siteConfig.tagline}
    />,
    size,
  );
}
