import { describe, expect, it } from "vitest";
import { ROLES } from "../theme/presentation";
import { PAGE_GROUPS, groupOf, pageHue, roleVariable } from "./pageGroups";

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

  it("gives a page its group's colour as a CSS variable", () => {
    expect(groupOf("mods").id).toBe("play");
    expect(groupOf("timeline").id).toBe("code");
    expect(pageHue("settings")).toBe("var(--colour-series-3)");
    expect(roleVariable("surface_raised")).toBe("var(--colour-surface-raised)");
  });
});
