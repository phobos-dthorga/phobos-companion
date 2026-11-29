import { describe, expect, it } from "vitest";
import example from "./fixtures/example-globe.json";
import {
  bandColour,
  hexToRgb,
  keyEntries,
  NO_VALUE,
  overlayColours,
  RAMPS,
  rampColour,
  viewColours,
} from "./colours";
import {
  meanBrightness,
  resample,
  scatterSprites,
  stackLayers,
  tileLayers,
} from "./art";
import { placeLabels, regionLook } from "./labels";
import { makeLayeredNoise, makeNoise } from "./noise";
import { buildRibbons, linesByTile } from "./paths";
import {
  buildMesh,
  cornersOf,
  decodeArray,
  formatLongLat,
  longLatOf,
  makeFinder,
  neighbours,
  pointAt,
  seaDepths,
} from "./planet";
import {
  firstView,
  formatValue,
  homePlace,
  overlaysOf,
  placeGroups,
  placeMarkScale,
  placeMarks,
  readAtlas,
  tileDetails,
  waterTiles,
  drawsSeas,
  elevationOf,
  viewsOf,
} from "./presentation";
import type { GlobeBlockData } from "./types";

// The kit's own example world (phobos-modkit fixtures/README.md): 272 tiles, made-up values.
const globe = example as unknown as GlobeBlockData;
const atlas = readAtlas(globe);
const planet = atlas.planet;
const layer = (key: string) => globe.layers.find((l) => l.key === key)!;

describe("the planet's arithmetic", () => {
  it("decodes the kit's arrays", () => {
    expect(planet.tiles).toBe(272);
    expect(planet.positions.length).toBe(272 * 3);
    expect(decodeArray({ dtype: "u16", count: 2, data: "AwAEAA==" })).toEqual(
      new Uint16Array([3, 4]),
    );
  });

  it("gives every tile five or six corners on the sphere", () => {
    for (let tile = 0; tile < planet.tiles; tile++) {
      const corners = cornersOf(planet, tile);
      expect([15, 18]).toContain(corners.length);
      for (let k = 0; k < corners.length; k += 3)
        expect(
          Math.hypot(corners[k], corners[k + 1], corners[k + 2]),
        ).toBeCloseTo(1, 5);
    }
  });

  it("builds one fan per tile", () => {
    const mesh = buildMesh(planet);
    expect(mesh.tile.length).toBe(planet.tiles + planet.ring.length);
    expect(mesh.index.length).toBe(planet.ring.length * 3);
    expect(Math.max(...mesh.index)).toBe(mesh.tile.length - 1);
  });

  it("finds the nearest tile from anywhere, as a search of every tile would", () => {
    const find = makeFinder(planet);
    const p = planet.positions;
    for (const [long, lat] of [
      [0, 0],
      [37, 81],
      [-120, -45],
      [179.9, 3],
      [-60, -89.5],
    ]) {
      const [x, y, z] = pointAt(long, lat);
      let best = 0;
      let bestDot = -2;
      for (let t = 0; t < planet.tiles; t++) {
        const dot = x * p[t * 3] + y * p[t * 3 + 1] + z * p[t * 3 + 2];
        if (dot > bestDot) {
          bestDot = dot;
          best = t;
        }
      }
      expect(find(x, y, z)).toBe(best);
    }
  });

  it("reckons longitude and latitude as the game does, and writes them so", () => {
    const where = longLatOf(planet, 120);
    const [x, y, z] = pointAt(where.longitude, where.latitude);
    expect(makeFinder(planet)(x, y, z)).toBe(120);
    expect(formatLongLat({ longitude: -12.345, latitude: 4.5 })).toBe(
      "4.50°N 12.35°W",
    );
  });

  it("lists each tile's neighbours round it", () => {
    for (const n of neighbours(planet, 0))
      expect([...neighbours(planet, n)]).toContain(0);
  });
});

