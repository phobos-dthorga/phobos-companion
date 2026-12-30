import { describe, expect, it } from "vitest";
import {
  clashAnswer,
  kindWords,
  leftOutWords,
  nextWords,
  sideWords,
  withClashes,
} from "./clashes";
import type { Clash, ClashSide, RepositoryClashes } from "./types";

const side = (
  name: string | null,
  more: Partial<ClashSide> = {},
): ClashSide => ({
  where: "checkout",
  name: "the shared checkout",
  folder: "C:\\Sample\\first-mods",
  who: name ? [{ name, id: `id-${name}`, state: "running" }] : [],
  at: null,
  ...more,
});
const clash = (more: Partial<Clash> = {}): Clash => ({
  kind: "clash",
  path: "src/Boat.cs",
  place: "both sides changed line 12",
  sides: [side("Boats"), side("Lamps", { where: "worktree", name: "lamps" })],
  changes: 1,
  why: "it changed the file last",
  ...more,
});
const repository = (
  pieces: number,
  ...clashes: Clash[]
): RepositoryClashes => ({
  repository: "first-mods",
  root: "C:\\Sample\\first-mods",
  pieces,
  old: 0,
  clashes,
  refusal: null,
});
const next = (found: Clash) => nextWords(found).map((words) => words.key);
const keys = (found: RepositoryClashes[]) =>
  clashAnswer(found).map((words) => [words.key, words.args?.count]);

