import { describe, expect, it } from "vitest";
import {
  aboveLightest,
  changed,
  EVERY,
  formatTook,
  history,
  measuringCost,
  memoryOfAPage,
  ranked,
  type SpeedRow,
  type SpeedVersion,
} from "./speed";

function row(page: string, over: Partial<SpeedRow> = {}): SpeedRow {
  return {
    page,
    openings: 4,
    left: 0,
    inAllMs: 4_000,
    readyMs: 1_000,
    slowestMs: 2_000,
    readableMs: null,
    readableOpenings: 0,
    runs: 2,
    waitedMs: 0,
    kitMs: 800,
    answerBytes: 1_000,
    drawMs: 30,
    memoryBytes: null,
    windowMs: null,
    scriptsMs: null,
    recordingMs: 0.01,
    ...over,
  };
}

const VERSIONS: SpeedVersion[] = [
  {
    version: "1.0.0",
    last: "2026-12-01",
    pages: [
      row("tests", { openings: 1, readyMs: 400, inAllMs: 400 }),
      row("mods", { readyMs: 5_000, inAllMs: 9_000, memoryBytes: 500 }),
    ],
  },
  {
    version: "1.1.0",
    last: "2026-12-02",
    pages: [
      row("tests", {
        openings: 3,
        left: 2,
        readyMs: 800,
        inAllMs: 20_000,
        slowestMs: 900,
      }),
      row("mods", { readyMs: 3_000, inAllMs: 8_000 }),
    ],
  },
];

describe("how fast pages open (0.208.0)", () => {
  it("counts something to read over versions by the openings that had it, and leaves it out where none did (0.214.0)", () => {
    const versions: SpeedVersion[] = [
      { version: "1.0.0", last: "2026-12-01", pages: [row("tests")] },
      {
        version: "1.1.0",
        last: "2026-12-02",
        pages: [row("tests", { readableMs: 100, readableOpenings: 1 })],
      },
      {
        version: "1.2.0",
        last: "2026-12-03",
        pages: [
          row("tests", { readableMs: 200, readableOpenings: 3 }),
          row("mods"),
        ],
      },
    ];
    const [tests] = ranked(versions, EVERY, "in-all");
    expect([tests.readableMs, tests.readableOpenings]).toEqual([175, 4]);
    expect(ranked(versions, "1.0.0", "in-all")[0].readableMs).toBeNull();
  });

  it("puts the page that cost the most first, by all its waits or by one opening", () => {
    const names = (chosen: string, order: "in-all" | "one") =>
      ranked(VERSIONS, chosen, order).map((one) => one.page);
    expect(names("1.1.0", "in-all")).toEqual(["tests", "mods"]);
    expect(names("1.1.0", "one")).toEqual(["mods", "tests"]);
    expect(names("0.9.0", "one")).toEqual([]);
  });

  it("takes every version together by how many openings each had", () => {
    const every = ranked(VERSIONS, EVERY, "in-all");
    const tests = every.find((one) => one.page === "tests");
    expect(tests).toMatchObject({
      openings: 4,
      left: 2,
      inAllMs: 20_400,
      readyMs: 700,
      slowestMs: 2_000,
    });
    // A version whose memory was not read does not pull the figure down.
    expect(every.find((one) => one.page === "mods")?.memoryBytes).toBe(500);
  });

  it("says a change only when both versions have enough openings and a person could tell", () => {
    const now = row("mods", { readyMs: 3_000 });
    expect(changed(now, undefined)).toEqual({ kind: "none" });
    expect(changed(now, row("mods", { openings: 2 }))).toEqual({
      kind: "few",
    });
    expect(changed(now, row("mods", { readyMs: 3_200 }))).toEqual({
      kind: "same",
    });
    expect(changed(now, row("mods", { readyMs: 5_000 }))).toEqual({
      kind: "faster",
      ms: 2_000,
    });
    expect(changed(now, row("mods", { readyMs: 1_000 }))).toEqual({
      kind: "slower",
      ms: 2_000,
    });
  });

  it("sets a page's memory against the lightest page's", () => {
    const rows = [
      row("a", { memoryBytes: 300 }),
      row("b", { memoryBytes: 100 }),
      row("c"),
    ];
    expect(rows.map((one) => aboveLightest(one, rows))).toEqual([200, 0, null]);
  });

  it("gives a page version by version, and what measuring cost at most", () => {
    expect(history(VERSIONS, "tests").map((one) => one.version)).toEqual([
      "1.1.0",
      "1.0.0",
    ]);
    expect(history(VERSIONS, "atlas")).toEqual([]);
    expect(measuringCost([])).toBe(0);
    expect(measuringCost([row("a"), row("b", { recordingMs: 0.5 })])).toBe(0.5);
  });

  it("writes a time as a person reads it", () => {
    expect(
      [0.0213, 85.4, 1_000, 1_449, 59_960, 125_000].map((ms) =>
        formatTook(ms, "en-AU"),
      ),
    ).toEqual(["0.021 ms", "85 ms", "1 s", "1.4 s", "1 min 0 s", "2 min 5 s"]);
  });
});

describe("what a page holds in memory (0.210.0)", () => {
  const version = (...pages: SpeedRow[]): SpeedVersion[] => [
    { version: "1.0.0", last: "2026-12-01", pages },
  ];

  it("is the middle page's and the heaviest's, above the lightest", () => {
    expect(
      memoryOfAPage(
        version(
          row("home", { memoryBytes: 100 }),
          row("tests", { memoryBytes: 130 }),
          row("mods", { memoryBytes: 300 }),
        ),
      ),
    ).toEqual({ usual: 30, most: 200, page: "mods" });
  });

  it("is not known from fewer than three pages with enough openings", () => {
    expect(
      memoryOfAPage(
        version(
          row("home", { memoryBytes: 100 }),
          row("tests", { memoryBytes: 130 }),
          row("mods", { memoryBytes: 300, openings: 1 }),
        ),
      ),
    ).toBeNull();
  });
});