describe("colours", () => {
  it("blends between a ramp's stops and holds its ends", () => {
    expect(rampColour(RAMPS.temperature, -100)).toEqual(hexToRgb("#0d366b"));
    expect(rampColour(RAMPS.temperature, 0)).toEqual(hexToRgb("#ecebe7"));
    expect(rampColour(RAMPS.temperature, 100)).toEqual(hexToRgb("#a8302c"));
    const halfway = rampColour(RAMPS.temperature, 4);
    expect(halfway[0]).toBeGreaterThan(236);
  });

  it("gives a band one colour from its low end", () => {
    expect(bandColour(RAMPS.pollution, 30)).toEqual(hexToRgb("#e87ba4"));
  });

  it("colours water as having no value where a layer leaves it out", () => {
    const rainfall = layer("rainfall");
    const colours = viewColours(rainfall, atlas.values.get("rainfall")!, 2048);
    expect([...colours.subarray(0, 3)]).toEqual(hexToRgb(NO_VALUE)); // tile 0 is ocean
    expect(colours[150 * 4 + 3]).toBe(255);
  });

  it("leaves the overlay clear where nothing is polluted", () => {
    const pollution = layer("pollution");
    const colours = overlayColours(
      pollution,
      atlas.values.get("pollution")!,
      2048,
    );
    expect(colours[0 * 4 + 3]).toBe(0);
    expect(colours[130 * 4 + 3]).toBeGreaterThan(0);
    expect([...colours.subarray(130 * 4, 130 * 4 + 3)]).toEqual(
      hexToRgb("#8e2f62"),
    );
  });

  it("keys a view by what it holds", () => {
    const biomes = keyEntries(layer("biome"));
    expect(biomes.map((e) => e.label)).toContain("Ocean");
    const pollution = keyEntries(layer("pollution"));
    expect(pollution.map((e) => e.label)).toEqual([
      "Light",
      "Moderate",
      "Heavy",
      "Extreme",
    ]);
    expect(keyEntries(layer("rainfall")).at(-1)?.label).toBe("water");
  });
});

describe("what the atlas says", () => {
  it("offers views, opens on biomes, and overlays pollution", () => {
    expect(viewsOf(globe).map((l) => l.key)).toEqual([
      "biome",
      "elevation",
      "temperature",
      "rainfall",
      "hilliness",
      "swampiness",
    ]);
    expect(firstView(globe)?.key).toBe("biome");
    expect(overlaysOf(globe).map((l) => l.key)).toEqual(["pollution"]);
  });

  it("writes values in their units", () => {
    expect(formatValue(layer("temperature"), 3000)).toBe("0.0°C");
    expect(formatValue(layer("elevation"), 8192 + 250)).toBe("250 m");
    expect(formatValue(layer("rainfall"), 65535)).toBe("water");
    expect(formatValue(layer("pollution"), 3)).toBe("under 0.1%");
  });

  it("tells everything about a tile", () => {
    const details = Object.fromEntries(
      tileDetails(atlas, 120).map((d) => [d.label, d.value]),
    );
    expect(details.Biome).toBe("Temperate forest");
    expect(details.Pollution).toBe("10.0%");
    expect(details["Roads and rivers"]).toBe("Dirt road");
    expect(details.Tile).toBe("120");
    expect(details.Where).toMatch(/^\d+\.\d\d°[NS] \d+\.\d\d°[EW]$/);
    expect(atlas.placesAt.get(120)?.[0].label).toBe("Example Home");
  });

  it("groups places with the player's own first, and finds them by name", () => {
    const groups = placeGroups(globe.places);
    expect(groups[0].group).toBe("Your colonies and camps");
    // The filter reads names, kinds and factions: the raiders' site matches too.
    expect(
      placeGroups(globe.places, "raider")[0].places.map((p) => p.label),
    ).toEqual(["Example site", "Raider Camp"]);
    expect(placeGroups(globe.places, "nowhere")).toEqual([]);
    expect(homePlace(globe.places)?.label).toBe("Example Home");
  });
});

describe("labels", () => {
  it("places the more important label first and drops one that would overlap it", () => {
    const placed = placeLabels(
      [
        {
          key: "a",
          text: "Small town",
          x: 100,
          y: 100,
          priority: 1,
          kind: "place",
        },
        { key: "b", text: "Home", x: 105, y: 102, priority: 30, kind: "place" },
        {
          key: "c",
          text: "Far away",
          x: 300,
          y: 200,
          priority: 1,
          kind: "place",
        },
        {
          key: "d",
          text: "Off the edge",
          x: 2,
          y: 2,
          priority: 50,
          kind: "place",
        },
      ],
      400,
      300,
      10,
    );
    expect(placed.map((l) => l.key)).toEqual(["b", "c"]);
  });
});

