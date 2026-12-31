import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Item, Kept, Opened } from "./types";

const told: [string, Item | null][] = [];
let answers: (() => void)[] = [];
let holdAnswers = false;
let problem: string | null = null;
let left0: Opened | null = null;
let slow: Promise<void> | null = null;

vi.mock("./desktopClient", () => ({
  takeWhatWasLeft: async () => {
    await slow;
    return left0;
  },
  tellItem: (key: string, item: Item | null) => {
    told.push([key, item]);
    return new Promise((done) => {
      const answer = () => done({ problem });
      if (holdAnswers) answers.push(answer);
      else answer();
    });
  },
  tellPlace: async () => ({ problem: null }),
  tellSettled: async () => {},
}));

const kept = (key: string, words: string): Kept => ({
  key,
  at: 1,
  address: "dthorga://chat/rimworld",
  about: key,
  begins: words,
  content: { words, part: { text: words } },
});
const opened = (change: Partial<Opened>): Opened => ({
  choice: { place: true, words: true },
  place: null,
  held: null,
  suddenly: false,
  items: [],
  unread: 0,
  ...change,
});
const item = (words: string) => ({
  address: "dthorga://chat/rimworld",
  about: "A message",
  content: { words, part: { text: words } },
});
const settle = () => new Promise((done) => setTimeout(done, 0));

/** A window of its own each time: what it knows starts empty. */
async function fresh() {
  vi.resetModules();
  const [own, navigation] = await Promise.all([
    import("./unfinished.svelte"),
    import("../navigation/navigation.svelte"),
  ]);
  return { ...own, ...navigation };
}

beforeEach(() => {
  told.length = 0;
  answers = [];
  holdAnswers = false;
  problem = null;
  left0 = null;
  slow = null;
});

describe("What the last window left (0.248.0)", () => {
  it("opens the window there, with Home behind it", async () => {
    left0 = opened({ place: "dthorga://logs/rimworld?mod=Base" });
    const own = await fresh();
    await own.takeUp();
    expect(own.here()).toMatchObject({
      page: "logs",
      game: "rimworld",
      focus: { mod: "Base" },
    });
    own.back();
    expect(own.here()).toMatchObject({ page: "home", game: "rimworld" });
  });

  it("offers a page it was still opening, and an address it can't read is Home", async () => {
    left0 = opened({
      place: "dthorga://nowhere/x",
      held: "dthorga://atlas/rimworld",
      suddenly: true,
    });
    const own = await fresh();
    await own.takeUp();
    expect(own.here().page).toBe("home");
    expect(own.left).toMatchObject({ suddenly: true, held: { page: "atlas" } });
  });

  it("that comes late moves nobody, and never replaces what was typed meanwhile", async () => {
    let come = () => {};
    slow = new Promise((done) => (come = done));
    left0 = opened({
      place: "dthorga://logs/rimworld",
      items: [kept("a", "old a"), kept("b", "old b")],
    });
    const own = await fresh();
    await own.takeUp(1);
    own.tellUnfinished("a", item("new a"));
    const late: string[] = [];
    own.standsFor("b", { letGo: () => {}, late: ({ key }) => late.push(key) });
    come();
    await settle();
    await settle();
    expect(own.here().page).toBe("home");
    expect(own.keptUnder("a")[0].content.words).toBe("new a");
    expect(late).toEqual(["b"]);
    expect(own.left.before).toEqual(["b"]);
  });
});

describe("What is half written", () => {
  it("is told once for each change, and gone once finished", async () => {
    const own = await fresh();
    own.tellUnfinished("chat/x", item("One"));
    own.tellUnfinished("chat/x", item("One"));
    own.tellUnfinished("chat/y", null);
    await settle();
    own.tellUnfinished("chat/x", null);
    await settle();
    expect(told.map(([key, one]) => [key, one?.begins])).toEqual([
      ["chat/x", "One"],
      ["chat/x", undefined],
    ]);
    expect(own.unfinishedItems()).toEqual([]);
  });

  it("waits as its newest alone while the host is busy", async () => {
    holdAnswers = true;
    const own = await fresh();
    for (const words of ["a", "ab", "abc", "abcd"])
      own.tellUnfinished("chat/x", item(words));
    answers.shift()?.();
    await settle();
    expect(told.map(([, one]) => one?.content.words)).toEqual(["a", "abcd"]);
  });

  it("is not kept when the person said so, but what goes still goes", async () => {
    left0 = opened({
      choice: { place: true, words: false },
      items: [kept("chat/x", "old")],
    });
    const own = await fresh();
    await own.takeUp();
    own.tellUnfinished("chat/z", item("new"));
    expect(own.unfinishedItems().map(({ key }) => key)).toEqual(["chat/x"]);
    own.letGo("chat/x");
    await settle();
    expect(told).toEqual([["chat/x", null]]);
  });

  it("let go from Settings empties the box it stands in", async () => {
    const own = await fresh();
    const emptied: string[] = [];
    const leave = own.standsFor("test/x", {
      letGo: (key) => emptied.push(key),
      late: () => {},
    });
    own.tellUnfinished("test/x/repo/12", item("n"));
    own.letGo("test/x/repo/12");
    leave();
    own.tellUnfinished("test/x/repo/13", item("n"));
    own.letGo("test/x/repo/13");
    expect(emptied).toEqual(["test/x/repo/12"]);
  });

  it("that could not be written is said, until it could", async () => {
    const own = await fresh();
    problem = "the disk is full";
    own.tellUnfinished("chat/x", item("a"));
    await settle();
    expect(Object.values(own.left.problems)).toEqual(["the disk is full"]);
    problem = null;
    own.tellUnfinished("chat/x", item("ab"));
    await settle();
    expect(own.left.problems).toEqual({});
  });

  it("is known by how it begins, in one line", async () => {
    const own = await fresh();
    expect(own.beginningOf(" two\n\tlines ")).toBe("two lines");
    expect([...own.beginningOf("🐉".repeat(200))]).toHaveLength(120);
  });
});
