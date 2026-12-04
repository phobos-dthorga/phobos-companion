import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { GlobeBlockData } from "./types";
import { longLatOf, neighbours } from "./planet";
import { readAtlas } from "./presentation";
import { tileOf, wayBetween, withLayers, type MapLayer } from "./layers";

// The kit's own example world: 272 made-up tiles.
const report = JSON.parse(
  readFileSync("tests/accessibility/example-atlas-report.json", "utf-8"),
);
const globe = [
  ...report.blocks,
  ...report.sections.flatMap((s: { blocks: unknown[] }) => s.blocks),
].find((block: { type: string }) => block.type === "globe") as GlobeBlockData;
const atlas = readAtlas(globe);
const planet = atlas.planet;

const layer = (facts: Partial<MapLayer["facts"]>): MapLayer => ({
  key: "a b",
  plugin: "Relays",
  facts: { places: [], lines: [], ...facts },
});

describe("where a plugin's fact is", () => {
  it("is the tile it names, or the one at its degrees", () => {
    expect(tileOf(planet, 5)).toBe(5);
    expect(tileOf(planet, planet.tiles)).toBeNull();
    for (const tile of [0, 17, 133, planet.tiles - 1]) {
      const { longitude, latitude } = longLatOf(planet, tile);
      expect(tileOf(planet, [longitude, latitude])).toBe(tile);
    }
  });
});

describe("a line between two tiles", () => {
  it("goes from neighbour to neighbour all the way, wherever they are", () => {
    for (const [from, to] of [
      [0, planet.tiles - 1],
      [3, 200],
      [100, 101],
      [7, 7],
    ]) {
      const way = wayBetween(planet, from, to);
      expect([way[0], way.at(-1)]).toEqual([from, to]);
      for (let k = 1; k < way.length; k++)
        expect(neighbours(planet, way[k - 1])).toContain(way[k]);
    }
  });
});

describe("the atlas with a plugin's layer", () => {
  const place = {
    title: "North relay",
    kind: "Relay",
    detail: "On air",
    role: "success" as const,
    at: 5,
  };
  const line = {
    title: "The night path",
    kind: null,
    role: "observed" as const,
    through: [5, 60, 5],
  };

  it("lists its places under the plugin, and leaves the atlas itself as it was", () => {
    const before = globe.places.length;
    const {
      atlas: made,
      lines,
      meanings,
      nowhere,
    } = withLayers(atlas, [
      layer({ places: [place, { ...place, at: 99999 }], lines: [line] }),
    ]);
    expect(made.globe.places).toHaveLength(before + 1);
    expect(made.globe.places.at(-1)).toMatchObject({
      group: "Relays",
      label: "North relay",
    });
    expect(made.placesAt.get(5)?.at(-1)?.label).toBe("North relay");
    expect([...made.linesAt.get(5)!]).toContain("The night path");
    expect(made.planet).toBe(atlas.planet);
    expect(nowhere).toBe(1);
    expect(lines[0].pairs).toHaveLength(lines[0].kinds.length * 2);
    expect(meanings).toEqual([
      {
        plugin: "Relays",
        lines: [{ label: "The night path", role: "observed" }],
      },
    ]);
    expect(atlas.globe.places).toHaveLength(before);
    expect(atlas.linesAt.get(5)?.has("The night path") ?? false).toBe(false);
  });

  it("is the atlas itself with no layers, and draws no line through a tile there isn't", () => {
    expect(withLayers(atlas, []).atlas).toBe(atlas);
    const made = withLayers(atlas, [
      layer({ lines: [{ ...line, through: [5, 99999] }] }),
    ]);
    expect([made.lines.length, made.nowhere]).toEqual([0, 1]);
  });
});
