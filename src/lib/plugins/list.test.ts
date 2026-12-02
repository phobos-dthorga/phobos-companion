import { describe, expect, it } from "vitest";
import { PAGE_NAMES } from "../navigation/place";
import { PLUGINS, PLUGIN_WORDS, pluginOfGame, pluginOfPage } from "./list";

describe("the plugins that come with the Companion", () => {
  it("each has its words, and owns only pages there are", () => {
    expect(PLUGINS.map((plugin) => plugin.id).sort()).toEqual(
      Object.keys(PLUGIN_WORDS).sort(),
    );
    for (const plugin of PLUGINS)
      for (const page of plugin.pages) expect(PAGE_NAMES).toContain(page);
  });

  it("never own a page the Companion cannot do without", () => {
    for (const page of ["home", "settings", "about", "guide"])
      expect(pluginOfPage(page)).toBeNull();
  });

  it("are found by a page and by a game", () => {
    expect(pluginOfPage("picks")).toBe("agent-sessions");
    expect(pluginOfPage("publish")).toBe("workshop-publishing");
    expect(pluginOfPage("changes")).toBeNull();
    expect(pluginOfGame("rimworld")).toBe("rimworld");
    expect(pluginOfGame("another-game")).toBeNull();
  });
});
