import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PartyMode } from "@/components/player/party-mode";
import { getSetBySlug } from "@/lib/queries/lists";

type Props = { params: Promise<{ id: string }> };

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (id === "now") return { title: "Party mode", robots: { index: false } };
  const set = await getSetBySlug(id);
  return set
    ? { title: `${set.title} — party mode`, alternates: { canonical: `/songs/${set.slug}` } }
    : {};
}

/** Full-screen party mode. `/set/now` shows whatever is playing; `/set/<slug>` a specific set. */
export default async function PartyModePage({ params }: Props) {
  const { id } = await params;
  if (id === "now") return <PartyMode set={null} />;
  const set = await getSetBySlug(id);
  if (!set) notFound();
  return <PartyMode set={{ slug: set.slug, title: set.title, songs: set.songs }} />;
}
