import { describe, expect, it } from "vitest";
import { ROLES } from "../theme/presentation";
import {
  PAGE_GROUPS,
  groupOf,
  pageHue,
  railGroups,
  roleVariable,
} from "./pageGroups";

describe("the page list's groups and their colours", () => {
  it("lists every page once", () => {
    const pages = PAGE_GROUPS.flatMap((g) => g.pages);
    expect(new Set(pages).size).toBe(pages.length);
  });

  it("colours each group by a theme role, each its own", () => {
    const hues = PAGE_GROUPS.map((g) => g.hue);
    expect(new Set(hues).size).toBe(hues.length);
    for (const hue of hues) expect(ROLES).toContain(hue);
  });

  it("puts the agent sessions at work first, and a page in no group with Home (0.238.0)", () => {
    expect(PAGE_GROUPS[0].pages).toEqual(["sessions", "story"]);
    expect(groupOf("plugin").id).toBe("plugins");
    expect(groupOf("no such page" as never).id).toBe("play");
  });

  it("is unchanged while a game is on the list, and folds the pages about games with none (0.243.0)", () => {
    expect(
      railGroups(["story"], false).map((g) => [g.id, g.shape, g.pages.length]),
    ).toEqual(
      PAGE_GROUPS.map((g) => [
        g.id,
        "group",
        g.id === "agents" ? 1 : g.pages.length,
      ]),
    );
    const none = railGroups(["sessions", "story", "publish"], true);
    expect(none.map((g) => [g.id, g.shape])).toEqual([
      ["play", "alone"],
      ["play", "folded"],
      ["code", "group"],
      ["tools", "group"],
    ]);
    expect(none[0].pages).toEqual(["home"]);
    expect(none[1].pages).not.toContain("home");
    expect(none[1].pages).not.toContain("publish");
    expect(none[1].pages).toContain("mods");
  });

  it("gives a page its group's colour as a CSS variable", () => {
    expect(groupOf("mods").id).toBe("play");
    expect(groupOf("timeline").id).toBe("code");
    expect(pageHue("settings")).toBe("var(--colour-series-3)");
    expect(roleVariable("surface_raised")).toBe("var(--colour-surface-raised)");
  });
});
