import { describe, expect, it } from "vitest";
import {
  askingCount,
  concerns,
  faultsOf,
  figures,
  formatDay,
  howOften,
  lastSighting,
  onlyWordsLeft,
  onShelf,
  partsSummary,
  plainText,
  shelfCount,
  shelfOf,
  spotRows,
  steps,
  takenBack,
  yours,
} from "./presentation";
import type { PartCheck, Sighting, Standing, TestList, TestRow } from "./types";

function part(name: string, extra: Partial<PartCheck> = {}): PartCheck {
  return {
    name,
    state: "none",
    seen: 0,
    expected: [],
    off: [],
    stale: 0,
    stale_version: "",
    ...extra,
  };
}

describe("judged evidence (kit 1.19.0)", () => {
  const offNote = {
    key: "vehicles.grid-hook-up",
    time: "2026-11-18T03:02:35Z",
    mod: "D'thorga Framework",
    version: "0.137.2",
    detail: "M2A3 Bradley: 0 W",
    on: "",
    kind: "",
    variant: "",
    values: { loadsA: 0, W: 0.09 },
  };

  it("sends a row whose notes don't stand as evidence to be looked into", () => {
    const hollow = baseRow({
      parts: [
        part("the turret on the grid", {
          state: "off",
          off: [offNote],
          expected: ["W >= 500", "loadsA >= 20"],
        }),
      ],
    });
    expect(shelfOf(hollow)).toBe("check");
    expect(concerns(hollow)).toEqual([
      {
        kind: "off",
        part: "the turret on the grid",
        saw: "loadsA 0, W 0.09",
        expects: "W >= 500; loadsA >= 20",
      },
    ]);
  });

  it("names a sighting older than its row, and a note out of order", () => {
    const row = baseRow({
      parts: [
        part("a turbine's warning", {
          state: "stale",
          stale_version: "0.129.0",
        }),
      ],
      order_problems: [
        {
          rule: "a turbine warns first",
          row: "69",
          on: "Abrams1",
          kind: "M1A2Abrams",
          time: "t",
          detail: "M1A2 Abrams: too weak to light",
        },
      ],
    });
    expect(concerns(row).map((c) => c.kind)).toEqual(["stale", "order"]);
    expect(concerns(row)[1]).toMatchObject({ on: "M1A2Abrams" });
  });

  it("says when the notes themselves say a part went wrong", () => {
    const row = baseRow({
      parts: [part("a boiler's steam", { state: "fault" })],
    });
    expect(concerns(row)).toEqual([
      { kind: "fault", part: "a boiler's steam" },
    ]);
  });

  it("says which parts were seen and which are still to see", () => {
    const row = baseRow({
      parts: [
        part("tracked", { state: "seen", seen: 2 }),
        part("locked on"),
        part("a missile coming", { state: "expected", seen: 1 }),
      ],
    });
    expect(partsSummary(row)).toEqual({
      seen: ["tracked", "a missile coming"],
      missing: ["locked on"],
      total: 3,
    });
    expect(partsSummary(baseRow({ parts: [part("")] }))).toBeNull();
    expect(partsSummary(baseRow())).toBeNull();
  });

  it("writes figures in name order, and nothing for none", () => {
    expect(figures({ W: 960, chargingA: 4 })).toBe("chargingA 4, W 960");
    expect(figures(undefined)).toBe("");
  });

  it("counts notes no row names as their own shelf", () => {
    const list: TestList = {
      repository: "r",
      title: "",
      rows: [baseRow()],
      unrowed: [
        { key: "a", count: 1, last: "t", detail: "", decision: null, note: "" },
        {
          key: "b",
          count: 2,
          last: "t",
          detail: "",
          decision: "no-row",
          note: "",
        },
      ],
      order_problems: [],
      command_line: "",
    };
    expect(shelfCount([list], "unrowed")).toBe(2);
    expect(shelfCount([list], "waiting")).toBe(1);
  });
});

function baseRow(extra: Partial<TestRow> = {}): TestRow {
  return {
    id: "149",
    section: "",
    title: "The grid runs a parked vehicle",
    status: "open",
    cells: {},
    seen: [],
    evidence_keys: [],
    verdict: null,
    pending: null,
    ...extra,
  };
}

function sighting(last: string, detail = "M1A2"): Sighting {
  return {
    key: "vehicles.field-refit",
    first: last,
    last,
    count: 1,
    mod: "D'thorga Framework",
    version: "0.118.0",
    detail,
  };
}

function row(extra: Partial<TestRow> = {}): TestRow {
  return {
    id: "127",
    section: "The ones that matter",
    title: "Re-fitting a track in the field",
    status: "open",
    cells: {
      "#": "127",
      "What it proves": "**Re-fitting a track** (Framework 0.116.0)",
      "What to do": "Destroy a track, press **Field repairs**",
      "What passes": "A mechanic re-fits it to 25% \\| slowly",
    },
    seen: [],
    evidence_keys: ["vehicles.field-refit"],
    verdict: null,
    pending: null,
    ...extra,
  };
}

