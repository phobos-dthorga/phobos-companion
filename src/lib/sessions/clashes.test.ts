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
const keys = (found: RepositoryClashes[]) =>
  clashAnswer(found).map((words) => [words.key, words.args?.count]);

describe("where work would clash", () => {
  it("says how many of each kind, and only the kinds there are", () => {
    expect(
      keys([
        repository(3, clash(), clash({ kind: "shared" })),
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

  it("names who changes theirs and why, or that they agree", () => {
    expect(nextWords(clash())).toEqual({
      key: "clashes-why-last",
      args: { who: "Lamps" },
    });
    expect(nextWords(clash({ changes: null })).key).toBe("clashes-next-agree");
    expect(nextWords(clash({ kind: "main", changes: 0 })).key).toBe(
      "clashes-next-main",
    );
    // A reason of a newer kit still names who.
    expect(nextWords(clash({ why: "a new reason" }))).toEqual({
      key: "clashes-next-one",
      args: { who: "Lamps" },
    });
    expect(
      nextWords(
        clash({
          sides: [
            side("Boats"),
            side(null, { where: "worktree", name: "old" }),
          ],
        }),
      ),
    ).toEqual({ key: "clashes-next-unknown", args: { who: "Boats" } });
  });

  it("asks the person where nobody is known, as no session hears of it", () => {
    const nobody = side(null, { where: "worktree", name: "old" });
    expect(nextWords(clash({ sides: [nobody, nobody] })).key).toBe(
      "clashes-next-nobody",
    );
    expect(
      nextWords(clash({ kind: "main", sides: [nobody], changes: 0 })).key,
    ).toBe("clashes-next-nobody");
  });

  it("does not say a session changed a file it only claims", () => {
    const both = side("Boats");
    both.who.push({ name: "Lamps", id: "l", state: "running", claim: true });
    const shared = clash({ kind: "shared", sides: [both], changes: null });
    expect(kindWords(shared)).toBe("clashes-kind-claimed");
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
  });

  it("says where a side's work lies when it is not the shared checkout", () => {
    expect(sideWords(side("Boats")).at).toBeNull();
    expect(sideWords(side(null, { where: "worktree", name: "old" }))).toEqual({
      who: null,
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
