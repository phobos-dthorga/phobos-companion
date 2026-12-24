import { describe, expect, it } from "vitest";
import {
  changedLately,
  cut,
  leftBehind,
  LONG_VALUE,
  modRows,
  shownChanges,
  shownRows,
  stampTime,
} from "./play";
import type { Change, Owner, Saved } from "./types";

const owner = (name: string, number: string | null = null): Owner => ({
  name,
  packageId: `sample.${name.toLowerCase()}`,
  folder: number ?? name,
  source: number ? "Workshop" : "Local",
  workshopId: number,
});

function saved(key: string, more: Partial<Saved> = {}): Saved {
  return {
    key,
    file: key,
    folder: "",
    label: key,
    state: "active",
    saved: "2026-12-01",
    mod: null,
    likelyOwner: null,
    problem: null,
    count: 1,
    within: null,
    known: false,
    ...more,
  };
}

const change = (at: string | null, name: string): Change => ({
  at,
  file: `Mod_${name}.xml`,
  gone: false,
  from: at ?? "newest",
  written: null,
  mods: [
    {
      key: "k",
      label: name,
      mod: owner(name),
      count: 1,
      values: [
        {
          key: "speed",
          label: "How fast",
          before: "1",
          after: null,
          hidden: false,
        },
      ],
    },
  ],
});

describe("settings in play", () => {
  const files = [
    saved("b1", { mod: owner("Boats", "3000000001"), count: 2, known: true }),
    saved("b2", {
      mod: owner("Boats", "3000000001"),
      saved: "2026-12-09",
      state: "not active",
    }),
    saved("a", { mod: owner("Apples") }),
    saved("old", { state: "not installed", saved: "2025-01-01" }),
    saved("newer", { state: "not installed" }),
  ];

  it("gives a mod one row, whatever files it keeps, and what is left behind apart", () => {
    const rows = modRows(files);
    expect(rows.map((r) => [r.name, r.count, r.saved, r.ours])).toEqual([
      ["Apples", 1, "2026-12-01", false],
      ["Boats", 3, "2026-12-09", true],
    ]);
    expect(leftBehind(files).map((f) => f.key)).toEqual(["newer", "old"]);
  });

  it("filters by whose, by changed lately, and by a name or a Workshop number", () => {
    const rows = modRows(files);
    const names = (chosen: Partial<Parameters<typeof shownRows>[1]>) =>
      shownRows(rows, { whose: "all", lately: null, words: "", ...chosen }).map(
        (r) => r.name,
      );
    expect(names({ whose: "ours" })).toEqual(["Boats"]);
    expect(names({ whose: "others" })).toEqual(["Apples"]);
    expect(names({ words: "3000000001" })).toEqual(["Boats"]);
    expect(names({ lately: new Set(["sample.apples"]) })).toEqual(["Apples"]);
  });

  it("reads a copy's time in the PC's own time", () => {
    expect(stampTime("20261203-120000")).toBe(
      new Date(2026, 11, 3, 12).toISOString(),
    );
    expect(stampTime(null)).toBeNull();
    expect(stampTime("newest")).toBeNull();
  });

  it("counts a change since the last copy, and one of the last two weeks, as lately", () => {
    const now = new Date(2026, 11, 20, 12);
    const found = changedLately(
      [
        change(null, "Apples"),
        change("20261210-120000", "Boats"),
        change("20261101-120000", "Cars"),
      ],
      now,
    );
    expect([...found]).toEqual(["sample.apples", "sample.boats"]);
  });

  it("finds a change by its mod, or by what the setting is called", () => {
    const all = [change(null, "Apples"), change(null, "Boats")];
    expect(shownChanges(all, "boats")).toHaveLength(1);
    expect(shownChanges(all, "how fast")).toHaveLength(2);
    expect(shownChanges(all, "slow")).toHaveLength(0);
  });

  it("cuts a long value, and says so", () => {
    expect(cut("short")).toEqual({ text: "short", cut: false });
    expect(cut("a".repeat(LONG_VALUE + 1)).cut).toBe(true);
  });
});
