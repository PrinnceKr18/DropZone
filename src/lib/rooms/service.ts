import "server-only";
import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { songRowSelect, toSongRow } from "@/lib/queries/songs";
import {
  MAX_OPEN_PER_ROOM,
  MAX_PENDING_PER_GUEST,
  PLAYED_SHOWN,
  ROOM_TTL_HOURS,
  generateRoomCode,
  isRoomOpen,
  rankRequests,
  type RequestStatusValue,
} from "./core";
import { publishRoomUpdate } from "./realtime";
import type { RoomStateDto } from "./types";

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

const OPEN_STATUSES: RequestStatusValue[] = ["PENDING", "APPROVED"];

export type Viewer = {
  guestKey: string | null;
  user: { id: string; role: string } | null;
};

const canHost = (room: { hostId: string }, user: Viewer["user"]) =>
  Boolean(user && (user.id === room.hostId || user.role === "ADMIN"));

// ── reads ──────────────────────────────────────────────────────────────

export async function getRoomMeta(code: string) {
  return db.room.findUnique({
    where: { code },
    select: { id: true, code: true, title: true, hostId: true, isActive: true, expiresAt: true },
  });
}

export async function getRoomState(code: string, viewer: Viewer): Promise<RoomStateDto | null> {
  const room = await db.room.findUnique({
    where: { code },
    select: {
      id: true,
      code: true,
      title: true,
      hostId: true,
      isActive: true,
      expiresAt: true,
      host: { select: { name: true } },
      nowPlaying: { select: songRowSelect },
    },
  });
  if (!room) return null;
  const isHost = canHost(room, viewer.user);

  const requestSelect = {
    id: true,
    guestName: true,
    requestedBy: true,
    votes: true,
    status: true,
    createdAt: true,
    updatedAt: true,
    song: { select: songRowSelect },
  } satisfies Prisma.RoomRequestSelect;

  const [open, played, rejected, myVotes] = await Promise.all([
    db.roomRequest.findMany({
      where: { roomId: room.id, status: { in: OPEN_STATUSES } },
      orderBy: [{ votes: "desc" }, { createdAt: "asc" }],
      take: MAX_OPEN_PER_ROOM,
      select: requestSelect,
    }),
    db.roomRequest.findMany({
      where: { roomId: room.id, status: "PLAYED" },
      orderBy: { updatedAt: "desc" },
      take: PLAYED_SHOWN,
      select: requestSelect,
    }),
    // only the host sees skipped requests (so they can undo)
    isHost
      ? db.roomRequest.findMany({
          where: { roomId: room.id, status: "REJECTED" },
          orderBy: { updatedAt: "desc" },
          take: 20,
          select: requestSelect,
        })
      : Promise.resolve([]),
    viewer.guestKey
      ? db.roomVote.findMany({
          where: { voterKey: viewer.guestKey, request: { roomId: room.id } },
          select: { requestId: true },
        })
      : Promise.resolve([]),
  ]);

  const voted = new Set(myVotes.map((v) => v.requestId));
  const requests = rankRequests([...open, ...played, ...rejected]).map((r) => ({
    id: r.id,
    song: toSongRow(r.song),
    guestName: r.guestName,
    votes: r.votes,
    status: r.status,
    voted: voted.has(r.id),
    mine: viewer.guestKey !== null && r.requestedBy === viewer.guestKey,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return {
    room: {
      code: room.code,
      title: room.title,
      open: isRoomOpen(room),
      expiresAt: room.expiresAt.toISOString(),
      // first name only — guests don't need the host's full name
      hostName: room.host.name?.split(/\s+/)[0] ?? null,
      nowPlaying: room.nowPlaying ? toSongRow(room.nowPlaying) : null,
    },
    requests,
    viewer: {
      isHost,
      pendingCount: requests.filter((r) => r.mine && r.status === "PENDING").length,
    },
  };
}

// ── guest writes ───────────────────────────────────────────────────────

export type RequestOutcome =
  | { ok: true; result: "requested" | "voted" | "already_voted" }
  | {
      ok: false;
      error:
        | "not_found"
        | "closed"
        | "song_not_found"
        | "skipped"
        | "played"
        | "guest_cap"
        | "room_full";
    };

/** Adds one vote; false if this guest had already voted (ON CONFLICT DO NOTHING, no error). */
async function addVote(requestId: string, voterKey: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.roomVote.createMany({
      data: [{ requestId, voterKey }],
      skipDuplicates: true,
    });
    if (count)
      await tx.roomRequest.update({ where: { id: requestId }, data: { votes: { increment: 1 } } });
    return count > 0;
  });
}

async function voteOnExisting(
  existing: { id: string; status: RequestStatusValue },
  guestKey: string,
): Promise<RequestOutcome> {
  if (existing.status === "REJECTED") return { ok: false, error: "skipped" };
  if (existing.status === "PLAYED") return { ok: false, error: "played" };
  const added = await addVote(existing.id, guestKey);
  return { ok: true, result: added ? "voted" : "already_voted" };
}

/** Ask for a song. Asking for a song that's already in the queue counts as a vote for it. */
export async function requestSong(
  code: string,
  input: { songId: string; guestName: string },
  guestKey: string,
): Promise<RequestOutcome> {
  const room = await getRoomMeta(code);
  if (!room) return { ok: false, error: "not_found" };
  if (!isRoomOpen(room)) return { ok: false, error: "closed" };

  const where = { roomId_songId: { roomId: room.id, songId: input.songId } };
  const existing = await db.roomRequest.findUnique({ where, select: { id: true, status: true } });
  let outcome: RequestOutcome;

  if (existing) {
    outcome = await voteOnExisting(existing, guestKey);
  } else {
    const [song, mine, openCount] = await Promise.all([
      db.song.findUnique({ where: { id: input.songId }, select: { id: true } }),
      db.roomRequest.count({
        where: { roomId: room.id, requestedBy: guestKey, status: "PENDING" },
      }),
      db.roomRequest.count({ where: { roomId: room.id, status: { in: OPEN_STATUSES } } }),
    ]);
    if (!song) return { ok: false, error: "song_not_found" };
    if (mine >= MAX_PENDING_PER_GUEST) return { ok: false, error: "guest_cap" };
    if (openCount >= MAX_OPEN_PER_ROOM) return { ok: false, error: "room_full" };

    try {
      await db.roomRequest.create({
        data: {
          roomId: room.id,
          songId: input.songId,
          guestName: input.guestName,
          requestedBy: guestKey,
          votes: 1,
          voteRows: { create: { voterKey: guestKey } },
        },
      });
      outcome = { ok: true, result: "requested" };
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      // someone asked for the same song a moment ago: count ours as a vote
      const raced = await db.roomRequest.findUnique({ where, select: { id: true, status: true } });
      if (!raced) throw e;
      outcome = await voteOnExisting(raced, guestKey);
    }
  }

  if (outcome.ok && outcome.result !== "already_voted") await publishRoomUpdate(room.code);
  return outcome;
}

export type VoteOutcome =
  { ok: true; voted: boolean } | { ok: false; error: "not_found" | "closed" | "not_open" };

export async function setVote(
  code: string,
  requestId: string,
  vote: boolean,
  guestKey: string,
): Promise<VoteOutcome> {
  const room = await getRoomMeta(code);
  if (!room) return { ok: false, error: "not_found" };
  if (!isRoomOpen(room)) return { ok: false, error: "closed" };
  const request = await db.roomRequest.findFirst({
    where: { id: requestId, roomId: room.id },
    select: { id: true, status: true },
  });
  if (!request) return { ok: false, error: "not_found" };
  if (!OPEN_STATUSES.includes(request.status)) return { ok: false, error: "not_open" };

  let changed: boolean;
  if (vote) {
    changed = await addVote(request.id, guestKey);
  } else {
    changed = await db.$transaction(async (tx) => {
      const { count } = await tx.roomVote.deleteMany({
        where: { requestId: request.id, voterKey: guestKey },
      });
      if (count)
        await tx.roomRequest.update({
          where: { id: request.id },
          data: { votes: { decrement: count } },
        });
      return count > 0;
    });
  }
  if (changed) await publishRoomUpdate(room.code);
  return { ok: true, voted: vote };
}

// ── host writes ────────────────────────────────────────────────────────

/** One open room per host: starting a new one closes the old ones. */
export async function createRoom(hostId: string, title: string): Promise<{ code: string }> {
  const previous = await db.room.findMany({
    where: { hostId, isActive: true },
    select: { code: true },
  });
  if (previous.length) {
    await db.room.updateMany({ where: { hostId, isActive: true }, data: { isActive: false } });
    await Promise.all(previous.map((r) => publishRoomUpdate(r.code)));
  }

  const expiresAt = new Date(Date.now() + ROOM_TTL_HOURS * 3600_000);
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = generateRoomCode(randomInt);
    try {
      await db.room.create({ data: { code, title, hostId, expiresAt } });
      return { code };
    } catch (e) {
      if (!isUniqueViolation(e)) throw e; // code collision → try another
    }
  }
  throw new Error("Could not allocate a room code");
}