describe("seen often (kit 1.293.0)", () => {
  const steady = (often: boolean, saves = 2, things = 5) => ({
    notes: 14,
    days: 5,
    saves,
    things,
    often,
    short: often ? [] : ["2 of 3 days"],
  });

  it("puts a row seen often, and not accepted, with those seen once", () => {
    const seen = [sighting("2026-11-17T10:00:00Z")];
    expect(shelfOf(row({ seen, steady: steady(true) }))).toBe("seen");
    expect(shelfOf(row({ seen, steady: steady(false) }))).toBe("seen");
    expect(shelfOf(row({ seen }))).toBe("seen");
  });

  it("never lets seen often outrank your verdict", () => {
    const judged = row({
      seen: [sighting("2026-11-17T10:00:00Z")],
      steady: steady(true),
      verdict: { verdict: "failed", time: "t", note: "" },
      pending: "**Failed: the owner, 17 Nov 2026.**",
    });
    expect(shelfOf(judged)).toBe("judged");
  });

  it("says saves where the notes name them, else things, else neither", () => {
    expect(howOften(steady(true))?.where).toBe("saves");
    expect(howOften(steady(true, 0))?.where).toBe("things");
    expect(howOften(steady(true, 0, 0))?.where).toBe("none");
    expect(howOften(null)).toBeNull();
  });
});

describe("accepted rows (kit 1.315.0 and 1.334.0; phobos-rimworld's slice ta-s5)", () => {
  const seen = [sighting("2026-12-20T10:00:00Z")];
  const standing = (extra: Partial<Standing> = {}): Standing => ({
    way: null,
    text: null,
    but_for: {},
    owner: {},
    claims: 0,
    claims_state: "checked",
    short: {},
    taken_back: false,
    by_owner: false,
    mod: "D'thorga Framework",
    version: "0.877.0",
    last: "2026-12-20T10:00:00Z",
    faults: [],
    ...extra,
  });
  const fault = (time: string, text: string) => ({
    kind: "failed" as const,
    mod: "D'thorga Framework",
    version: "0.878.0",
    time,
    text,
  });
  const list = (rows: TestRow[], spot: string[] = []): TestList => ({
    repository: "r",
    title: "t",
    rows,
    unrowed: [],
    order_problems: [],
    spot_check: {
      week: "2026-W52",
      a_week: 3,
      rows: spot,
      answered: 0,
      recent: { asked: 0, no: 0, of: 12, stop: 3 },
      stopped: false,
    },
    command_line: "",
  });

  it("stands apart from passed, and asks nothing more", () => {
    for (const way of ["proof", "often"] as const)
      expect(shelfOf(row({ seen, standing: standing({ way }) }))).toBe(
        "accepted",
      );
  });

  it("brings what only the owner can judge to them, accepted by proof or only seen", () => {
    const owner = { "the bars sit level": "look" as const };
    const proven = row({
      seen,
      standing: standing({ way: "proof", owner, but_for: owner }),
    });
    expect(shelfOf(proven)).toBe("look");
    expect(yours(proven)).toEqual([["the bars sit level", "look"]]);
    expect(shelfOf(row({ seen, standing: standing({ owner }) }))).toBe("look");
    // Nothing to look at yet: it never ran.
    expect(shelfOf(row({ standing: standing({ owner }) }))).toBe("waiting");
  });

  it("reads a look from an older kit, which names only those left on a proven row", () => {
    const old = standing({ way: "proof", but_for: { "it glows": "look" } });
    delete old.owner;
    expect(shelfOf(row({ seen, standing: old }))).toBe("look");
  });

  it("shelves a row taken back, with its newest fault first", () => {
    const back = row({
      seen,
      standing: standing({
        taken_back: true,
        faults: [fault("a", "old"), fault("b", "new")],
      }),
    });
    expect(shelfOf(back)).toBe("back");
    expect(faultsOf(back).map((f) => f.text)).toEqual(["new", "old"]);
    expect(faultsOf(row({ standing: standing() }))).toEqual([]);
  });

  it("takes a row back at once on the owner's word", () => {
    const one = row({ seen, standing: standing({ way: "often" }) });
    one.standing = takenBack(one);
    expect(shelfOf(one)).toBe("back");
    expect(takenBack(row())).toBeUndefined();
  });

  it("asks only for looks and the week's spot check, never for rows waiting for play", () => {
    const rows = [
      row({ id: "1", seen, standing: standing({ way: "often" }) }),
      row({ id: "2", seen, standing: standing({ way: "often" }) }),
      row({ id: "3", seen, standing: standing({ owner: { a: "sound" } }) }),
      row({ id: "4", seen }),
      row({ id: "5" }),
    ];
    // Row 9 is not in the list, and row 4 is no longer accepted: neither is asked about.
    const drawn = list(rows, ["2", "9", "4"]);
    expect(spotRows(drawn).map((r) => r.id)).toEqual(["2"]);
    expect(askingCount([drawn])).toBe(2);
    expect(shelfCount([drawn], "accepted")).toBe(2);
  });

  it("puts a proven row's look first, then what is seen or heard, then words to read, and counts ten at most", () => {
    const words = { a: "words" as const };
    const look = { b: "look" as const };
    const rows = [
      row({ id: "1", seen, standing: standing({ owner: words }) }),
      row({ id: "2", seen, standing: standing({ owner: look }) }),
      row({
        id: "3",
        seen,
        standing: standing({ way: "proof", owner: look, but_for: look }),
      }),
    ];
    expect(onShelf(rows, "look").map((r) => r.id)).toEqual(["3", "2", "1"]);
    const many = Array.from({ length: 30 }, (_, n) => ({
      ...rows[1]!,
      id: `${n}`,
    }));
    expect(askingCount([list(many)])).toBe(10);
  });

  it("reads an accepted row's wording last, draws it in the spot check, and counts it once (0.223.0)", () => {
    const words = { a: "words" as const };
    const left = (way: "proof" | "often", id: string) =>
      row({
        id,
        seen,
        standing: standing({ way, owner: words, but_for: words }),
      });
    const look = row({
      id: "3",
      seen,
      standing: standing({ owner: { b: "look", c: "words" } }),
    });
    const rows = [left("often", "1"), left("proof", "2"), look];
    expect(rows.map(shelfOf)).toEqual(["look", "look", "look"]);
    expect(rows.map(onlyWordsLeft)).toEqual([true, true, false]);
    expect(onShelf(rows, "look").map((r) => r.id)).toEqual(["3", "1", "2"]);
    const drawn = list(rows, ["1", "3"]);
    expect(spotRows(drawn).map((r) => r.id)).toEqual(["1"]);
    expect(askingCount([drawn])).toBe(3);
    // Judged, or taken back, it is asked about no more.
    rows[0]!.standing = takenBack(rows[0]!);
    expect(spotRows(drawn)).toEqual([]);
  });
});

