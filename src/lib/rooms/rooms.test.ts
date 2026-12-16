import { describe, expect, it } from "vitest";

import {
  CODE_ALPHABET,
  CODE_LENGTH,
  cleanGuestName,
  generateRoomCode,
  guestNameSchema,
  isRoomOpen,
  normalizeRoomCode,
  rankRequests,
  roomCodeSchema,
  type RequestStatusValue,
} from "./core";

describe("room codes", () => {
  it("generates codes from the unambiguous alphabet", () => {
    let i = 0;
    const code = generateRoomCode((n) => i++ % n);
    expect(code).toHaveLength(CODE_LENGTH);
    expect(code).toBe(CODE_ALPHABET.slice(0, CODE_LENGTH));
    expect(code).not.toMatch(/[01OIL]/);
  });

  it("normalises what people type", () => {
    expect(normalizeRoomCode(" ab3-xyz ")).toBe("AB3XYZ");
    expect(normalizeRoomCode("abc 234")).toBe("ABC234");
  });

  it("rejects codes that can't exist", () => {
    expect(normalizeRoomCode("ABC12O")).toBeNull(); // 1 and O are not in the alphabet
    expect(normalizeRoomCode("ABCDE")).toBeNull();
    expect(normalizeRoomCode("ABCDEFG")).toBeNull();
    expect(normalizeRoomCode("<scrip")).toBeNull();
    expect(roomCodeSchema.safeParse("abcdef").data).toBe("ABCDEF");
    expect(roomCodeSchema.safeParse("nope").success).toBe(false);
  });
});

describe("guest names", () => {
  it("trims, collapses spaces and strips invisible characters", () => {
    expect(cleanGuestName("  Priya   K \n")).toBe("Priya K");
    expect(cleanGuestName("Ra​hul‮")).toBe("Rahul");
  });

  it("caps at 20 visible characters (emoji count as one)", () => {
    expect(cleanGuestName("x".repeat(50))).toHaveLength(20);
    expect(Array.from(cleanGuestName("🎉".repeat(30))!)).toHaveLength(20);
  });

  it("rejects empty names", () => {
    expect(cleanGuestName("   ")).toBeNull();
    expect(cleanGuestName("​​")).toBeNull();
    expect(guestNameSchema.safeParse(" ").success).toBe(false);
    expect(guestNameSchema.safeParse("Simran").data).toBe("Simran");
  });
});

describe("rankRequests", () => {
  const r = (
    id: string,
    status: RequestStatusValue,
    votes: number,
    created: number,
    updated = 0,
  ) => ({
    id,
    status,
    votes,
    createdAt: new Date(created),
    updatedAt: new Date(updated),
  });

  it("orders approved, then pending by votes, then played, then rejected", () => {
    const out = rankRequests([
      r("rejected", "REJECTED", 9, 1),
      r("pending-low", "PENDING", 1, 1),
      r("played-old", "PLAYED", 5, 1, 100),
      r("pending-high", "PENDING", 7, 5),
      r("approved", "APPROVED", 1, 9),
      r("played-new", "PLAYED", 1, 1, 200),
    ]).map((x) => x.id);
    expect(out).toEqual([
      "approved",
      "pending-high",
      "pending-low",
      "played-new",
      "played-old",
      "rejected",
    ]);
  });

  it("breaks vote ties by who asked first and does not mutate the input", () => {
    const input = [r("later", "PENDING", 3, 20), r("earlier", "PENDING", 3, 10)];
    expect(rankRequests(input).map((x) => x.id)).toEqual(["earlier", "later"]);
    expect(input[0]!.id).toBe("later");
  });
});

describe("isRoomOpen", () => {
  it("is closed when deactivated or expired", () => {
    const now = Date.parse("2026-12-16T12:00:00Z");
    expect(isRoomOpen({ isActive: true, expiresAt: "2026-12-16T13:00:00Z" }, now)).toBe(true);
    expect(isRoomOpen({ isActive: true, expiresAt: "2026-12-16T11:59:59Z" }, now)).toBe(false);
    expect(isRoomOpen({ isActive: false, expiresAt: "2026-12-17T00:00:00Z" }, now)).toBe(false);
  });
});
