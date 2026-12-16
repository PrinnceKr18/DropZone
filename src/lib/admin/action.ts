import "server-only";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import type { z } from "zod";

import { limiters } from "@/lib/rate-limit";
import { getAdmin } from "./guard";
import { fieldErrors } from "./schemas";

export type AdminResult<T = null> =
  { ok: true; data: T } | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Which form field a unique-constraint violation belongs to. */
function uniqueField(e: Prisma.PrismaClientKnownRequestError): string {
  const target = e.meta?.target;
  const fields = Array.isArray(target) ? target.map(String) : [String(target ?? "")];
  if (fields.includes("slug")) return "slug";
  if (fields.includes("youtubeId")) return "youtubeId";
  if (fields.includes("name")) return "name";
  return "_form";
}

/**
 * Every admin write goes through here: admin role check (server-side), rate limit, Zod
 * validation, friendly DB errors, and cache revalidation so public ISR pages update.
 */
export async function runAdminAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  fn: (data: z.output<S>, admin: { id: string }) => Promise<T>,
  opts: { revalidate?: boolean } = {},
): Promise<AdminResult<T>> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "Not allowed" };
  if (limiters.admin && !(await limiters.admin.limit(admin.id)).success)
    return { ok: false, error: "Too many changes at once — wait a moment" };

  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: "Please fix the highlighted fields",
      fieldErrors: fieldErrors(parsed.error),
    };

  try {
    const data = await fn(parsed.data, admin);
    // Catalogue edits touch many static pages (sets, genres, artists, concerts, home);
    // admin writes are rare, so refresh the whole ISR cache instead of tracking dependencies.
    if (opts.revalidate !== false) revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (e) {
    if (e instanceof AdminError) return { ok: false, error: e.message, fieldErrors: e.fieldErrors };
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") {
        const field = uniqueField(e);
        return {
          ok: false,
          error: "That value is already taken",
          fieldErrors: { [field]: "Already used by another record" },
        };
      }
      if (e.code === "P2025") return { ok: false, error: "This record no longer exists" };
      if (e.code === "P2003")
        return {
          ok: false,
          error: "It's linked to something that doesn't exist (or is still in use)",
        };
    }
    console.error("[admin] action failed", e);
    return { ok: false, error: "Something went wrong — nothing was saved" };
  }
}

/** Throw inside an admin action for an expected, user-facing failure. */
export class AdminError extends Error {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}
