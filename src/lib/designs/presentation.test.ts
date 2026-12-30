import { describe, expect, it } from "vitest";
import {
  builtKey,
  builtPlace,
  askWords,
  clashSlices,
  handoffOffer,
  holdsSlice,
  inList,
  isFinished,
  reportMarkdown,
  needingYou,
  once,
  ownerWaits,
  parts,
  projects,
  seenCount,
  stepDone,
  testPlace,
  testRowKey,
  testRows,
  totals,
  waitPlace,
} from "./presentation";
import type { Clash, DesignsList, Project, Report, Slice, Wait } from "./types";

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

  it("calls a design finished once every firm slice is built and no sketch is left (0.224.0)", () => {
    const built = {
      steps: { designed: true, answered: true, built: true, seenInPlay: false },
    } as const;
    const done = slice("a-s1", built);
    expect(isFinished(project("a", null, [done]))).toBe(true);
    const gone = slice("a-s2", { state: "dropped", why: "not wanted" });
    expect(isFinished(project("a", null, [done, gone]))).toBe(true);
    expect(isFinished(project("a", null, [done, slice("a-s3")]))).toBe(false);
    const sketch = slice("a-s4", { state: "sketch" });
    expect(isFinished(project("a", null, [done, sketch]))).toBe(false);
    expect(isFinished(project("a", null, [gone]))).toBe(false);
    expect(isFinished(project("a", null, []))).toBe(false);
  });

  it("finds a slice's design, in its own repository only", () => {
    const old = projects(list).find((p) => p.project.id === "old")!;
    expect(isFinished(old.project)).toBe(true);
    expect(holdsSlice(old, "game-a/old-s1")).toBe(true);
    expect(holdsSlice(old, "game-b/old-s1")).toBe(false);
  });

  it("puts lists last changed on one day in the order of their newest go (0.234.0)", () => {
    const go = (date: string) => ({ go: { date, words: "Go ahead" } });
    const same = {
      repositories: [
        {
          repository: "game-a",
          root: "",
          projects: [
            project("a", "2026-12-30", [slice("a-s1", go("2026-12-20"))]),
            project("b", "2026-12-30", [slice("b-s1", go("2026-12-29"))]),
            project("c", "2026-12-30", [slice("c-s1")]),
          ],
        },
      ],
    };
    expect(projects(same).map((p) => p.project.id)).toEqual(["b", "a", "c"]);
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

  it("keeps a thing named twice once, in the order given (0.233.2)", () => {
    expect(once(["b", "a", "b", "b"], String)).toEqual(["b", "a"]);
    const twice = { mod: "Kit", version: "1.292.0" };
    expect(
      once([twice, { commit: "240f656e7" }, { ...twice }], builtKey),
    ).toEqual([twice, { commit: "240f656e7" }]);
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
    expect(testRows(named).map(testRowKey)).toEqual(["5", "6", "7"]);
    expect(testRows(slice("y"))).toEqual([]);
  });

  it("takes the same number in another repository's list as another row (0.206.0, slice dp-s6)", () => {
    const elsewhere = { repository: "a-tool", row: "5" };
    const named = slice("x", {
      tests: ["5", elsewhere, { ...elsewhere }],
      pieces: [
        { id: "x.1", name: "", state: "firm", built: [], tests: [elsewhere] },
      ],
    });
    expect(testRows(named).map(testRowKey)).toEqual(["5", "a-tool 5"]);
  });

  it("opens Tests at the row, under the entry its repository is in", () => {
    const list = {
      repositories: [],
      games: { "first-mods": "rimworld", "a-tool": "tools" },
    };
    const own = { repository: null, row: "12" };
    expect(testPlace(list, own, "first-mods", "kenshi")).toEqual({
      page: "tests",
      game: "rimworld",
      focus: { repository: "first-mods", row: "12" },
      dialog: null,
    });
    expect(
      testPlace(list, { repository: "a-tool", row: "3" }, "first-mods", "x"),
    ).toMatchObject({
      game: "tools",
      focus: { repository: "a-tool", row: "3" },
    });
  });

  it("falls back to the entry chosen for its own row, and leads nowhere for a repository not on the list", () => {
    const list = { repositories: [] };
    const own = { repository: null, row: "12" };
    expect(testPlace(list, own, "first-mods", "rimworld")?.game).toBe(
      "rimworld",
    );
    expect(
      testPlace(list, { repository: "gone", row: "3" }, "first-mods", "x"),
    ).toBeNull();
  });
});

