import { describe, expect, it } from "vitest";

import { activeFilterCount, parseSongFilter, songFilterToSearchParams } from "./filters";

describe("parseSongFilter", () => {
  it("parses comma lists and numbers", () => {
    const f = parseSongFilter(
      new URLSearchParams("genres=punjabi,bhangra&moods=HYPE&bpmMin=95&sort=bpm"),
    );
    expect(f).toMatchObject({
      genres: ["punjabi", "bhangra"],
      moods: ["HYPE"],
      bpmMin: 95,
      sort: "bpm",
    });
  });
  it("drops only the invalid fields", () => {
    const f = parseSongFilter(new URLSearchParams("yearMin=19&eras=90s&moods=NOPE&q=dil"));
    expect(f.yearMin).toBeUndefined();
    expect(f.moods).toEqual([]);
    expect(f.eras).toEqual(["90s"]);
    expect(f.q).toBe("dil");
  });
  it("falls back to newest for an unknown sort", () => {
    expect(parseSongFilter({ sort: "random" }).sort).toBe("newest");
  });
  it("round-trips through the URL", () => {
    const f = parseSongFilter(
      new URLSearchParams("q=honey&languages=PUNJABI&yearMin=2010&sort=oldest"),
    );
    expect(parseSongFilter(songFilterToSearchParams(f))).toEqual(f);
  });
  it("counts active filters", () => {
    expect(
      activeFilterCount(parseSongFilter({ moods: "HYPE,SAD", bpmMin: "90", bpmMax: "120" })),
    ).toBe(3);
  });
});
