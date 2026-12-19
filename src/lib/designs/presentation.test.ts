import { describe, expect, it } from "vitest";
import {
  builtKey,
  builtPlace,
  needingYou,
  ownerWaits,
  parts,
  projects,
  seenCount,
  stepDone,
  testPlace,
  testRows,
  totals,
  waitPlace,
} from "./presentation";
import type { DesignsList, Project, Slice, Wait } from "./types";

function slice(id: string, more: Partial<Slice> = {}): Slice {
  return {
    id,
    name: `Slice ${id}`,
    state: "firm",
    go: "waits",
    built: [],
    pieces: [],
    steps: { designed: true, answered: true, built: false, seenInPlay: null },
    notYet: { seenInPlay: "not worked out yet" },
    piecesBuilt: 0,
    piecesLive: 0,
    waitsFor: [],
    needsYou: false,
    ...more,
  };
}

function project(
  id: string,
  lastChanged: string | null,
  slices: Slice[],
): Project {
  return {
    id,
    title: id,
    records: [`docs/${id}.md`],
    file: `config/designs/${id}.json`,
    lastChanged,
    slices,
  };
}

const go: Wait = {
  kind: "go",
  id: null,
  done: false,
  owner: true,
  words: "a go",
};
const card: Wait = {
  kind: "card",
  id: "ab-shape",
  done: false,
  owner: true,
  words: "card ab-shape",
};
const answered: Wait = {
  kind: "card",
  id: "ab-done",
  done: true,
  owner: false,
  words: "card ab-done (answered, to act on)",
};

const list: DesignsList = {
  repositories: [
    {
      repository: "game-a",
      root: "/a",
      projects: [
        project("old", "2026-12-01", [
          slice("old-s1", {
            steps: {
              designed: true,
              answered: true,
              built: true,
              seenInPlay: null,
            },
          }),
        ]),
        project("new", "2026-12-18", [
          slice("new-s1", { waitsFor: [go, answered], needsYou: true }),
          slice("new-s2", { state: "sketch", waitsFor: [card] }),
          slice("new-s3", { state: "dropped", why: "not wanted" }),
        ]),
      ],
    },
    {
      repository: "game-b",
      root: "/b",
      projects: [project("draft", null, [slice("draft-s1")])],
    },
  ],
};

describe("the Designs page", () => {
  it("puts the most recently worked on project first, a list never committed before all", () => {
    expect(projects(list).map((p) => p.project.id)).toEqual([
      "draft",
      "new",
      "old",
    ]);
  });

  it("keeps firm slices, sketches and dropped or merged ones apart", () => {
    const found = parts(list.repositories[0]!.projects[1]!);
    expect(found.firm.map((s) => s.id)).toEqual(["new-s1"]);
    expect(found.sketches.map((s) => s.id)).toEqual(["new-s2"]);
    expect(found.gone.map((s) => s.id)).toEqual(["new-s3"]);
  });

  it("counts firm slices only", () => {
    expect(totals(list.repositories[0]!.projects[0]!)).toEqual({
      slices: 1,
      built: 1,
      seen: 0,
      waiting: 0,
    });
    expect(totals(list.repositories[0]!.projects[1]!)).toEqual({
      slices: 1,
      built: 0,
      seen: 0,
      waiting: 1,
    });
  });

  it("leaves a step it cannot work out as unknown, never as not done", () => {
    expect(stepDone(slice("x"), "seenInPlay")).toBeNull();
    expect(stepDone(slice("x"), "designed")).toBe(true);
  });

  it("gives Home one row per slice waiting on the owner, and only the owner's waits", () => {
    const rows = needingYou(list);
    expect(rows.map((r) => r.slice.id)).toEqual(["new-s1"]);
    expect(ownerWaits(rows[0]!.slice).map((w) => w.kind)).toEqual(["go"]);
  });

  it("links a card, a pick and a slice to where each is, and a go to nowhere", () => {
    expect(waitPlace(card, "game-a", "g")?.page).toBe("decisions");
    expect(waitPlace(card, "game-a", "g")?.focus).toEqual({
      decision: "game-a/ab-shape",
    });
    expect(
      waitPlace({ ...card, kind: "pick", id: "kettle" }, "game-a", null)?.focus,
    ).toEqual({ pick: "game-a/kettle" });
    expect(
      waitPlace({ ...card, kind: "slice", id: "new-s0" }, "game-a", null)?.page,
    ).toBe("designs");
    expect(waitPlace(go, "game-a", null)).toBeNull();
  });

  it("opens a built version's changelog in the repository it was built in", () => {
    expect(
      builtPlace(
        { mod: "Kit", version: "1.0.0", repository: "kit" },
        "game-a",
        null,
      ).focus,
    ).toEqual({ repository: "kit", product: "Kit" });
    expect(
      builtPlace({ mod: "Mod", version: "1.0.0" }, "game-a", null).focus,
    ).toEqual({
      repository: "game-a",
      product: "Mod",
    });
  });

  it("opens a slice built by a commit in the code viewer on that commit (kit 1.292.0; 0.201.0)", () => {
    const place = builtPlace({ commit: "240f656e7" }, "game-a", null);
    expect(place.page).toBe("changes");
    expect(place.focus).toEqual({ repository: "game-a" });
    expect(place.dialog?.kind).toBe("code");
    expect(
      builtPlace({ commit: "abc1234", repository: "kit" }, "game-a", null)
        .focus,
    ).toEqual({ repository: "kit" });
  });

  it("keys a commit and a version apart, so a slice may hold both", () => {
    const keys = [
      builtKey({ commit: "240f656e7" }),
      builtKey({ mod: "Kit", version: "1.292.0", repository: "kit" }),
    ];
    expect(new Set(keys).size).toBe(2);
    expect(keys[0]).not.toContain("undefined");
  });
});

describe("seen in play from the test rows (0.198.0, slice dp-s4)", () => {
  const seen = { named: 3, passed: 2, partial: 1, failed: 0, missing: [] };

  it("counts while not every row has passed, and says nothing once all have or with no count", () => {
    const counting = slice("x", {
      seen,
      steps: { designed: true, answered: true, built: true, seenInPlay: false },
    });
    expect(seenCount(counting)).toBe("2/3");
    expect(
      seenCount({
        ...counting,
        steps: { ...counting.steps, seenInPlay: true },
      }),
    ).toBeNull();
    expect(seenCount(slice("y"))).toBeNull();
  });

  it("names its own rows then its firm pieces', each once, and an older kit's slice none", () => {
    const named = slice("x", {
      tests: ["5", "6"],
      pieces: [
        { id: "x.1", name: "One", state: "firm", built: [], tests: ["6", "7"] },
        { id: "x.2", name: "Gone", state: "dropped", built: [], tests: ["8"] },
      ],
    });
    expect(testRows(named)).toEqual(["5", "6", "7"]);
    expect(testRows(slice("y"))).toEqual([]);
  });

  it("opens Tests at the row, in the slice's repository", () => {
    expect(testPlace("12", "first-mods", "rimworld")).toEqual({
      page: "tests",
      game: "rimworld",
      focus: { repository: "first-mods", row: "12" },
      dialog: null,
    });
  });
});
