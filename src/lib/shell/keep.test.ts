import { describe, expect, it } from "vitest";
import { arranged, runsShort, type KeptPage } from "./keep";
import type { PageName } from "../navigation/place";

/** Goes through these pages of one game in turn. */
function through(
  most: number,
  pages: PageName[],
  from: KeptPage[] = [],
  game = "one",
) {
  return pages.reduce((kept, page) => arranged(kept, page, game, most), from);
}
const names = (pages: KeptPage[]) => pages.map((one) => one.page).sort();
const marked = (
  pages: KeptPage[],
  page: PageName,
  what: Partial<KeptPage>,
): KeptPage[] =>
  pages.map((one) => (one.page === page ? { ...one, ...what } : one));

describe("which pages stay in memory (0.210.0)", () => {
  it("keeps none at 0, and the last ones left otherwise", () => {
    expect(names(through(0, ["home", "mods", "tests"]))).toEqual(["tests"]);
    expect(names(through(1, ["home", "mods", "tests"]))).toEqual([
      "mods",
      "tests",
    ]);
    expect(
      names(through(3, ["home", "mods", "tests", "logs", "mods"])),
    ).toEqual(["home", "logs", "mods", "tests"]);
  });

  it("lets go the page left the longest ago, not the one opened first", () => {
    const kept = through(1, ["home", "mods", "home", "tests"]);
    expect(names(kept)).toEqual(["home", "tests"]);
  });

  it("answers the same pages when nothing moved", () => {
    const kept = through(3, ["home", "mods"]);
    expect(arranged(kept, "mods", "one", 3)).toBe(kept);
  });

  it("lets every page of another game go, but one that holds something", () => {
    const kept = marked(through(5, ["mods", "tests", "logs"]), "mods", {
      holding: true,
    });
    const after = arranged(kept, "logs", "two", 5);
    expect(after.map((one) => one.key).sort()).toEqual([
      "logs two",
      "mods one",
    ]);
  });

  it("does not count a page that holds something, and lets it go once it holds no more", () => {
    const kept = marked(through(1, ["mods", "tests"]), "mods", {
      holding: true,
    });
    const more = through(1, ["logs"], kept);
    expect(names(more)).toEqual(["logs", "mods", "tests"]);
    const done = marked(more, "mods", { holding: false });
    expect(names(arranged(done, "logs", "one", 1))).toEqual(["logs", "tests"]);
  });

  it("never keeps a plugin's page, or one whose reading failed", () => {
    expect(names(through(5, ["plugin", "home"]))).toEqual(["home"]);
    const failed = marked(through(5, ["mods"]), "mods", { failing: true });
    expect(names(through(5, ["home"], failed))).toEqual(["home"]);
  });

  it("keeps a page for any game as one, in front through a change of game", () => {
    const kept = through(1, ["settings"]);
    const after = arranged(kept, "settings", "two", 1);
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ key: "settings", game: "two" });
  });
});

describe("when the PC runs short of memory", () => {
  it("is under a tenth free", () => {
    expect(runsShort({ memoryUsed: 91, memoryTotal: 100 })).toBe(true);
    expect(runsShort({ memoryUsed: 90, memoryTotal: 100 })).toBe(false);
    expect(runsShort(undefined)).toBe(false);
    expect(runsShort({ memoryUsed: 0, memoryTotal: 0 })).toBe(false);
  });
});
