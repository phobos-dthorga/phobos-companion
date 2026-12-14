import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrast, mix } from "./contrast";
import {
  ALL_ROLES,
  BUILT_IN_PREFIX,
  CODE_ROLES,
  idFor,
  isStark,
  problems,
  READABLE,
  ROLES,
  SURFACES,
  themeFile,
  withCodeColours,
  withOptionalColours,
  BAND_FROM,
  BAND_ROLES,
} from "./presentation";
import type { Theme } from "./types";

/** Every theme the Companion comes with (0.33.0; four more in 0.184.0, Bush night in 0.185.0): House D'thorga, Phobos D'thorga, Dragonself,
    Radio shack, Open sea, Black lacquer, Bush night and High contrast. */
const FOLDER = "themes";
const themes: Theme[] = readdirSync(FOLDER)
  .filter((name) => name.endsWith(".json"))
  .map((name) => JSON.parse(readFileSync(join(FOLDER, name), "utf-8")));

describe("contrast", () => {
  it("is 21 between black and white", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
  });

  it("is the same in either order", () => {
    expect(contrast("#123456", "#ABCDEF")).toBeCloseTo(
      contrast("#ABCDEF", "#123456"),
      10,
    );
  });
});

describe("the Companion's own themes", () => {
  it("are the eight, House D'thorga among them", () => {
    expect(themes.map((theme) => theme.name).sort()).toEqual([
      "Black lacquer",
      "Bush night",
      "Dragonself",
      "High contrast",
      "House D'thorga",
      "Open sea",
      "Phobos D'thorga",
      "Radio shack",
    ]);
  });

  it("are stark only where the theme is High contrast", () => {
    for (const theme of themes)
      expect(isStark(theme.colours), theme.name).toBe(
        theme.name === "High contrast",
      );
  });

  for (const theme of themes) {
    it(`${theme.name} gives every role and every code colour, and nothing else`, () => {
      expect(Object.keys(theme.colours).sort()).toEqual([...ALL_ROLES].sort());
      expect(theme.id.startsWith(BUILT_IN_PREFIX)).toBe(true);
    });

    it(`${theme.name} can be read everywhere: words, charts and lines`, () => {
      expect(problems(theme.colours)).toEqual([]);
      for (const surface of SURFACES)
        for (const role of READABLE)
          expect(
            contrast(theme.colours[role], theme.colours[surface]),
          ).toBeGreaterThanOrEqual(4.5);
    });

    it(`${theme.name} writes back as it was read`, () => {
      expect(JSON.parse(themeFile(theme))).toEqual(theme);
    });
  }
});

describe("checking a theme being made", () => {
  it("names the pair that cannot be read, as the host does", () => {
    const house = themes.find((theme) => theme.name === "House D'thorga")!;
    const dim = { ...house.colours, text_muted: "#3A3A3A" };
    const found = problems(dim).map((p) => `${p.role}/${p.on}`);
    expect(found).toContain("text_muted/canvas");
    expect(found.every((pair) => pair.startsWith("text_muted/"))).toBe(true);
  });

  it("mixes as CSS's color-mix in sRGB does, and as the host does", () => {
    expect(mix("#FF0000", "#000000", 0.2)).toBe("#330000");
    expect(mix("#FF8A7A", "#0E0B10", 0.2)).toBe("#3E2425");
  });

  it("holds words to removed and added lines' backgrounds and the shades too", () => {
    const house = themes.find((theme) => theme.name === "House D'thorga")!;
    // Reads on every plain surface (4.54:1 on the softest), not on a changed line's tint nor a shade (0.47.0).
    const muted = { ...house.colours, text_muted: "#909090" };
    expect(problems(muted).map((p) => `${p.role}/${p.on}`)).toEqual([
      "text_muted/diff_removed",
      "text_muted/diff_added",
      "text_muted/shade_accent",
      "text_muted/shade_observed",
      "text_muted/shade_comparison",
      "text_muted/shade_success",
      "text_muted/shade_risk",
      "text_muted/shade_series_1",
      "text_muted/shade_series_2",
      "text_muted/shade_series_3",
      "text_muted/shade_series_4",
      "text_muted/shade_series_5",
      "text_muted/shade_series_6",
      "text_muted/shade_series_7",
      "text_muted/shade_series_8",
    ]);
  });

  it("holds code colours to the background and to removed and added lines, as the host does", () => {
    const house = themes.find((theme) => theme.name === "House D'thorga")!;
    const dim = { ...house.colours, code_comment: "#6A9955" };
    expect(problems(dim).map((p) => `${p.role}/${p.on}`)).toEqual([
      "code_comment/diff_removed",
      "code_comment/diff_added",
    ]);
  });

  it("gives a theme kept before code colours existed the roles code took then", () => {
    const house = themes.find((theme) => theme.name === "House D'thorga")!;
    const old = Object.fromEntries(
      ROLES.map((role) => [role, house.colours[role]]),
    );
    const given = withCodeColours(old);
    expect(CODE_ROLES.every((role) => role in given)).toBe(true);
    expect(given.code_keyword).toBe(house.colours.comparison);
    expect(given.code_comment).toBe(house.colours.text_muted);
    expect(problems(given)).toEqual([]);
  });

  it("gives a theme kept before the band its colours from its other roles, and holds them to 3:1", () => {
    const house = themes.find((theme) => theme.name === "House D'thorga")!;
    const old = Object.fromEntries(
      ROLES.map((role) => [role, house.colours[role]]),
    );
    const given = withOptionalColours(old);
    for (const role of BAND_ROLES)
      expect(given[role]).toBe(house.colours[BAND_FROM[role]]);
    const dim = { ...house.colours, band_1: "#202020" };
    const found = problems(dim);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((p) => p.role === "band_1" && p.needs === 3)).toBe(true);
  });

  it("gives a made theme a plain id, never the program's own", () => {
    expect(idFor("Phobos D'thorga, mine")).toBe("phobos-d-thorga-mine");
    expect(idFor("!")).toBe("my-theme");
    expect(idFor("Mine").startsWith(BUILT_IN_PREFIX)).toBe(false);
  });
});

describe("a stark theme", () => {
  const named = (id: string) =>
    themes.find((theme) => theme.id === BUILT_IN_PREFIX + id)!.colours;

  it("is High contrast, whose surfaces are greys, and neither coloured theme", () => {
    expect(isStark(named("high-contrast"))).toBe(true);
    expect(isStark(named("house-dthorga"))).toBe(false);
    expect(isStark(named("phobos-dthorga"))).toBe(false);
  });

  it("needs every surface grey", () => {
    const grey = { ...named("high-contrast") };
    expect(isStark({ ...grey, surface_soft: "#1E1E24" })).toBe(false);
    expect(isStark({ ...grey, surface_soft: "#1E1E21" })).toBe(true);
    const { canvas: _gone, ...noCanvas } = grey;
    expect(isStark(noCanvas)).toBe(false);
  });
});