type HostResult = { ok: true } | { ok: false; error: "not_found" | "forbidden" | "closed" };

type RoomMeta = NonNullable<Awaited<ReturnType<typeof getRoomMeta>>>;

async function hostRoom(
  code: string,
  user: Viewer["user"],
): Promise<{ error: "not_found" | "forbidden" } | { room: RoomMeta }> {
  const room = await getRoomMeta(code);
  if (!room) return { error: "not_found" as const };
  if (!canHost(room, user)) return { error: "forbidden" as const };
  return { room };
}

export async function setRequestStatus(
  code: string,
  requestId: string,
  status: Exclude<RequestStatusValue, "PLAYED">,
  user: Viewer["user"],
): Promise<HostResult> {
  const h = await hostRoom(code, user);
  if ("error" in h) return { ok: false, error: h.error };
  const { count } = await db.roomRequest.updateMany({
    where: { id: requestId, roomId: h.room.id },
    data: { status },
  });
  if (!count) return { ok: false, error: "not_found" };
  await publishRoomUpdate(code);
  return { ok: true };
}

/** Host's player reports the current song; a matching open request is marked played. */
export async function setNowPlaying(
  code: string,
  songId: string | null,
  user: Viewer["user"],
): Promise<HostResult> {
  const h = await hostRoom(code, user);
  if ("error" in h) return { ok: false, error: h.error };
  if (!isRoomOpen(h.room)) return { ok: false, error: "closed" };
  if (songId && !(await db.song.findUnique({ where: { id: songId }, select: { id: true } })))
    return { ok: false, error: "not_found" };
  await db.$transaction([
    db.room.update({ where: { id: h.room.id }, data: { nowPlayingSongId: songId } }),
    ...(songId
      ? [
          db.roomRequest.updateMany({
            where: { roomId: h.room.id, songId, status: { in: OPEN_STATUSES } },
            data: { status: "PLAYED" },
          }),
        ]
      : []),
  ]);
  await publishRoomUpdate(code);
  return { ok: true };
}

export async function closeRoom(code: string, user: Viewer["user"]): Promise<HostResult> {
  const h = await hostRoom(code, user);
  if ("error" in h) return { ok: false, error: h.error };
  await db.room.update({
    where: { id: h.room.id },
    data: { isActive: false, nowPlayingSongId: null },
  });
  await publishRoomUpdate(code);
  return { ok: true };
}
