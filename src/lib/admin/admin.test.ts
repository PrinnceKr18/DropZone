import { describe, expect, it } from "vitest";

import { CSV_TEMPLATE, planSongImport, songKey, type ImportLookups } from "./csv-import";
import {
  dateToIstLocal,
  istLocalToDate,
  parseClock,
  parseCsv,
  parseIsoDuration,
  parseYouTubeId,
  slugify,
} from "./parse";
import { concertInputSchema, songInputSchema } from "./schemas";

describe("parseYouTubeId", () => {
  it.each([
    ["dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s", "dQw4w9WgXcQ"],
    ["youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ"],
    ["https://m.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://music.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ])("%s", (input, id) => expect(parseYouTubeId(input)).toBe(id));

  it.each([
    "",
    "hello",
    "https://vimeo.com/123",
    "https://youtube.com/watch?v=short",
    "https://evil.com/watch?v=dQw4w9WgXcQ",
  ])("rejects %s", (input) => expect(parseYouTubeId(input)).toBeNull());
});

describe("durations", () => {
  it("parses ISO-8601 from the Data API", () => {
    expect(parseIsoDuration("PT3M45S")).toBe(225);
    expect(parseIsoDuration("PT1H2M3S")).toBe(3723);
    expect(parseIsoDuration("PT58S")).toBe(58);
    expect(parseIsoDuration("P0D")).toBe(0);
    expect(parseIsoDuration("garbage")).toBeNull();
  });

  it("parses clock strings", () => {
    expect(parseClock("3:45")).toBe(225);
    expect(parseClock("1:02:03")).toBe(3723);
    expect(parseClock("225")).toBe(225);
    expect(parseClock("3:75")).toBeNull();
    expect(parseClock("abc")).toBeNull();
  });
});

describe("slugify", () => {
  it("makes URL-safe slugs", () => {
    expect(slugify("Kala Chashma (From 'Baar Baar Dekho')")).toBe(
      "kala-chashma-from-baar-baar-dekho",
    );
    expect(slugify("  Diljit & AP — Live!  ")).toBe("diljit-and-ap-live");
    expect(slugify("Café Déjà Vu")).toBe("cafe-deja-vu");
    expect(slugify("नमस्ते")).toBe("");
  });
});

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, embedded commas/newlines, CRLF and BOM", () => {
    const text = '﻿a,b,c\r\n"x, y","he said ""hi""","multi\nline"\r\n\r\n1,2,3';
    expect(parseCsv(text)).toEqual([
      ["a", "b", "c"],
      ["x, y", 'he said "hi"', "multi\nline"],
      ["1", "2", "3"],
    ]);
  });
  it("keeps empty trailing fields", () => {
    expect(parseCsv("a,b,\n")).toEqual([["a", "b", ""]]);
  });
});

describe("IST datetime-local", () => {
  it("round-trips 7:30 pm IST", () => {
    const d = istLocalToDate("2026-12-27T19:30")!;
    expect(d.toISOString()).toBe("2026-12-27T14:00:00.000Z");
    expect(dateToIstLocal(d)).toBe("2026-12-27T19:30");
    expect(istLocalToDate("27/12/2026")).toBeNull();
  });
});

const baseSong = {
  title: "Song",
  movie: "",
  year: 2020,
  language: "HINDI",
  bpm: 120,
  energy: 7,
  durationSec: 200,
  hookStartSec: 60,
  hookEndSec: 90,
  youtubeId: null,
  moods: [],
  tags: [],
  artistIds: ["a1"],
  genreIds: [],
  occasionIds: [],
};

describe("songInputSchema", () => {
  it("accepts a valid song and nulls empty movie", () => {
    const r = songInputSchema.safeParse(baseSong);
    expect(r.success).toBe(true);
    expect(r.data?.movie).toBeNull();
  });
  it("validates the hook window", () => {
    expect(songInputSchema.safeParse({ ...baseSong, hookEndSec: 50 }).success).toBe(false);
    expect(songInputSchema.safeParse({ ...baseSong, hookStartSec: 200 }).success).toBe(false);
    expect(songInputSchema.safeParse({ ...baseSong, hookEndSec: 250 }).success).toBe(false);
  });
  it("needs an artist and no duplicates", () => {
    expect(songInputSchema.safeParse({ ...baseSong, artistIds: [] }).success).toBe(false);
    expect(songInputSchema.safeParse({ ...baseSong, artistIds: ["a1", "a1"] }).success).toBe(false);
  });
});

describe("concertInputSchema", () => {
  const base = {
    title: "Show",
    slug: "show",
    startsAt: "2026-12-27T19:30",
    endsAt: "2026-12-27T23:00",
    venueId: "v1",
    posterUrl: "",
    priceMin: 999,
    priceMax: 4999,
    ticketUrl: "https://tickets.example.org/show",
    status: "UPCOMING",
    isDemo: false,
    artistIds: ["a1"],
    genreIds: [],
  };
  it("accepts a valid concert, converting IST times", () => {
    const r = concertInputSchema.safeParse(base);
    expect(r.success).toBe(true);
    expect(r.data?.startsAt.toISOString()).toBe("2026-12-27T14:00:00.000Z");
  });
  it("rejects non-https ticket links, end before start, max < min, foreign images", () => {
    expect(concertInputSchema.safeParse({ ...base, ticketUrl: "http://x.org" }).success).toBe(
      false,
    );
    expect(concertInputSchema.safeParse({ ...base, endsAt: "2026-12-27T18:00" }).success).toBe(
      false,
    );
    expect(concertInputSchema.safeParse({ ...base, priceMax: 10 }).success).toBe(false);
    expect(
      concertInputSchema.safeParse({ ...base, posterUrl: "https://evil.example/p.jpg" }).success,
    ).toBe(false);
  });
});