describe("where work would clash", () => {
  it("says how many of each kind, and only the kinds there are", () => {
    const both = side("Boats");
    both.who.push({ name: "Lamps", id: "l", state: "running" });
    expect(
      keys([
        repository(3, clash(), clash({ kind: "shared", sides: [both] })),
        repository(2, clash()),
      ]),
    ).toEqual([
      ["clashes-between", 2],
      ["clashes-shared", 1],
    ]);
  });

  it("tells nothing unfinished from everything joining", () => {
    expect(keys([repository(0)])).toEqual([
      ["clashes-nothing-unfinished", undefined],
    ]);
    expect(keys([repository(2), repository(3)])).toEqual([["clashes-none", 5]]);
  });

  it("counts one piece of work main went past once, however many sessions' files are in it", () => {
    const main = (name: string) =>
      clash({ kind: "main", sides: [side(name)], changes: 0 });
    expect(keys([repository(2, main("Boats"), main("Lamps"))])).toEqual([
      ["clashes-with-main", 1],
    ]);
    const other = clash({
      kind: "main",
      sides: [side("Boats", { where: "worktree", name: "boats" })],
    });
    expect(keys([repository(2, main("Boats"), other)])).toEqual([
      ["clashes-with-main", 2],
    ]);
  });

  it("names who changes theirs and why, or that they agree", () => {
    expect(nextWords(clash())).toEqual([
      { key: "clashes-why-last", args: { who: "Lamps" } },
    ]);
    expect(next(clash({ changes: null }))).toEqual(["clashes-next-agree"]);
    expect(next(clash({ kind: "main", changes: 0 }))).toEqual([
      "clashes-next-main",
    ]);
    // A reason of a newer kit still names who.
    // One that only stands in the folder is named and never said to hear of it (0.240.0).
    const stands = (name: string): Partial<ClashSide> => ({
      who: [{ name, id: null, state: "running", stands: true }],
    });
    expect(
      nextWords(clash({ sides: [side("Boats", stands("Boats")), side(null)] })),
    ).toEqual([
      { key: "clashes-next-unnoted" },
      { key: "clashes-next-stands", args: { who: "Boats", count: 1 } },
    ]);
    expect(
      nextWords(
        clash({
          sides: [
            side("Boats", stands("Boats")),
            side("Lamps", stands("Lamps")),
          ],
        }),
      )[1],
    ).toEqual({
      key: "clashes-next-stands",
      args: { who: "Boats, Lamps", count: 2 },
    });
    expect(
      next(clash({ sides: [side("Boats"), side("Lamps", stands("Lamps"))] })),
    ).toEqual([
      "clashes-next-unknown",
      "clashes-next-told",
      "clashes-next-stands",
    ]);
    expect(sideWords(side("Boats", stands("Boats"))).people).toEqual([
      { name: "Boats", notes: ["clashes-stands"] },
    ]);
    expect(
      kindWords(clash({ sides: [side("Boats", stands("Boats")), side("A")] })),
    ).toBe("clashes-kind-pieces");
    expect(nextWords(clash({ why: "a new reason" }))).toEqual([
      { key: "clashes-next-one", args: { who: "Lamps" } },
    ]);
    expect(
      nextWords(
        clash({
          sides: [
            side("Boats"),
            side(null, { where: "worktree", name: "old" }),
          ],
        }),
      ),
    ).toEqual([
      { key: "clashes-next-unknown" },
      { key: "clashes-next-told", args: { who: "Boats" } },
    ]);
  });

  it("asks the person where the one to change it is closed, and says which sessions are", () => {
    const closed = side("Lamps");
    closed.who[0]!.state = "notRunning";
    expect(next(clash({ sides: [side("Boats"), closed] }))).toEqual([
      "clashes-why-last",
      "clashes-next-open",
    ]);
    // The other side being closed is no trouble: the one that runs is told.
    expect(next(clash({ sides: [closed, side("Boats")] }))).toEqual([
      "clashes-why-last",
    ]);
    expect(sideWords(closed).people).toEqual([
      { name: "Lamps", notes: ["clashes-not-running"] },
    ]);
    closed.who[0]!.state = "unknown";
    expect(next(clash({ kind: "main", sides: [closed], changes: 0 }))).toEqual([
      "clashes-next-main",
      "clashes-next-ask",
    ]);
  });

  it("asks the person where nobody is known, as no session hears of it", () => {
    const nobody = side(null, { where: "worktree", name: "old" });
    expect(next(clash({ sides: [nobody, nobody] }))).toEqual([
      "clashes-next-nobody",
    ]);
    expect(next(clash({ kind: "main", sides: [nobody], changes: 0 }))).toEqual([
      "clashes-next-nobody",
    ]);
    expect(
      nextWords(clash({ sides: [side("Boats"), nobody], changes: null })),
    ).toEqual([
      { key: "clashes-next-alone" },
      { key: "clashes-next-told", args: { who: "Boats" } },
    ]);
    // A closed one is never said to be told.
    const closed = side("Boats");
    closed.who[0]!.state = "notRunning";
    expect(next(clash({ sides: [closed, nobody] }))).toEqual([
      "clashes-next-unknown",
      "clashes-next-open-named",
    ]);
    closed.who.push({ name: "Lamps", id: "l", state: "running" });
    expect(nextWords(clash({ sides: [closed, nobody] }))[1]).toEqual({
      key: "clashes-next-told",
      args: { who: "Lamps" },
    });
    expect(kindWords(clash({ sides: [closed, nobody] }))).toBe(
      "clashes-kind-pieces",
    );
  });

  it("does not say a session changed a file it only claims", () => {
    const both = side("Boats");
    both.who.push({ name: "Lamps", id: "l", state: "running", claim: true });
    const shared = clash({ kind: "shared", sides: [both], changes: null });
    expect(kindWords(shared)).toBe("clashes-kind-claimed");
    expect(keys([repository(1, shared)])).toEqual([["clashes-claimed", 1]]);
    expect(sideWords(both).people[1]!.notes).toEqual(["clashes-claims-it"]);
    both.who[0]!.claim = true;
    expect(kindWords(shared)).toBe("clashes-kind-claims");
    both.who[0]!.claim = false;
    both.who.push({ name: "Sails", id: "s", state: "running" });
    expect(kindWords(shared)).toBe("clashes-kind-shared");
    both.who[1]!.claim = false;
    expect(kindWords(shared)).toBe("clashes-kind-shared");
  });

  it("says what was not tried, and never that nothing at all is unfinished then", () => {
    const refused = { ...repository(0), repository: "a", refusal: "no main" };
    const left = [refused, { ...refused, repository: "b" }];
    expect(keys(left)[0]![0]).toBe("clashes-nothing-tried");
    expect(leftOutWords([...left, { ...repository(1), old: 2 }])).toEqual([
      {
        key: "clashes-not-looked",
        args: { repositories: "a, b", why: "no main" },
      },
      { key: "clashes-old", args: { count: 2 } },
    ]);
    expect(leftOutWords([repository(3)])).toEqual([]);
    const unshared = "it has no main branch, so nothing is on its way there";
    expect(leftOutWords([{ ...refused, refusal: unshared }])).toEqual([
      { key: "clashes-not-shared", args: { repositories: "a", count: 1 } },
    ]);
  });

  it("says where a side's work lies when it is not the shared checkout", () => {
    expect(sideWords(side("Boats")).at).toBeNull();
    expect(sideWords(side(null, { where: "worktree", name: "old" }))).toEqual({
      who: null,
      people: [],
      at: { key: "clashes-in-worktree", args: { name: "old" } },
    });
    expect(sideWords(side("Boats", { where: "landing" })).at?.key).toBe(
      "clashes-in-landing",
    );
  });

  it("lists only repositories with something to say", () => {
    expect(withClashes([repository(1), repository(2, clash())])).toHaveLength(
      1,
    );
  });
});
