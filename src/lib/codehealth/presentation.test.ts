import { describe, expect, it } from "vitest";
import {
  chosen,
  excusedByGuard,
  folderOf,
  foldersOf,
  guardsState,
  namesOf,
  newByGuard,
  percent,
  placeOf,
  ranked,
  settled,
  stepped,
} from "./presentation";
import type { Family, GuardsData } from "./types";

function family(
  shape: string,
  kind: Family["kind"],
  saving: number,
  paths: string[],
  inside = "",
): Family {
  return {
    shape,
    kind,
    lines: 6,
    places: paths.length,
    saving,
    same: 0.8,
    members: paths.map((path, index) => ({
      path,
      start: 10 * (index + 1),
      end: 10 * (index + 1) + 6,
      in: inside ? `${inside}${index}.Run` : "",
    })),
    differences: [],
  };
}

const copy = family("aaa", "copy", 90, ["src/Boats/A.cs", "src/Boats/B.cs"]);
const drift = family(
  "bbb",
  "drift",
  10,
  ["src/Sails/C.cs", "src/Boats/D.cs"],
  "Sail",
);
const shape = family("ccc", "shape", 50, ["tools/E.cs", "F.cs"]);

describe("the families as the page lists them", () => {
  it("puts drifted families first, then the most lines saved", () => {
    expect(ranked([copy, shape, drift]).map((f) => f.shape)).toEqual([
      "bbb",
      "aaa",
      "ccc",
    ]);
  });

  it("groups a file by its first two folders", () => {
    expect(folderOf("src/PhobosRadio/Net/Relay.cs")).toBe("src/PhobosRadio");
    expect(folderOf("tools/E.cs")).toBe("tools");
    expect(folderOf("F.cs")).toBe("");
  });

  it("counts each folder once a family, the busiest first", () => {
    expect(foldersOf([copy, drift, shape])).toEqual([
      { folder: "src/Boats", families: 2 },
      { folder: "", families: 1 },
      { folder: "src/Sails", families: 1 },
      { folder: "tools", families: 1 },
    ]);
  });

  it("keeps drifted only, one folder, and words typed", () => {
    const all = [copy, drift, shape];
    const none = { driftedOnly: false, folder: "", filter: "" };
    expect(chosen(all, none)).toHaveLength(3);
    expect(chosen(all, { ...none, driftedOnly: true })).toEqual([drift]);
    expect(chosen(all, { ...none, folder: "src/Boats" })).toEqual([
      copy,
      drift,
    ]);
    expect(chosen(all, { ...none, filter: "sail1" })).toEqual([drift]);
    expect(chosen(all, { ...none, filter: "ccc" })).toEqual([shape]);
  });

  it("names a family by its methods, or by its files where it is in none", () => {
    expect(namesOf(drift)).toBe("Sail0.Run, Sail1.Run");
    expect(namesOf(copy)).toBe("A.cs, B.cs");
    expect(placeOf(copy.members[0])).toBe("src/Boats/A.cs:10–16");
    expect(percent(0.833)).toBe(83);
  });
});

describe("the guards", () => {
  const data: GuardsData = {
    repository: "first-mods",
    files: 3,
    guards: [
      {
        id: "one",
        rule: "Rule one",
        use: "Shared.One",
        pattern: "x",
        files: [],
        strings: false,
        except: [],
        new: 1,
        excused: 0,
      },
      {
        id: "two",
        rule: "Rule two",
        use: "Shared.Two",
        pattern: "y",
        files: [],
        strings: false,
        except: [],
        new: 1,
        excused: 1,
      },
    ],
    new: [
      {
        guard: "two",
        path: "b.cs",
        line: 2,
        text: "y",
        rule: "Rule two",
        use: "Shared.Two",
      },
      {
        guard: "one",
        path: "a.cs",
        line: 1,
        text: "x",
        rule: "Rule one",
        use: "Shared.One",
      },
    ],
    excused: [
      {
        guard: "two",
        path: "c.cs",
        line: 3,
        text: "y",
        why: "the shared place",
      },
    ],
    stale: [],
    unread: [],
    waiting: 2,
  };

  it("says when guards are off, when the file is broken, and otherwise reads them", () => {
    expect(guardsState({ available: false, data: null })).toEqual({
      kind: "off",
    });
    expect(
      guardsState({ available: true, data: { error: "not JSON" } }),
    ).toEqual({
      kind: "broken",
      error: "not JSON",
    });
    expect(guardsState({ available: true, data }).kind).toBe("read");
  });

  it("groups new copies and excused matches under their guard, in the guards' order", () => {
    expect(newByGuard(data).map((g) => g.guard.id)).toEqual(["one", "two"]);
    expect(
      excusedByGuard(data).map((g) => [g.guard.id, g.findings.length]),
    ).toEqual([["two", 1]]);
  });
});

describe("stepping with J and K", () => {
  it("starts at an end and stops at the other", () => {
    expect(stepped(-1, 3, 1)).toBe(0);
    expect(stepped(-1, 3, -1)).toBe(2);
    expect(stepped(2, 3, 1)).toBe(2);
    expect(stepped(1, 3, -1)).toBe(0);
    expect(stepped(-1, 0, 1)).toBe(-1);
  });
});

describe("a reading once the fresh answer is in", () => {
  const failure = { code: "tool_failed" as const, detail: "it stopped" };

  it("takes the fresh answer, and keeps the last one on screen when reading again fails", () => {
    const kept = {
      state: "ready" as const,
      data: 1,
      keptAt: { at: "2026-12-01T00:00:00Z", olderKit: false },
      again: null,
    };
    expect(settled(kept, { state: "ready", data: 2 })).toEqual({
      state: "ready",
      data: 2,
      keptAt: null,
      again: null,
    });
    expect(settled(kept, { state: "failed", failure })).toEqual({
      state: "ready",
      data: 1,
      keptAt: null,
      again: failure,
    });
    expect(
      settled<number>({ state: "reading" }, { state: "failed", failure }),
    ).toEqual({
      state: "failed",
      failure,
    });
  });
});
