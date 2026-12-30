import { describe, expect, it } from "vitest";
import { PAGE_NAMES, type PageName } from "../navigation/place";
import { PAGE_TABS } from "../shell/tabs";
import { action } from "../shortcuts/actions";
import {
  destination,
  ENTRIES,
  keysNamed,
  entry,
  linksOf,
  pageEntry,
  parseEntry,
  pieces,
  search,
  withKeys,
} from "./entries";

/**
 * What each page takes from an address (docs/cross-links.md, N3), so a Take me there never asks a page for something it cannot
 * show. A page missing here takes nothing.
 */
const FOCUS_KEYS: Partial<Record<PageName, string[]>> = {
  changes: ["repository", "changelog", "product", "page"],
  codemap: ["repository", "node", "their", "update", "owner", "member"],
  timeline: ["day"],
  tests: ["repository", "row"],
  settings: ["key", "panel"],
  mods: ["repository", "mod", "changelog", "before", "panel"],
  logs: ["signature"],
  memory: ["watch"],
  explorer: [
    "view",
    "kind",
    "object",
    "snapshot",
    "start",
    "match",
    "largest",
    "page",
  ],
  reports: ["command", "report"],
  chat: ["repository"],
  codehealth: ["repository"],
  texts: ["repository", "text"],
  guide: ["entry"],
  sessions: ["set"],
};
/** The panels each page's tabs hold, from the one list of tabs (0.70.0: a hand-kept copy here had fallen behind). */
const PANELS: Partial<Record<PageName, string[]>> = Object.fromEntries(
  Object.entries(PAGE_TABS).map(([page, tabs]) => [
    page,
    tabs.flatMap((tab) => tab.panels ?? []),
  ]),
);

describe("the Guide's entries", () => {
  it("are all read without a fault, about fifty of them", () => {
    expect(ENTRIES.length).toBeGreaterThanOrEqual(45);
  });

  it("give every page its entry, which F1 opens", () => {
    const missing = PAGE_NAMES.filter((page) => !pageEntry(page));
    expect(missing).toEqual([]);
  });

  it("link only to entries that exist", () => {
    const broken = ENTRIES.flatMap((e) =>
      linksOf(e)
        .filter((id) => !entry(id))
        .map((id) => `${e.id} -> ${id}`),
    );
    expect(broken).toEqual([]);
  });

  it("take you only where a page can show", () => {
    const wrong = ENTRIES.filter((e) => e.go).flatMap((e) => {
      const { page, focus } = e.go!;
      const allowed = FOCUS_KEYS[page] ?? [];
      return Object.entries(focus)
        .filter(
          ([key, value]) =>
            !(
              allowed.includes(key) ||
              (key === "tab" &&
                (PAGE_TABS[page] ?? []).some((tab) => tab.id === value))
            ) ||
            (key === "panel" && !(PANELS[page] ?? []).includes(value)),
        )
        .map(([key, value]) => `${e.id}: ${page}?${key}=${value}`);
    });
    expect(wrong).toEqual([]);
  });

  it("every How do I…? answer either takes you there or says which key to press", () => {
    const lost = ENTRIES.filter(
      (e) =>
        e.kind === "task" &&
        !e.go &&
        !/\*\*.\*\*|\*\*[A-Z]\*\*/.test(
          e.text + e.blocks.map((b) => JSON.stringify(b)).join(""),
        ),
    ).map((e) => e.id);
    expect(lost).toEqual([]);
  });

  it("are each reached from somewhere besides the index: a link, a See also or a page", () => {
    const reached = new Set(ENTRIES.flatMap(linksOf));
    const alone = ENTRIES.filter(
      (e) => e.kind !== "page" && !reached.has(e.id),
    ).map((e) => e.id);
    expect(alone).toEqual([]);
  });
});

