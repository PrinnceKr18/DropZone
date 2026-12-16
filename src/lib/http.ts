import "server-only";
import type { z } from "zod";

/**
 * Parse a JSON body with a Zod schema. Requiring `application/json` also blocks cross-site
 * form posts: browsers can't send that content type to another origin without a CORS preflight.
 */
export async function readJson<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<{ data: z.output<S> } | { response: Response }> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    return { response: Response.json({ error: "Expected application/json" }, { status: 415 }) };
  const raw = await req.text();
  if (raw.length > 4_000)
    return { response: Response.json({ error: "Body too large" }, { status: 413 }) };
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return { response: Response.json({ error: "Invalid JSON" }, { status: 400 }) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return {
      response: Response.json(
        { error: "Invalid input", issues: parsed.error.issues.map((i) => i.message) },
        { status: 400 },
      ),
    };
  return { data: parsed.data };
}

export const noStore = { "Cache-Control": "private, no-store" } as const;
