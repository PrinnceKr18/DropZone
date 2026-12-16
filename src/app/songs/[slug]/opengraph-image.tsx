import { ImageResponse } from "next/og";

import { OG_SIZE, OgCard } from "@/lib/og";
import { getSetBySlug } from "@/lib/queries/lists";

export const alt = "DROPZONE party set";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function SetOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const set = await getSetBySlug((await params).slug);
  const artists = [...new Set(set?.songs.flatMap((s) => s.artists.map((a) => a.name)) ?? [])].slice(
    0,
    3,
  );
  return new ImageResponse(
    <OgCard
      eyebrow={set ? `Party set · ${set.songs.length} songs` : "Party set"}
      title={set?.title ?? "DROPZONE"}
      subtitle={artists.length ? artists.join(" · ") : undefined}
    />,
    size,
  );
}
