import { z } from "zod";

/** No 0/O, 1/I/L — codes get read out loud across a noisy room. */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;
const CODE_RE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Rooms close themselves this long after creation. */
export const ROOM_TTL_HOURS = 12;
/** Open (pending) requests one guest may have at a time. */
export const MAX_PENDING_PER_GUEST = 3;
/** Open requests (pending + approved) a room holds before it stops taking new ones. */
export const MAX_OPEN_PER_ROOM = 100;
/** Played songs still shown to guests. */
export const PLAYED_SHOWN = 10;

/** `randomInt(n)` must return a uniform integer in [0, n). Injected so tests are deterministic. */
export function generateRoomCode(randomInt: (n: number) => number): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

/** " ab3-xyz " → "AB3XYZ"; null when it can't be a room code. */
export function normalizeRoomCode(raw: string): string | null {
  const code = raw.toUpperCase().replace(/[\s-]/g, "");
  return CODE_RE.test(code) ? code : null;
}

export const roomCodeSchema = z.string().transform((s, ctx) => {
  const code = normalizeRoomCode(s);
  if (!code) {
    ctx.addIssue({ code: "custom", message: "Invalid room code" });
    return z.NEVER;
  }
  return code;
});

/**
 * Guest display names: trimmed, single spaces, no control / zero-width / bidi characters,
 * 1–20 characters (counted as user-visible characters so emoji names work).
 */
export function cleanText(raw: string, max: number): string | null {
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁩﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const chars = Array.from(cleaned);
  if (chars.length === 0) return null;
  return chars.slice(0, max).join("").trim();
}

export const cleanGuestName = (raw: string) => cleanText(raw, 20);

export const roomTitleSchema = z
  .string()
  .max(200)
  .optional()
  .transform((s) => (s && cleanText(s, 40)) || "Party Room");

export const guestNameSchema = z
  .string()
  .max(200)
  .transform((s, ctx) => {
    const name = cleanGuestName(s);
    if (!name) {
      ctx.addIssue({ code: "custom", message: "Enter your name" });
      return z.NEVER;
    }
    return name;
  });

export const cuidSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9]+$/i);

export const requestStatusSchema = z.enum(["PENDING", "APPROVED", "REJECTED", "PLAYED"]);
export type RequestStatusValue = z.infer<typeof requestStatusSchema>;

type Rankable = {
  status: RequestStatusValue;
  votes: number;
  createdAt: Date | string;
  updatedAt: Date | string;
};

const time = (d: Date | string) => (typeof d === "string" ? Date.parse(d) : d.getTime());
const STATUS_ORDER: Record<RequestStatusValue, number> = {
  APPROVED: 0,
  PENDING: 1,
  PLAYED: 2,
  REJECTED: 3,
};

/**
 * Queue order shown to everyone: host-approved first, then pending — each by votes (desc),
 * ties to whoever asked first. Played songs follow, most recent first. Rejected go last.
 */
export function rankRequests<T extends Rankable>(requests: T[]): T[] {
  return [...requests].sort((a, b) => {
    const s = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (s !== 0) return s;
    if (a.status === "PLAYED" || a.status === "REJECTED")
      return time(b.updatedAt) - time(a.updatedAt);
    return b.votes - a.votes || time(a.createdAt) - time(b.createdAt);
  });
}

export function isRoomOpen(
  room: { isActive: boolean; expiresAt: Date | string },
  now = Date.now(),
) {
  return room.isActive && time(room.expiresAt) > now;
}

export const roomChannel = (code: string) => `room-${code}`;
export const ROOM_UPDATE_EVENT = "update";