describe("planSongImport", () => {
  const lookups: ImportLookups = {
    artists: new Map([
      ["diljit-dosanjh", "a1"],
      ["diljit dosanjh", "a1"],
      ["badshah", "a2"],
    ]),
    genres: new Map([["punjabi-pop", "g1"]]),
    occasions: new Map([["wedding-sangeet", "o1"]]),
    songsByYoutube: new Map([["AAAAAAAAAAA", "s1"]]),
    songsByKey: new Map([[songKey("Old Hit", 2018), "s2"]]),
  };
  const header = "title,artists,year,language,bpm,duration,youtube,moods,genres,occasions\n";

  it("plans creates, updates (by video id or title+year) and errors per row", () => {
    const csv =
      header +
      'New One,"Diljit Dosanjh | badshah",2024,punjabi,128,3:30,,hype,punjabi-pop,wedding-sangeet\n' +
      "Renamed,badshah,2019,HINDI,100,200,https://youtu.be/AAAAAAAAAAA,,,\n" +
      "Old Hit,badshah,2018,HINDI,100,200,,,,\n" +
      "Bad Row,Nobody,2018,KLINGON,999,x,nope,LOUD,,\n" +
      "New One,badshah,2024,HINDI,100,200,,,,\n";
    const plan = planSongImport(csv, lookups);
    expect(plan.fileErrors).toEqual([]);
    const [a, b, c, d, e] = plan.rows;
    expect(a).toMatchObject({ line: 2, action: "create" });
    expect(a!.input).toMatchObject({
      artistIds: ["a1", "a2"],
      language: "PUNJABI",
      durationSec: 210,
      moods: ["HYPE"],
      genreIds: ["g1"],
      occasionIds: ["o1"],
      energy: 5,
    });
    expect(b).toMatchObject({ action: "update", songId: "s1" });
    expect(c).toMatchObject({ action: "update", songId: "s2" });
    expect(d!.action).toBe("error");
    expect(d!.errors.join(" ")).toMatch(/Unknown artist "Nobody"/);
    expect(d!.errors.join(" ")).toMatch(/Unknown mood "LOUD"/);
    expect(d!.errors.join(" ")).toMatch(/not a YouTube/);
    expect(e).toMatchObject({ action: "error", errors: ["Same song as line 2"] });
  });

  it("reports missing and unknown columns", () => {
    expect(planSongImport("title,foo\nx,y", lookups).fileErrors).toEqual([
      "Missing column(s): artists, year, language, bpm, duration",
      "Unknown column(s): foo",
    ]);
    expect(planSongImport("", lookups).fileErrors).toEqual(["The file is empty"]);
  });

  it("the downloadable template parses with only lookup errors", () => {
    const plan = planSongImport(CSV_TEMPLATE, lookups);
    expect(plan.fileErrors).toEqual([]);
    expect(
      plan.rows[0]!.errors.every((e) => /Unknown (artist|genre|occasion)|YouTube/.test(e)),
    ).toBe(true);
  });
});

describe("fieldErrors", () => {
  it("keys errors by the form field, skipping the action's wrapper object", async () => {
    const { fieldErrors } = await import("./schemas");
    const { z } = await import("zod");
    const schema = z.object({ id: z.string().nullable(), song: songInputSchema });
    const r = schema.safeParse({ id: null, song: { ...baseSong, title: "", artistIds: [] } });
    expect(r.success).toBe(false);
    expect(fieldErrors(r.error!)).toMatchObject({
      title: expect.any(String),
      artistIds: expect.any(String),
    });
  });
});

describe("mergeUpdate", () => {
  it("keeps current values for blank optional cells and re-validates", async () => {
    const { mergeUpdate } = await import("./csv-import");
    const current = songInputSchema.parse({
      ...baseSong,
      youtubeId: "AAAAAAAAAAA",
      moods: ["HYPE"],
    });
    const incoming = songInputSchema.parse({
      ...baseSong,
      bpm: 140,
      hookStartSec: 0,
      hookEndSec: null,
    });
    const r = mergeUpdate(current, incoming, []);
    expect(r).toMatchObject({
      input: {
        bpm: 140,
        youtubeId: "AAAAAAAAAAA",
        moods: ["HYPE"],
        hookStartSec: 60,
        hookEndSec: 90,
      },
    });
    const filled = mergeUpdate(current, incoming, ["hookStartSec", "hookEndSec"]);
    expect(filled).toMatchObject({ input: { hookStartSec: 0, hookEndSec: null } });
    // a shorter duration in the file makes the kept hook invalid → reported, not saved
    const shorter = songInputSchema.parse({
      ...baseSong,
      durationSec: 80,
      hookStartSec: 0,
      hookEndSec: null,
    });
    expect(mergeUpdate(current, shorter, [])).toHaveProperty("errors");
  });
});