// ---- As the game draws it (0.127.0) ----

describe("as the game draws its world", () => {
  const water = waterTiles(atlas);
  const rivers = globe.lines.find((l) => l.key === "rivers")!;
  const roads = globe.lines.find((l) => l.key === "roads")!;

  it("knows the game's planet is left-handed, and which tiles are sea", () => {
    expect(globe.handedness).toBe("left");
    expect(water.reduce((sum, w) => sum + w, 0)).toBe(100);
    expect(drawsSeas(layer("biome"))).toBe(true);
    expect(drawsSeas(layer("temperature"))).toBe(false);
  });

  it("shades seas from sea level at their coasts down to their depth", () => {
    const depths = seaDepths(planet, elevationOf(atlas), water);
    const mesh = buildMesh(planet);
    expect(depths.length).toBe(mesh.tile.length);
    let coastCorners = 0;
    let vertex = 0;
    for (let t = 0; t < planet.tiles; t++) {
      const around = neighbours(planet, t);
      if (!water[t]) {
        for (let k = 0; k <= around.length; k++)
          expect(depths[vertex + k]).toBe(-1);
      } else {
        expect(depths[vertex]).toBeGreaterThanOrEqual(0);
        for (let k = 0; k < around.length; k++) {
          const touchesLand =
            !water[around[k]] || !water[around[(k + 1) % around.length]];
          if (touchesLand) {
            expect(depths[vertex + 1 + k]).toBe(0);
            coastCorners++;
          }
          expect(depths[vertex + 1 + k]).toBeLessThanOrEqual(depths[vertex]);
        }
      }
      vertex += 1 + around.length;
    }
    expect(coastCorners).toBeGreaterThan(0);
  });

  it("bends the same way every time, and never far", () => {
    const one = makeLayeredNoise(7);
    const two = makeLayeredNoise(7);
    for (const [x, y, z] of [
      [0.3, 1.7, -2.2],
      [10.5, 3.25, 8],
    ]) {
      expect(one(x, y, z)).toBe(two(x, y, z));
      expect(Math.abs(one(x, y, z))).toBeLessThan(1.75);
    }
    expect(makeNoise(3)(1, 2, 3)).toBe(0);
  });

  it("keeps each river on both of its tiles, leaving by the side that faces the other", () => {
    const pairs = decodeArray(rivers.pairs);
    const byTile = linesByTile(planet, pairs, null);
    const [a, b] = [pairs[0], pairs[1]];
    expect(neighbours(planet, a)[byTile.get(a)![0].side]).toBe(b);
    expect(neighbours(planet, b)[byTile.get(b)![0].side]).toBe(a);
  });

  it("builds rivers and roads as soft ribbons just above the ground, outline first", () => {
    for (const lines of [rivers, roads]) {
      const ribbons = buildRibbons({
        planet,
        pairs: decodeArray(lines.pairs),
        kinds: lines.kinds ? decodeArray(lines.kinds) : null,
        styles: lines.styles!,
        water,
        lift: 0.0005,
        seed: 1,
      });
      const vertices = ribbons.position.length / 3;
      expect(vertices).toBeGreaterThan(0);
      expect(ribbons.colour.length).toBe(vertices * 4);
      expect(Math.max(...ribbons.index)).toBeLessThan(vertices);
      for (let v = 0; v < vertices; v++) {
        const radius = Math.hypot(
          ribbons.position[v * 3],
          ribbons.position[v * 3 + 1],
          ribbons.position[v * 3 + 2],
        );
        expect(radius).toBeCloseTo(1.0005, 6);
      }
      const alphas = new Set<number>();
      for (let v = 0; v < vertices; v++) alphas.add(ribbons.colour[v * 4 + 3]);
      expect([...alphas].sort((x, y) => x - y)).toEqual([0, 255]);
    }
    // The road's first pass is its dark outline, as the game's Outline layer comes first.
    const road = roads.styles![0];
    expect(road.passes[0].colour).toBe("#1a1a1a");
  });

  it("marks places in their own colour, ringed by how they stand, the most important on top", () => {
    const roles = {
      accent: "#f2a93b",
      risk: "#e5484d",
      neutral: "#888888",
      success: "#30a46c",
      comparison: "#b79cff",
    };
    const marks = placeMarks(
      [
        {
          tile: 1,
          label: "Home",
          kind: "Settlement",
          group: "Yours",
          role: "accent",
          detail: "",
          priority: 30,
          colour: "#ffcc00",
        },
        {
          tile: 2,
          label: "Camp",
          kind: "Settlement",
          group: "Hostile",
          role: "risk",
          detail: "",
          priority: 10,
        },
      ],
      roles,
      2,
    );
    expect(marks.map((m) => m.tile)).toEqual([2, 1]);
    expect(marks[1]).toMatchObject({ fill: "#ffcc00", ring: "#f2a93b" });
    expect(marks[0].fill).toBe("#e5484d");
    expect(marks[0].radius).toBeGreaterThan(marks[1].radius);
    expect(placeMarkScale(0)).toBe(0.5);
    expect(placeMarkScale(2)).toBeLessThan(0.6);
    expect(placeMarkScale(40)).toBe(1);
  });

  it("writes region names larger for larger regions, fading near the ends, never under 12 px", () => {
    const small = regionLook(55, 50, 900);
    const large = regionLook(400, 50, 900);
    expect(small.size).toBeGreaterThanOrEqual(12);
    expect(large.size).toBeGreaterThan(small.size);
    expect(small.opacity).toBeLessThan(large.opacity);
  });
});