describe("handoffs (0.202.0, slice ho-s4)", () => {
  it("writes a report out as the kit's own Markdown: title, lines, then each section with its blocks", () => {
    const report: Report = {
      title: "Hand off: ab-s1, The first lamp",
      facts: [],
      lines: ["A handoff for a session.", "**Plan it.**"],
      blocks: [],
      sections: [
        {
          heading: "1. What to build",
          level: 2,
          blocks: [
            {
              type: "bullets",
              items: ["ab-s1: The first lamp", "Record docs/ab.md"],
            },
          ],
        },
        { heading: "2. Empty", level: 2, blocks: [] },
        {
          heading: "3. Words",
          level: 2,
          blocks: [{ type: "text", text: "Only words." }],
        },
      ],
    };
    expect(reportMarkdown(report)).toBe(
      [
        "# Hand off: ab-s1, The first lamp",
        "",
        "A handoff for a session.",
        "**Plan it.**",
        "",
        "## 1. What to build",
        "",
        "- ab-s1: The first lamp",
        "- Record docs/ab.md",
        "",
        "## 2. Empty",
        "",
        "None.",
        "",
        "## 3. Words",
        "",
        "Only words.",
        "",
      ].join("\n"),
    );
  });

  it("offers Hand off with a go, Hand off to plan without one, and nothing for a built slice", () => {
    expect(
      handoffOffer(slice("a", { go: { date: "2026-12-20", words: "Go" } })),
    ).toBe("build");
    expect(handoffOffer(slice("a", { go: "waits" }))).toBe("plan");
    expect(handoffOffer(slice("a", { go: null }))).toBe("plan");
    expect(
      handoffOffer(
        slice("a", {
          go: { date: "2026-12-20", words: "Go" },
          steps: {
            designed: true,
            answered: true,
            built: true,
            seenInPlay: null,
          },
        }),
      ),
    ).toBe("built");
  });

  it("names a slice for Ask a session by its repository, ID, record and rows", () => {
    const list: DesignsList = {
      repositories: [
        {
          repository: "first-mods",
          root: "C:\\x",
          projects: [
            project("ab", null, [
              slice("ab-s1", { rows: ["AB1", "AB2"] }),
              slice("ab-s2"),
            ]),
          ],
        },
      ],
    };
    expect(inList(list, "first-mods", "ab-s2")?.slice.id).toBe("ab-s2");
    expect(inList(list, "other", "ab-s2")).toBeNull();
    expect(askWords(list, { repository: "first-mods", id: "ab-s1" })).toBe(
      "first-mods ab-s1 (record docs/ab.md; rows AB1, AB2)",
    );
    expect(askWords(list, { repository: "first-mods", id: "ab-s2" })).toBe(
      "first-mods ab-s2 (record docs/ab.md)",
    );
    expect(askWords(null, { repository: "first-mods", id: "ab-s9" })).toBe(
      "first-mods ab-s9",
    );
  });

  it("a clash names the slice it holds back, and the other one when there is one", () => {
    const held: Clash = {
      kind: "held",
      hard: false,
      words: "Held",
      slice: { repository: "r", id: "a" },
      with: null,
    };
    expect(clashSlices(held)).toEqual([{ repository: "r", id: "a" }]);
    expect(
      clashSlices({
        ...held,
        kind: "files",
        with: { repository: "r", id: "b" },
      }),
    ).toHaveLength(2);
  });
});
