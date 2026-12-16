"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/auth";
import { limiters } from "@/lib/rate-limit";
import { cuidSchema, roomCodeSchema, roomTitleSchema } from "@/lib/rooms/core";
import {
  closeRoom,
  createRoom,
  setNowPlaying,
  setRequestStatus,
  type Viewer,
} from "@/lib/rooms/service";

type HostError =
  "unauthenticated" | "rate_limited" | "invalid" | "not_found" | "forbidden" | "closed";
export type HostActionResult<T = null> = { ok: true; data: T } | { ok: false; error: HostError };

/** Every host action: signed in + rate limited. Ownership of the room is checked in the service. */
async function hostGuard(): Promise<
  { error: "unauthenticated" | "rate_limited" } | { user: NonNullable<Viewer["user"]> }
> {
  const session = await auth();
  if (!session?.user?.id) return { error: "unauthenticated" as const };
  if (limiters.actions && !(await limiters.actions.limit(session.user.id)).success)
    return { error: "rate_limited" as const };
  return { user: { id: session.user.id, role: session.user.role } };
}

export async function startRoom(input: unknown): Promise<HostActionResult<{ code: string }>> {
  const g = await hostGuard();
  if ("error" in g) return { ok: false, error: g.error };
  const parsed = z.object({ title: roomTitleSchema }).safeParse(input ?? {});
  if (!parsed.success) return { ok: false, error: "invalid" };
  return { ok: true, data: await createRoom(g.user.id, parsed.data.title) };
}

/** <form action> version used on /room: signs you in first if needed, then opens the host view. */
export async function startRoomFromForm(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) redirect(`/signin?callbackUrl=${encodeURIComponent("/room")}`);
  const result = await startRoom({ title: formData.get("title")?.toString() });
  if (!result.ok) redirect("/room?error=" + result.error);
  redirect(`/room/${result.data.code}/host`);
}

export async function updateRequestStatus(input: unknown): Promise<HostActionResult> {
  const g = await hostGuard();
  if ("error" in g) return { ok: false, error: g.error };
  const parsed = z
    .object({
      code: roomCodeSchema,
      requestId: cuidSchema,
      status: z.enum(["PENDING", "APPROVED", "REJECTED"]),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const r = await setRequestStatus(
    parsed.data.code,
    parsed.data.requestId,
    parsed.data.status,
    g.user,
  );
  return r.ok ? { ok: true, data: null } : r;
}

export async function reportNowPlaying(input: unknown): Promise<HostActionResult> {
  const g = await hostGuard();
  if ("error" in g) return { ok: false, error: g.error };
  const parsed = z.object({ code: roomCodeSchema, songId: cuidSchema.nullable() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const r = await setNowPlaying(parsed.data.code, parsed.data.songId, g.user);
  return r.ok ? { ok: true, data: null } : r;
}

export async function endRoom(input: unknown): Promise<HostActionResult> {
  const g = await hostGuard();
  if ("error" in g) return { ok: false, error: g.error };
  const parsed = z.object({ code: roomCodeSchema }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const r = await closeRoom(parsed.data.code, g.user);
  return r.ok ? { ok: true, data: null } : r;
}
