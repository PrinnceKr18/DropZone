import { buildIcs } from "@/lib/concerts/ics";
import { getConcertBySlug } from "@/lib/queries/concerts";
import { siteConfig } from "@/lib/site";

export const revalidate = 3600;

/** GET /concerts/:slug/ics — downloadable calendar file. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getConcertBySlug(slug);
  if (!c) return new Response("Not found", { status: 404 });

  const url = `${siteConfig.url}/concerts/${c.slug}`;
  const ics = buildIcs({
    uid: `${c.id}@dropzone`,
    title: c.title,
    description: `${c.artists.map((a) => a.name).join(", ")} live at ${c.venue.name}.${c.isDemo ? " (Demo event — not real.)" : ""}`,
    location: `${c.venue.name}, ${c.venue.address}`,
    url,
    start: c.startsAt,
    end: c.endsAt,
    cancelled: c.status === "CANCELLED",
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${c.slug}.ics"`,
    },
  });
}