describe("shelves", () => {
  it("puts a row the game has seen working first", () => {
    expect(shelfOf(row({ seen: [sighting("2026-11-17T10:00:00Z")] }))).toBe(
      "seen",
    );
  });

  it("puts your own verdict above everything the test list says", () => {
    const judged = row({
      status: "passed",
      verdict: { verdict: "failed", time: "t", note: "" },
      pending:
        "**Failed: the owner, 17 Nov 2026, through D'thorga Companion.**",
    });
    expect(shelfOf(judged)).toBe("judged");
  });

  it("moves a verdict the test list already holds to done", () => {
    const written = row({
      status: "passed",
      verdict: { verdict: "passed", time: "t", note: "" },
      pending: null,
    });
    expect(shelfOf(written)).toBe("done");
  });

  it("leaves a passed or failed row on the done shelf", () => {
    expect(shelfOf(row({ status: "passed" }))).toBe("done");
    expect(shelfOf(row({ status: "failed" }))).toBe("done");
  });

  it("never asks of a row the test list has closed, however often it was seen (kit 1.334.0)", () => {
    expect(shelfOf(row({ status: "closed" }))).toBe("done");
  });

  it("keeps a row passed in part waiting", () => {
    expect(shelfOf(row({ status: "partial" }))).toBe("waiting");
  });

  it("keeps the test list's order on a shelf", () => {
    const rows = [
      row({ id: "2" }),
      row({ id: "1", status: "passed" }),
      row({ id: "3" }),
    ];
    expect(onShelf(rows, "waiting").map((r) => r.id)).toEqual(["2", "3"]);
  });
});

describe("words", () => {
  it("shows Markdown as plain words", () => {
    expect(plainText("**Bold** and `code` and [a link](x.md) a \\| b")).toBe(
      "Bold and code and a link a | b",
    );
  });

  it("reads what to do and what passes by position", () => {
    expect(steps(row())).toEqual({
      todo: "Destroy a track, press Field repairs",
      passes: "A mechanic re-fits it to 25% | slowly",
    });
  });

  it("formats a day and leaves anything else as it is", () => {
    expect(formatDay("not a time")).toBe("not a time");
    expect(formatDay("2026-11-17T12:00:00Z")).toMatch(/2026/);
  });

  it("finds the latest sighting", () => {
    const r = row({
      seen: [
        sighting("2026-11-16T10:00:00Z", "old"),
        sighting("2026-11-17T10:00:00Z", "new"),
      ],
    });
    expect(lastSighting(r)?.detail).toBe("new");
    expect(lastSighting(row())).toBeNull();
  });
});
