import { describe, expect, it } from "vitest";

import { cityBySlug, citySlug, nearestCity } from "./cities";
import { dateRange, istDayKey, istMidnight, overlaps } from "./dates";
import { concertFilterToSearchParams, filterConcerts, parseConcertFilter } from "./filters";
import { buildIcs, googleCalendarUrl, icsEscape, icsFold } from "./ics";
import type { ConcertListItem } from "./types";

// 2026-12-16 is a Wednesday. 10:00 IST = 04:30 UTC.
const wedMorning = new Date("2026-12-16T04:30:00Z");

describe("IST dates", () => {
  it("buckets by IST calendar day, not UTC", () => {
    // 20:00 UTC on the 16th is already 01:30 on the 17th in India
    expect(istDayKey(new Date("2026-12-16T20:00:00Z"))).toBe("2026-12-17");
  });
  it("computes this weekend from a weekday as Fri 00:00 → Mon 00:00 IST", () => {
    const r = dateRange("weekend", wedMorning)!;
    expect(r.start.toISOString()).toBe(istMidnight(2026, 11, 18).toISOString());
    expect(r.end.toISOString()).toBe(istMidnight(2026, 11, 21).toISOString());
  });
  it("starts the weekend now when it's already Saturday", () => {
    const sat = new Date("2026-12-19T12:00:00Z");
    const r = dateRange("weekend", sat)!;
    expect(r.start).toBe(sat);
    expect(r.end.toISOString()).toBe(istMidnight(2026, 11, 21).toISOString());
  });
  it("ends this month at the 1st of next month (year rollover)", () => {
    expect(dateRange("month", wedMorning)!.end.toISOString()).toBe(
      istMidnight(2027, 0, 1).toISOString(),
    );
  });
  it("makes the custom 'to' day inclusive", () => {
    const r = dateRange("custom", wedMorning, "2026-12-20", "2026-12-20")!;
    expect(
      overlaps(
        { startsAt: new Date("2026-12-20T16:00:00Z"), endsAt: new Date("2026-12-20T17:00:00Z") },
        r,
      ),
    ).toBe(true);
    expect(
      overlaps(
        { startsAt: new Date("2026-12-21T00:00:00Z"), endsAt: new Date("2026-12-21T01:00:00Z") },
        r,
      ),
    ).toBe(false);
  });
  it("returns null for all dates", () => expect(dateRange("all", wedMorning)).toBeNull());
});

describe("cities", () => {
  it("slugifies venue city names", () => expect(citySlug(" New Delhi ")).toBe("new-delhi"));
  it("finds the nearest supported city", () => {
    expect(nearestCity(28.5355, 77.391)?.slug).toBe("delhi"); // Noida
    expect(nearestCity(18.5679, 73.9143)?.slug).toBe("pune");
  });
  it("returns nothing when far from every city", () =>
    expect(nearestCity(34.0837, 74.7973)).toBeUndefined()); // Srinagar
  it("looks cities up by slug", () => expect(cityBySlug("goa")?.name).toBe("Goa"));
});

const concert = (over: Partial<ConcertListItem>): ConcertListItem => ({
  id: "c1",
  slug: "c1",
  title: "Show",
  startsAt: new Date("2026-12-19T14:30:00Z"),
  endsAt: new Date("2026-12-19T18:30:00Z"),
  priceMin: 999,
  priceMax: 4999,
  status: "UPCOMING",
  isDemo: true,
  posterUrl: null,
  venue: { name: "V", city: "Jaipur", type: "STADIUM" },
  artists: [{ slug: "diljit-dosanjh", name: "Diljit Dosanjh" }],
  genres: [{ slug: "bhangra", name: "Bhangra" }],
  genreKeys: ["bhangra", "punjabi"],
  ...over,
});

describe("filterConcerts", () => {
  const items = [
    concert({ id: "a" }),
    concert({
      id: "b",
      venue: { name: "C", city: "Mumbai", type: "CLUB" },
      priceMin: 500,
      priceMax: 800,
      genreKeys: ["club-bangers", "dj-party"],
    }),
    concert({
      id: "past",
      startsAt: new Date("2026-12-01T14:30:00Z"),
      endsAt: new Date("2026-12-01T18:30:00Z"),
    }),
    concert({
      id: "jan",
      startsAt: new Date("2027-01-10T14:30:00Z"),
      endsAt: new Date("2027-01-10T18:30:00Z"),
    }),
  ];
  const ids = (q: string) =>
    filterConcerts(items, parseConcertFilter(new URLSearchParams(q)), wedMorning).map((c) => c.id);

  it("hides past events", () => expect(ids("")).toEqual(["a", "b", "jan"]));
  it("filters by city", () => expect(ids("city=mumbai")).toEqual(["b"]));
  it("filters by weekend / month", () => {
    expect(ids("when=weekend")).toEqual(["a", "b"]);
    expect(ids("when=month")).toEqual(["a", "b"]);
  });
  it("matches parent genres", () => expect(ids("genres=punjabi")).toEqual(["a", "jan"]));
  it("matches overlapping price bands", () => {
    expect(ids("priceMax=600")).toEqual(["b"]);
    expect(ids("priceMin=1000")).toEqual(["a", "jan"]);
  });
  it("filters venue types and artists", () => {
    expect(ids("venueTypes=CLUB,ARENA")).toEqual(["b"]);
    expect(ids("artist=nobody")).toEqual([]);
  });
  it("round-trips through the URL", () => {
    const f = parseConcertFilter(
      new URLSearchParams("city=delhi&when=custom&from=2026-12-20&genres=bhangra&view=calendar"),
    );
    expect(parseConcertFilter(concertFilterToSearchParams(f))).toEqual(f);
  });
});

describe("ics", () => {
  const ev = {
    uid: "show@dropzone",
    title: "Punjabi Night; Live, Loud",
    description: "Line one\nLine two",
    location: "Palace Grounds, Bengaluru",
    url: "https://example.com/concerts/show",
    start: new Date("2026-12-27T13:30:00Z"),
    end: new Date("2026-12-27T17:30:00Z"),
  };
  it("escapes special characters", () =>
    expect(icsEscape("a;b,c\nd\\e")).toBe("a\;b\\,c\\nd\\\\e"));
  it("folds long lines to ≤75 octets", () => {
    const folded = icsFold("DESCRIPTION:" + "पंजाबी ".repeat(30));
    for (const line of folded.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(
      folded
        .split("\r\n")
        .slice(1)
        .every((l) => l.startsWith(" ")),
    ).toBe(true);
  });
  it("builds a valid VEVENT in UTC with CRLF endings", () => {
    const ics = buildIcs(ev, new Date("2026-12-15T00:00:00Z"));
    expect(ics).toContain("DTSTART:20261227T133000Z\r\n");
    expect(ics).toContain("SUMMARY:Punjabi Night\; Live\\, Loud");
    expect(ics).toContain("STATUS:CONFIRMED");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
  });
  it("links to Google Calendar with the event window", () => {
    const url = new URL(googleCalendarUrl(ev));
    expect(url.searchParams.get("dates")).toBe("20261227T133000Z/20261227T173000Z");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
  });
});
