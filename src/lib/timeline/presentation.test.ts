import { describe, expect, it } from "vitest";
import {
  byDay,
  canReadAsItStood,
  canShowCode,
  columnsOf,
  crashFacts,
  dayOf,
  isKnownKind,
  KIND_LOOKS,
  laneNamer,
  lanes,
  lookOf,
  mergedFrom,
  OTHER_LOOK,
  partsOf,
  rows,
  runningOn,
  showingFilter,
  stoodEntries,
  tallyOf,
  unlisted,
  withShotDays,
} from "./presentation";
import type { Fact, FactKind, StoodEntry } from "./types";

function fact(kind: FactKind, time: string, extra: Partial<Fact> = {}): Fact {
  return {
    kind,
    time,
    source: "git",
    product: "Thing",
    repository: "repo",
    changelog: "mods/Thing/CHANGELOG.md",
    ...extra,
  };
}

/** Noon UTC, which is the same day in every time zone from UTC−11 to UTC+11. */
const noon = (day: string) => `${day}T12:00:00+00:00`;

describe("the timeline's days", () => {
  it("groups facts by day, newest day and newest fact first", () => {
    const days = byDay([
      fact("version-written", noon("2026-11-01")),
      fact("entries-added", "2026-11-03T11:30:00+00:00"),
      fact("installed", "2026-11-03T12:30:00+00:00", { source: "log" }),
    ]);
    expect(days.map((d) => d.day)).toEqual(["2026-11-03", "2026-11-01"]);
    expect(days[0].facts.map((f) => f.kind)).toEqual([
      "installed",
      "entries-added",
    ]);
  });

  it("keeps only one source when asked", () => {
    const facts = [
      fact("installed", noon("2026-11-03"), { source: "log" }),
      fact("version-written", noon("2026-11-03")),
    ];
    expect(facts.filter(showingFilter("log")).map((f) => f.kind)).toEqual([
      "installed",
    ]);
    expect(facts.filter(showingFilter("git")).map((f) => f.kind)).toEqual([
      "version-written",
    ]);
    expect(facts.filter(showingFilter("all"))).toHaveLength(2);
  });

  it("reads a day in the viewer's own time zone", () => {
    expect(dayOf(noon("2026-11-18"))).toBe("2026-11-18");
    expect(dayOf("not a time")).toBe("not a time");
  });
});

describe("the overview's lanes", () => {
  it("gives each product a lane, most recently active first, with the strongest mark of each day", () => {
    const found = lanes([
      fact("product-started", noon("2026-10-20"), { product: "Old" }),
      fact("product-ended", noon("2026-11-02"), {
        product: "Old",
        mergedInto: "Thing",
      }),
      fact("entries-added", noon("2026-11-05")),
      fact("version-released", noon("2026-11-05")),
      fact("entries-reworded", noon("2026-11-05")),
      fact("encoded", noon("2026-11-06"), {
        product: undefined,
        source: "log",
      }),
    ]);
    expect(found.lanes.map((l) => [l.name, l.ended])).toEqual([
      ["Thing", false],
      ["Old", true],
    ]);
    expect(found.lanes[1].mergedInto).toBe("Thing");
    expect(found.lanes[0].mergedInto).toBeNull();
    expect(mergedFrom(found.lanes, "Thing")).toEqual(["Old"]);
    expect(mergedFrom(found.lanes, "Old")).toEqual([]);
    expect(found.lanes[0].cells.get("2026-11-05")?.strongest).toBe(
      "version-released",
    );
    expect(found.lanes[0].cells.get("2026-11-05")?.facts).toHaveLength(3);
    expect(found.days).toEqual(["2026-10-20", "2026-11-02", "2026-11-05"]);
  });

  it("keeps a renamed product in one lane, under its newest name (0.176.0)", () => {
    // The owner's rename of 14 Dec 2026 split one mod's history into two lanes, one for each name.
    const facts = [
      fact("version-written", noon("2026-11-01"), {
        product: "Old Name",
        productId: "the-mod",
      }),
      // Written to this PC's log before the kit knew the product: no ID, its old name only.
      fact("installed", noon("2026-11-03"), {
        source: "log",
        product: "Old Name",
      }),
      fact("product-renamed", noon("2026-12-14"), {
        product: "New Name",
        productId: "the-mod",
      }),
      fact("version-written", noon("2026-12-14"), { product: "Another" }),
    ];
    const found = lanes(facts);
    expect(found.lanes.map((l) => l.name).sort()).toEqual([
      "Another",
      "New Name",
    ]);
    const renamed = found.lanes.find((l) => l.name === "New Name");
    expect([...(renamed?.cells.keys() ?? [])]).toEqual([
      "2026-11-01",
      "2026-11-03",
      "2026-12-14",
    ]);
    const nameOf = laneNamer(facts);
    expect(facts.map(nameOf)).toEqual([
      "New Name",
      "New Name",
      "New Name",
      "Another",
    ]);
  });

  it("gives every kind a weight, no two the same weight", () => {
    const weights = Object.values(KIND_LOOKS).map((look) => look.weight);
    expect(new Set(weights).size).toBe(weights.length);
  });

  it("shows a kind it has never heard of plainly, weakest of all, and never throws (0.117.1)", () => {
    // The owner's screen note of 28 Nov 2026: a newer kit's kind froze the page, because its look-up threw.
    const unheardOf = "something-new" as FactKind;
    expect(isKnownKind(unheardOf)).toBe(false);
    expect(lookOf(unheardOf)).toBe(OTHER_LOOK);
    expect(lookOf("installed")).toBe(KIND_LOOKS.installed);
    const weights = Object.values(KIND_LOOKS).map((look) => look.weight);
    expect(Math.min(...weights)).toBeGreaterThan(OTHER_LOOK.weight);
    const day = noon("2026-11-27");
    const found = lanes([
      fact(unheardOf, day, { source: "log", mod: "Thing", product: undefined }),
      fact("installed", day, { source: "log" }),
      fact(unheardOf, day, { source: "log" }),
    ]);
    expect(found.lanes[0].cells.get("2026-11-27")?.strongest).toBe("installed");
  });

  it("knows the kinds the kit's history log writes for this PC's upkeep", () => {
    for (const kind of ["backups-packed", "safe-copies", "mod-list-change"])
      expect(isKnownKind(kind)).toBe(true);
  });
});

