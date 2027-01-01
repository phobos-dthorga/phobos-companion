import { describe, expect, it } from "vitest";
import { drawLevel } from "./levelDragon";
import { barShare, levelOf, LEVELS, SUGGESTS } from "./levels";
import {
  afterEach,
  asOne,
  groupKey,
  leadWords,
  OLD_MS,
  readAgain,
  sides,
  waitsTogether,
  type Group,
  type NextWork,
  type Offer,
  type Queued,
} from "./nextWork";

const NOW = new Date("2027-01-01T20:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

const slice = (id: string, more: Partial<Offer> = {}): Offer => ({
  repository: "first-mods",
  id,
  name: id,
  projectTitle: "The lamp",
  go: null,
  waitingPieces: [],
  files: [],
  filesYours: false,
  first: false,
  apart: false,
  queued: null,
  taken: null,
  ...more,
});
const group = (id: string, wave: number, more: Partial<Group> = {}): Group => ({
  id,
  repository: "first-mods",
  project: "lamp",
  projectTitle: "The lamp",
  wave,
  first: false,
  slices: [slice(id)],
  joinedBy: [],
  suggested: null,
  comesAfter: [],
  alsoHeld: [],
  ...more,
});
const answer = (more: Partial<NextWork> = {}): NextWork => ({
  at: NOW.toISOString(),
  planAt: ago(60_000),
  changed: false,
  lists: 2,
  maxTogether: 6,
  sorting: null,
  notPrepared: null,
  refused: [],
  waitingForGo: 0,
  needs: { items: [], count: 0, unread: 0 },
  groups: [],
  own: [],
  heldBack: [],
  unknown: [],
  ...more,
});
const keys = (of: NextWork) => leadWords(of).map((words) => words.key);

describe("the page's answer", () => {
  it("never says nothing needs the person while a question stands", () => {
    const none = answer({});
    expect(leadWords(none)[0]!.key).toBe("next-lead-needs-none");
    expect(
      leadWords(none, 2)
        .map((words) => words.key)
        .slice(0, 2),
    ).not.toContain("next-lead-needs-none");
    expect(leadWords(none, 2)[0]).toEqual({
      key: "next-lead-asked",
      args: { count: 2 },
    });
  });

  it("says what needs the person, then what can start, then what lies prepared", () => {
    const said = leadWords(
      answer({
        needs: { items: [], count: 3, unread: 0 },
        groups: [
          group("a", 1, {
            slices: [
              slice("a", {
                queued: {
                  id: "q",
                  by: "x",
                  at: NOW.toISOString(),
                  opened: null,
                  prepared: false,
                  slices: ["a"],
                },
              }),
            ],
          }),
          group("b", 1),
          group("c", 2),
        ],
      }),
    );
    expect(said).toEqual([
      { key: "next-lead-needs", args: { count: 3 } },
      { key: "next-lead-now", args: { count: 2 } },
      { key: "next-lead-queued", args: { count: 1 } },
    ]);
  });
  it("tells work that only waits its turn, no work, and no lists apart", () => {
    expect(keys(answer({ groups: [group("c", 2)] }))).toEqual([
      "next-lead-needs-none",
      "next-lead-later",
    ]);
    expect(keys(answer())).toEqual([
      "next-lead-needs-none",
      "next-lead-nothing",
    ]);
    expect(keys(answer({ lists: 0, planAt: null }))).toEqual([
      "next-lead-needs-none",
      "next-lead-no-lists",
    ]);
  });
  it("says nothing of work before the lists were ever read", () => {
    expect(keys(answer({ planAt: null }))).toEqual(["next-lead-needs-none"]);
  });
});

describe("the lists read again behind the page", () => {
  it.each([
    ["never read", { planAt: null }, true],
    ["just read", {}, false],
    ["one changed since", { changed: true }, true],
    ["an old reading", { planAt: ago(OLD_MS) }, true],
    ["no lists at all", { lists: 0, planAt: null, changed: true }, false],
  ] as [string, Partial<NextWork>, boolean][])("%s", (_, more, wanted) => {
    expect(readAgain(answer(more), NOW)).toBe(wanted);
  });
});

it("keeps what can start now apart from what comes after it, in the kit's order", () => {
  const found = sides([group("b", 1), group("c", 2), group("a", 1)]);
  expect(found.now.map((one) => one.id)).toEqual(["b", "a"]);
  expect(found.later.map((one) => one.id)).toEqual(["c"]);
});

it("names each thing a group comes after once, with every file, the sessions first", () => {
  expect(
    afterEach({
      comesAfter: [
        { kind: "group", name: "A lamp", file: "a.cs" },
        { kind: "session", name: "Boats", file: "b.cs" },
        { kind: "group", name: "A lamp", file: "c.cs" },
        { kind: "group", name: "A lamp", file: "a.cs" },
      ],
    }),
  ).toEqual([
    { session: true, name: "Boats", files: ["b.cs"] },
    { session: false, name: "A lamp", files: ["a.cs", "c.cs"] },
  ]);
});

describe("how far it goes", () => {
  it("draws the same word alike, and more of it as more", () => {
    for (const a of LEVELS)
      for (const b of LEVELS) {
        const one = drawLevel(a.pose, a.danger, a.fog);
        const two = drawLevel(b.pose, b.danger, b.fog);
        if (a.fog === b.fog) expect(one.fog).toEqual(two.fog);
        if (a.fog < b.fog) expect(one.fog.length).toBeLessThan(two.fog.length);
      }
    expect([0, 1, 2, 3, 4].map((step) => barShare(step as 0))).toEqual([
      0, 25, 50, 75, 100,
    ]);
  });
  it("breathes fire only where something can be lost", () => {
    const burning = (level: number) => {
      const { pose, danger, fog } = levelOf(level);
      return drawLevel(pose, danger, fog).shapes.some((s) => s.is === "flame");
    };
    expect([0, 1, 2].map(burning)).toEqual([false, false, true]);
  });
  it("has three levels, each after the one before", () =>
    expect(LEVELS.map((one) => one.level)).toEqual([0, 1, 2]));
  it("takes a level it does not know as Suggests", () => {
    expect(levelOf(9).level).toBe(SUGGESTS);
  });
});

describe("several slices as one handoff", () => {
  const queued = (id: string, more: Partial<Queued> = {}): Queued => ({
    id,
    by: "Boat engines",
    at: ago(0),
    opened: null,
    prepared: false,
    slices: [],
    ...more,
  });
  const of = (...slices: Offer[]) => group("g", 1, { slices });
  const names = (slices: Offer[]) => slices.map((one) => one.id);

  it("takes what nobody has in hand, and no more than one session does", () => {
    const some = of(
      slice("a", { queued: queued("h1") }),
      slice("b", { queued: queued("h2", { prepared: true }) }),
      slice("c", {
        queued: queued("h3", { prepared: true, opened: ago(0) }),
      }),
      slice("d"),
      slice("e"),
    );
    expect(names(asOne(some, 6))).toEqual(["b", "d", "e"]);
    expect(names(asOne(some, 2))).toEqual(["b", "d"]);
  });

  it("says they wait together only where one handoff holds them all", () => {
    const one = queued("h1", { slices: ["a", "b"] });
    const both = of(slice("a", { queued: one }), slice("b", { queued: one }));
    expect(waitsTogether(both)?.id).toBe("h1");
    expect(
      waitsTogether(of(slice("a", { queued: one }), slice("b"))),
    ).toBeNull();
    expect(waitsTogether(of(slice("a"), slice("b")))).toBeNull();
  });

  it("keeps the words of a group apart from those of its first slice", () =>
    expect(groupKey(of(slice("a"), slice("b")))).toBe("first-mods/a+"));
});
