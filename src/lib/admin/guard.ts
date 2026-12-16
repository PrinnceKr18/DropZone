import "server-only";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";

/**
 * Admin pages: signed-out → sign in; signed-in non-admins get a plain 404 (the admin area's
 * existence isn't advertised). The role comes from the database session, never the client.
 */
export async function requireAdminPage(callbackUrl = "/admin") {
  const session = await auth();
  if (!session?.user?.id) redirect(`/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  if (session.user.role !== "ADMIN") notFound();
  return session.user;
}

/** Admin actions / route handlers: same check, as a value instead of a redirect. */
export async function getAdmin(): Promise<{ id: string } | null> {
  const session = await auth();
  return session?.user?.id && session.user.role === "ADMIN" ? { id: session.user.id } : null;
}