describe("what a fact offers", () => {
  it("offers the changelog as it stood for a commit, or for a moment on this PC", () => {
    expect(
      canReadAsItStood(
        fact("version-written", noon("2026-11-05"), { commit: "401c6a93" }),
      ),
    ).toBe(true);
    expect(
      canReadAsItStood(
        fact("installed", noon("2026-11-05"), { source: "log", commit: null }),
      ),
    ).toBe(true);
    expect(
      canReadAsItStood(
        fact("encoded", noon("2026-11-05"), {
          source: "log",
          changelog: undefined,
        }),
      ),
    ).toBe(false);
  });

  it("offers code only for a fact from git with its commit", () => {
    expect(
      canShowCode(
        fact("version-written", noon("2026-11-05"), { commit: "401c6a93" }),
      ),
    ).toBe(true);
    expect(
      canShowCode(
        fact("installed", noon("2026-11-05"), {
          source: "log",
          commit: "401c6a93",
        }),
      ),
    ).toBe(false);
    expect(
      canShowCode(
        fact("version-written", noon("2026-11-05"), { commit: null }),
      ),
    ).toBe(false);
  });

  it("counts the entries the kit did not list", () => {
    expect(
      unlisted(
        fact("version-written", noon("2026-11-05"), {
          count: 11,
          entries: new Array(8).fill({ lead: "x", section: "" }),
        }),
      ),
    ).toBe(3);
    expect(unlisted(fact("version-written", noon("2026-11-05")))).toBe(0);
  });

  it("keeps only what changed since, when asked", () => {
    const entries: StoodEntry[] = [
      { section: "", text: "a", lead: "a", since: "kept", now: null },
      { section: "", text: "b", lead: "b", since: "removed", now: null },
    ];
    expect(stoodEntries(entries, true).map((e) => e.lead)).toEqual(["b"]);
    expect(stoodEntries(entries, false)).toHaveLength(2);
  });
});

describe("a day's rows", () => {
  const install = (
    product: string,
    minute: string,
    extra: Partial<Fact> = {},
  ) =>
    fact("installed", `2026-11-18T12:${minute}:10+00:00`, {
      source: "log",
      product,
      ...extra,
    });

  it("makes one row of mods installed together, and keeps the rest apart", () => {
    const found = rows([
      fact("version-written", noon("2026-11-18")),
      install("A", "14"),
      install("B", "14"),
      install("C", "14"),
      install("D", "20"),
      fact("built", "2026-11-18T12:14:00+00:00", {
        source: "log",
        product: undefined,
      }),
    ]);
    expect(
      found.map((r) =>
        r.kind === "single" ? r.fact.kind : r.facts.map((f) => f.product),
      ),
    ).toEqual(["version-written", ["A", "B", "C"], "installed", "built"]);
  });

  it("makes one commit's settings one row, and a new commit a new row", () => {
    const setting = (
      key: string,
      commit: string,
      kind: Fact["kind"] = "setting-added",
    ) =>
      fact(kind, "2026-11-18T10:00:00+00:00", {
        key,
        commit,
        product: "Boats",
      });
    const found = rows([
      setting("A", "c1"),
      setting("B", "c1", "setting-default"),
      setting("C", "c2"),
      fact("version-written", "2026-11-18T09:00:00+00:00"),
    ]);
    expect(
      found.map((r) =>
        r.kind === "settings" ? [r.commit, r.facts.map((f) => f.key)] : r.kind,
      ),
    ).toEqual([["c1", ["A", "B"]], ["c2", ["C"]], "single"]);
    expect(
      canShowCode({
        ...setting("A", "c1"),
        repository: "boats",
        source: "git",
      }),
    ).toBe(true);
  });

  it("never joins two repositories' installs, or facts from git", () => {
    const found = rows([
      install("A", "14"),
      install("B", "14", { repository: "other" }),
    ]);
    expect(found.map((r) => r.kind)).toEqual(["single", "single"]);
    expect(
      rows([
        fact("entries-added", noon("2026-11-18")),
        fact("entries-added", noon("2026-11-18")),
      ]),
    ).toHaveLength(2);
  });
});

