import { z } from "zod";

import { parseSongFilter } from "@/lib/music/filters";
import { PAGE_SIZE } from "@/lib/music/constants";
import { searchSongs } from "@/lib/queries/songs";
import { clientKey, enforceRateLimit, limiters } from "@/lib/rate-limit";

const pageSchema = z.object({
  offset: z.coerce.number().int().min(0).max(10_000).catch(0).default(0),
  limit: z.coerce.number().int().min(1).max(50).catch(PAGE_SIZE).default(PAGE_SIZE),
});

/** GET /api/songs?q=&genres=&moods=&eras=&languages=&yearMin=&yearMax=&bpmMin=&bpmMax=&sort=&offset= */
export async function GET(req: Request) {
  const limited = await enforceRateLimit(limiters.search, clientKey(req));
  if (limited) return limited;

  const params = new URL(req.url).searchParams;
  // Zod-validated; invalid fields are dropped rather than failing the whole search.
  const filter = parseSongFilter(params);
  const page = pageSchema.parse({
    offset: params.get("offset") ?? undefined,
    limit: params.get("limit") ?? undefined,
  });

  const result = await searchSongs(filter, page);
  return Response.json(result, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
