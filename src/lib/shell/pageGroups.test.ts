import { describe, expect, it } from "vitest";
import { GAME_ONLY_PAGES } from "../home/kinds";
import { PAGE_NAMES } from "../navigation/place";
import { ROLES } from "../theme/presentation";
import {
  FOOT_PAGES,
  OWN_HUE,
  PAGE_SURFACES,
  PLUGIN_HUE,
  SIDES,
  TOOL_PAGES,
  TOP_PAGES,
  pageHue,
  pagesOf,
  roleVariable,
  shownSides,
  sideOf,
  sideShown,
  unserved,
} from "./pageGroups";

const ids = (hidden: Parameters<typeof shownSides>[0]) =>
  shownSides(hidden).map((side) => side.id);

describe("the page list's sides (0.253.0)", () => {
  it("lists every page once, whichever side it is on", () => {
    const pages = [
      ...TOP_PAGES,
      ...SIDES.flatMap(pagesOf),
      ...TOOL_PAGES,
      ...FOOT_PAGES,
    ];
    expect(new Set(pages).size).toBe(pages.length);
    expect([...pages, "plugin"].sort()).toEqual([...PAGE_NAMES].sort());
  });

  it("never shows more than half the pages at once", () => {
    const always = TOP_PAGES.length + 1 + FOOT_PAGES.length;
    for (const side of SIDES)
      expect(always + pagesOf(side).length).toBeLessThanOrEqual(
        PAGE_NAMES.length / 2 + 1,
      );
  });

  it("colours each side by a theme role, each its own", () => {
    const hues = [...SIDES.map((side) => side.hue), OWN_HUE, PLUGIN_HUE];
    expect(new Set(hues).size).toBe(hues.length);
    for (const hue of hues) expect(ROLES).toContain(hue);
    expect(pageHue("mods")).toBe("var(--colour-series-1)");
    expect(pageHue("decisions")).toBe("var(--colour-series-2)");
    expect(pageHue("settings")).toBe("var(--colour-series-3)");
    expect(pageHue("plugin")).toBe("var(--colour-series-5)");
    expect(roleVariable("surface_raised")).toBe("var(--colour-surface-raised)");
  });

  it("keeps the pages about a game being played on the games' side", () => {
    for (const page of GAME_ONLY_PAGES)
      expect(sideOf(page as never), page).toBe("games");
    expect(sideOf("home")).toBeNull();
    expect(sideOf("guide")).toBeNull();
  });

  it("leaves out a side with no page on", () => {
    const sessions = pagesOf(SIDES[0]);
    expect(ids([])).toEqual(["sessions", "games", "code"]);
    expect(ids(sessions)).toEqual(["games", "code"]);
    expect(
      shownSides(["decisions", "designs", "picks"])[0].groups.map((g) => g.id),
    ).toEqual(["at-work"]);
  });

  it("shows the side asked for, else the sessions, the games, then the code", () => {
    const all = shownSides([]);
    expect(sideShown(all, "code", false)).toBe("code");
    expect(sideShown(all, null, false)).toBe("sessions");
    expect(sideShown(all, "no such side", false)).toBe("sessions");
    const without = shownSides(pagesOf(SIDES[0]));
    expect(sideShown(without, "sessions", false)).toBe("games");
    expect(sideShown(without, null, true)).toBe("code");
    expect(sideShown(without, "games", true)).toBe("games");
    expect(sideShown([], "games", false)).toBeNull();
  });

  it("leaves out the pages a game's tools have nothing for, and none while that is not known", () => {
    expect(unserved(null)).toEqual([]);
    expect(unserved([]).sort()).toEqual(Object.keys(PAGE_SURFACES).sort());
    expect(unserved(["save", "atlas"])).not.toContain("saves");
    expect(unserved(["save", "atlas"])).not.toContain("atlas");
    expect(unserved(["save", "atlas"])).toContain("plans");
  });
});