describe("what was running", () => {
  const log = (
    kind: FactKind,
    time: string,
    mod: string,
    version: string,
  ): Fact => ({
    kind,
    time,
    source: "log",
    product: mod,
    mod,
    repository: "repo",
    version,
    changelog: `mods/${mod}/CHANGELOG.md`,
  });

  it("gives each mod's last install or go-back up to the end of the day", () => {
    const facts = [
      log("installed", noon("2026-11-18"), "Boats", "1.2.0"),
      log("installed", noon("2026-11-19"), "Boats", "1.3.0"),
      log("went-back", "2026-11-19T12:30:00+00:00", "Boats", "1.2.0"),
      log("installed", noon("2026-11-18"), "Carts", "0.4.0"),
      log("installed", noon("2026-11-20"), "Lamps", "2.0.0"),
      fact("version-written", noon("2026-11-18"), { version: "9.9.9" }),
    ];
    expect(
      runningOn(facts, "2026-11-18").map((r) => [r.name, r.version]),
    ).toEqual([
      ["Boats", "1.2.0"],
      ["Carts", "0.4.0"],
    ]);
    expect(
      runningOn(facts, "2026-11-19").map((r) => [r.name, r.version]),
    ).toEqual([
      ["Boats", "1.2.0"],
      ["Carts", "0.4.0"],
    ]);
    expect(runningOn(facts, "2026-11-17")).toEqual([]);
  });
});

describe("crashes on the Timeline (0.253.0)", () => {
  // As phobos-modkit 1.394.0's `game-files crashes` answers, for a made-up game.
  const crash = {
    time: noon("2026-11-14"),
    file: "a.zip",
    path: "C:\\Sample\\Crashes\\a.zip",
    bytes: 576,
    code: 3221225477,
    says: "Sample Colony crashed: it used memory that was not its own (access violation).",
    nearShutdown: null,
  };

  it("are facts of this PC and of the whole game, each with its sentence and its file", () => {
    const [found] = crashFacts([crash]);
    expect(found).toEqual({
      kind: "crashed",
      time: crash.time,
      source: "log",
      summary: crash.says,
      crash: crash.path,
    });
    expect(showingFilter("log")(found!)).toBe(true);
    expect(showingFilter("git")(found!)).toBe(false);
    expect(partsOf(rows([found!])).map((part) => part.kind)).toEqual(["whole"]);
  });

  it("stand on their own day and give no product a river", () => {
    const facts = [
      fact("version-written", noon("2026-11-13")),
      ...crashFacts([crash]),
    ];
    expect(byDay(facts).map((d) => d.day)).toEqual([
      "2026-11-14",
      "2026-11-13",
    ]);
    expect(lanes(facts).lanes.map((lane) => lane.name)).toEqual(["Thing"]);
  });
});

describe("screenshots on the Timeline (0.32.0)", () => {
  it("gives a day with screenshots and nothing else its place, newest first", () => {
    const fact = {
      kind: "installed",
      time: "2026-11-18T10:00:00Z",
      source: "log",
    } as Fact;
    const days = withShotDays(
      [{ day: "2026-11-18", facts: [fact] }],
      ["2026-11-20", "2026-11-18", "2026-11-01"],
    );
    expect(days.map((d) => d.day)).toEqual([
      "2026-11-20",
      "2026-11-18",
      "2026-11-01",
    ]);
    expect(days[0].facts).toEqual([]);
    expect(days[1].facts).toEqual([fact]);
  });
});