describe("reading an entry", () => {
  it("reads its header, its steps, its bullets and its headings", () => {
    const read = parseEntry(
      "task-sample",
      "---\ntitle: Do a thing\nkind: task\ngo: settings?panel=records\nwords: one, two\nsee: page-home\n---\nFirst words.\n\n1. Press **A**.\n2. Then `B`.\n\n### More\n- A [link](page-home).\n",
    );
    expect(read.title).toBe("Do a thing");
    expect(read.go).toEqual({ page: "settings", focus: { panel: "records" } });
    expect(read.words).toEqual(["one", "two"]);
    expect(read.blocks.map((b) => b.kind)).toEqual([
      "para",
      "list",
      "heading",
      "list",
    ]);
    expect(read.text).toContain("Press A.");
  });

  it("reads a mermaid fence as a diagram, whose source is not searched or linked from", () => {
    const read = parseEntry(
      "task-sample",
      "---\ntitle: Do a thing\nkind: task\n---\nBefore.\n```mermaid\nflowchart LR\n  A[Press] --> B[secretword](page-home)\n```\nAfter.\n",
    );
    expect(read.blocks).toEqual([
      { kind: "para", text: "Before." },
      {
        kind: "diagram",
        source: "flowchart LR\n  A[Press] --> B[secretword](page-home)",
      },
      { kind: "para", text: "After." },
    ]);
    expect(read.text).not.toContain("secretword");
    expect(linksOf(read)).toEqual([]);
  });

  it("says what is wrong with a broken one", () => {
    expect(() => parseEntry("x", "no header")).toThrow(/header/);
    expect(() =>
      parseEntry("x", "---\ntitle: X\nkind: idea\n---\nWords."),
    ).toThrow(/kind/);
    expect(() =>
      parseEntry("x", "---\ntitle: X\nkind: page\n---\nWords."),
    ).toThrow(/names its page/);
    expect(() =>
      parseEntry("x", "---\ntitle: X\nkind: term\ncolour: red\n---\nWords."),
    ).toThrow(/not one of/);
    expect(() => destination("nowhere?x=1")).toThrow(/not a page/);
    expect(() =>
      parseEntry("x", "---\ntitle: X\nkind: term\nfor: robots\n---\nWords."),
    ).toThrow(/only be agents/);
  });

  it("marks an entry about features for agent sessions (0.37.0), and only that one", () => {
    const marked = parseEntry(
      "term-x",
      "---\ntitle: X\nkind: term\nfor: agents\n---\nWords.",
    );
    expect(marked.forAgents).toBe(true);
    expect(
      parseEntry("term-y", "---\ntitle: Y\nkind: term\n---\nWords.").forAgents,
    ).toBe(false);
    // The Decisions page and the words for what agent sessions do are marked, so a person without them reads past them.
    for (const id of [
      "page-decisions",
      "page-picks",
      "task-pick-art",
      "term-claim",
      "term-screen-note",
      "task-something-off",
    ])
      expect(entry(id)?.forAgents).toBe(true);
    expect(entry("page-home")?.forAgents).toBe(false);
  });

  it("turns links into pieces of their own, and leaves the rest as written", () => {
    expect(pieces("See [backups](term-backup), **now**.")).toEqual([
      { text: "See ", style: "plain" },
      { style: "link", text: "backups", id: "term-backup" },
      { text: ", ", style: "plain" },
      { text: "now", style: "bold" },
      { text: ".", style: "plain" },
    ]);
  });
});

describe("searching the Guide", () => {
  it("finds the answer by the words you would use", () => {
    expect(search("go back")[0].id).toBe("task-go-back");
    expect(search("restore").map((e) => e.id)).toContain("task-go-back");
    expect(search("backup records")[0].id).toBe("task-records-backup");
    expect(search("theme").map((e) => e.id)).toContain("task-change-theme");
    expect(search("F1").map((e) => e.id)).toContain("page-guide");
  });

  it("needs every word, and finds nothing for nothing", () => {
    expect(search("")).toEqual([]);
    expect(search("backup zzqx")).toEqual([]);
  });
});

// 0.148.0: an entry names a key as {key:action}, so it says the key of the set in use and the person's own changes.
describe("keys in the Guide", () => {
  const lines = (e: (typeof ENTRIES)[number]) =>
    e.blocks.flatMap((b) =>
      b.kind === "list" ? b.items : b.kind === "para" ? [b.text] : [],
    );

  it("name only actions that exist, and never in a heading, which shows text as it is", () => {
    const unknown = ENTRIES.flatMap((e) =>
      lines(e)
        .flatMap(keysNamed)
        .filter((id) => !action(id))
        .map((id) => `${e.id}: ${id}`),
    );
    expect(unknown).toEqual([]);
    const inHeadings = ENTRIES.filter((e) =>
      e.blocks.some((b) => b.kind === "heading" && keysNamed(b.text).length),
    ).map((e) => e.id);
    expect(inHeadings).toEqual([]);
  });

  it("show the key in use in bold, or that there is none", () => {
    const usual = (id: string) => action(id)?.defaultKey ?? null;
    const easier = (id: string) =>
      action(id)?.easierKey ?? action(id)?.defaultKey ?? null;
    expect(withKeys("Press {key:guide.here}.", usual, "no key")).toBe(
      "Press **F1**.",
    );
    expect(withKeys("Press {key:guide.here}.", easier, "no key")).toBe(
      "Press **Alt + G**.",
    );
    expect(withKeys("Press {key:guide.here}.", () => null, "no key")).toBe(
      "Press **no key**.",
    );
  });

  it("are found by either set's key", () => {
    expect(search("Alt + G").map((e) => e.id)).toContain("page-guide");
  });
});
