import { ImageResponse } from "next/og";

import { formatEventDate } from "@/lib/concerts/dates";
import { OG_SIZE, OgCard } from "@/lib/og";
import { getConcertBySlug } from "@/lib/queries/concerts";

export const alt = "DROPZONE concert";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function ConcertOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getConcertBySlug((await params).slug);
  return new ImageResponse(
    <OgCard
      eyebrow={c ? `${c.isDemo ? "Demo · " : ""}Live in ${c.venue.city}` : "Live"}
      title={c?.title ?? "DROPZONE concerts"}
      subtitle={c ? `${formatEventDate.format(c.startsAt)} · ${c.venue.name}` : undefined}
    />,
    size,
  );
}