describe("saves on their day", () => {
  it("lists each day's saves newest first, each with the save made just before it", async () => {
    const { savesByDay } = await import("./presentation");
    const day = (unix: number) => (unix < 200 ? "2026-11-28" : "2026-11-29");
    const found = savesByDay(
      [
        { name: "PG3", modified: 300, auto: false },
        { name: "Autosave-1", modified: 150, auto: true },
        { name: "PG2", modified: 100, auto: false },
      ],
      day,
    );
    expect(found.get("2026-11-29")).toEqual([
      { name: "PG3", auto: false, before: "Autosave-1" },
    ]);
    expect(found.get("2026-11-28")).toEqual([
      { name: "Autosave-1", auto: true, before: "PG2" },
      { name: "PG2", auto: false, before: null },
    ]);
  });
});

describe("a day in parts (0.242.0)", () => {
  const at = noon("2026-11-18");
  const facts = [
    fact("installed", at, { source: "log", product: "Boats" }),
    fact("installed", at, { source: "log", product: "Carts" }),
    fact("version-written", noon("2026-11-18"), { product: "Boats" }),
    fact("version-written", "2026-11-18T11:00:00+00:00", { product: "Carts" }),
    fact("entries-added", "2026-11-18T10:00:00+00:00", { product: "Carts" }),
    fact("mod-list-change", at, { source: "log", product: undefined }),
    fact("backed-up", at, { source: "log", product: "Boats" }),
  ];

  it("puts what was done together first, each product next with the busiest first, and quiet things last", () => {
    const parts = partsOf(rows(facts));
    expect(parts.map((part) => [part.kind, part.key])).toEqual([
      ["together", "together"],
      ["product", "Carts"],
      ["product", "Boats"],
      ["whole", "whole"],
      ["background", "background"],
    ]);
    expect(parts.reduce((sum, part) => sum + part.facts, 0)).toBe(facts.length);
  });

  it("fills columns evenly and loses no part", () => {
    const parts = partsOf(rows(facts));
    const found = columnsOf(parts, 3, 4);
    expect(found).toHaveLength(3);
    expect(new Set(found.flat())).toEqual(new Set(parts));
    expect(columnsOf(parts.slice(0, 1), 3, 4)).toHaveLength(1);
    expect(columnsOf([], 2, 4)).toEqual([]);
  });

  it("counts each kind, the most telling first", () => {
    expect(tallyOf(facts)).toEqual([
      { kind: "installed", failed: false, count: 2 },
      { kind: "version-written", failed: false, count: 2 },
      { kind: "mod-list-change", failed: false, count: 1 },
      { kind: "entries-added", failed: false, count: 1 },
      { kind: "backed-up", failed: false, count: 1 },
    ]);
  });

  it("adds up what one fact holds several of, and counts a failed build apart", () => {
    const at = "2026-12-18T10:00:00+00:00";
    expect(
      tallyOf([
        fact("entries-added", at, { count: 12 }),
        fact("entries-added", at),
        fact("built", at, { ok: true }),
        fact("built", at, { ok: false }),
        fact("built", at, { ok: false }),
      ]),
    ).toEqual([
      { kind: "entries-added", failed: false, count: 13 },
      { kind: "built", failed: false, count: 1 },
      { kind: "built", failed: true, count: 2 },
    ]);
  });

  it("keeps one commit's settings with the mod each belongs to", () => {
    const at = "2026-12-02T10:00:00+00:00";
    const setting = (product: string) =>
      fact("setting-added", at, { product, commit: "abc" });
    const found = rows([
      setting("Medical"),
      setting("Framework"),
      setting("Medical"),
    ]);
    expect(
      found.map((row) => (row.kind === "settings" ? row.facts.length : 0)),
    ).toEqual([2, 1]);
  });
});

describe("a product that ended (0.242.0)", () => {
  const day = (n: number) =>
    `2026-11-${String(n).padStart(2, "0")}T10:00:00+00:00`;
  const lane = (found: ReturnType<typeof lanes>, name: string) =>
    found.lanes.find((one) => one.name === name);

  it("joins what it merged into under the name that has now", () => {
    const facts = [
      fact("product-started", day(1), { product: "Core", productId: "c" }),
      fact("product-started", day(1), { product: "Old" }),
      fact("product-ended", day(5), { product: "Old", mergedInto: "Core" }),
      fact("product-renamed", day(9), { product: "Kernel", productId: "c" }),
    ];
    expect(lane(lanes(facts), "Old")?.mergedInto).toBe("Kernel");
  });

  it("has ended also when only this PC's facts are shown", () => {
    const all = [
      fact("installed", day(20), { product: "Old", source: "log" }),
      fact("product-ended", day(25), { product: "Old", mergedInto: "Core" }),
      fact("installed", day(28), { product: "Core", source: "log" }),
    ];
    const found = lanes(
      all.filter((one) => one.source === "log"),
      all,
    );
    expect(lane(found, "Old")).toMatchObject({
      ended: true,
      mergedInto: "Core",
    });
    expect(lane(found, "Core")?.ended).toBe(false);
  });
});