describe("the game's pictures on the globe (0.128.0)", () => {
  const square = (size: number, rgba: number[]) => ({
    width: size,
    height: size,
    pixels: new Uint8ClampedArray(
      Array.from({ length: size * size }, () => rgba).flat(),
    ),
  });

  it("resamples any picture to one size, keeping a flat colour flat", () => {
    const out = resample(square(3, [10, 20, 30, 255]), 4);
    expect(out.length).toBe(4 * 4 * 4);
    expect([...out.slice(0, 4)]).toEqual([10, 20, 30, 255]);
    expect([...out.slice(-4)]).toEqual([10, 20, 30, 255]);
    expect(meanBrightness(square(2, [255, 255, 255, 255]))).toBeCloseTo(1, 5);
  });

  it("stacks each picture once, and gives the ones it lacks no layer", () => {
    const pictures = new Map([
      ["World/Biomes/A", square(2, [1, 2, 3, 255])],
      ["World/Biomes/B", square(2, [4, 5, 6, 255])],
    ]);
    const layers = stackLayers(
      ["World/Biomes/A", "", "World/Biomes/B", "World/Biomes/A", "Missing"],
      pictures,
      2,
    );
    expect(layers.layerOf).toEqual([0, -1, 1, 0, -1]);
    expect(layers.count).toBe(2);
    expect(layers.data.length).toBe(2 * 2 * 2 * 4);
  });

  it("gives each land tile its biome's layer, and seas none", () => {
    const biome = layer("biome");
    const values = atlas.values.get("biome")!;
    const layerOf = biome.categories.map((_, i) => i);
    const tiles = tileLayers(biome, values, layerOf, 2048);
    for (let t = 0; t < planet.tiles; t++) {
      const water = biome.categories[values[t]]?.water;
      expect(tiles[t * 4]).toBe(water ? 0 : values[t] + 1);
    }
  });

  it("scatters one hill per hilly tile, lying on the planet, the same each time", () => {
    const hills = globe.sprites![0];
    const values = atlas.values.get(hills.layer)!;
    const layerOf = hills.textures.map((path, i) => (path ? i : -1));
    const once = scatterSprites(planet, hills, values, layerOf, 0.0002);
    const again = scatterSprites(planet, hills, values, layerOf, 0.0002);
    let hilly = 0;
    for (let t = 0; t < planet.tiles; t++) if (layerOf[values[t]] >= 0) hilly++;
    expect(hilly).toBe(114);
    expect(once.position.length).toBe(hilly * 12);
    expect(once.position).toEqual(again.position);
    for (let v = 0; v < once.position.length / 3; v++)
      expect(
        Math.hypot(
          once.position[v * 3],
          once.position[v * 3 + 1],
          once.position[v * 3 + 2],
        ),
      ).toBeCloseTo(1.0002, 6);
    for (const u of once.uv) expect(u).toBeGreaterThanOrEqual(0);
    for (const u of once.uv) expect(u).toBeLessThanOrEqual(1);
  });
});
