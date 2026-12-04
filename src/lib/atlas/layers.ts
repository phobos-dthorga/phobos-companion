/*
 * What added plugins put on the atlas (0.140.0, `docs/plugin-abilities.md`): places and lines, as facts. The window finds where each
 * is on this planet and draws it as its own; a plugin never draws. Plain arithmetic, tested without a screen.
 */
import type { ChartRole } from "../reports/types";
import { makeFinder, neighbours, pointAt, type Planet } from "./planet";
import type { Atlas } from "./presentation";
import type { GlobeLineStyle, GlobePlaceData } from "./types";

/** A tile by its number, as the save has it, or longitude and latitude in degrees. */
export type FactAt = number | [number, number];

export type FactPlace = {
  title: string;
  kind: string | null;
  detail: string | null;
  role: ChartRole;
  at: FactAt;
};

export type FactLine = {
  title: string;
  kind: string | null;
  role: ChartRole;
  through: FactAt[];
};

export type AtlasFacts = { places: FactPlace[]; lines: FactLine[] };

/** One plugin's report on the atlas. */
export type MapLayer = {
  key: string;
  /** The plugin's name, which its places are listed under. */
  plugin: string;
  facts: AtlasFacts;
};

export const LINE_ROLES: ChartRole[] = [
  "accent",
  "observed",
  "comparison",
  "risk",
  "success",
  "neutral",
];

/** One layer's lines ready to draw: two tiles a piece, and for each piece which of LINE_ROLES it is. */
export type LayerLines = { key: string; pairs: number[]; kinds: number[] };

/** What the lines of a layer mean, for the key beside the globe. */
export type LineMeaning = { label: string; role: ChartRole };

export type Added = {
  atlas: Atlas;
  lines: LayerLines[];
  meanings: { plugin: string; lines: LineMeaning[] }[];
  /** How many places and lines name a tile this planet hasn't. */
  nowhere: number;
};

/** A plugin's places are named on the map from far out, as your own are: they are few, and it was asked to show them. */
const PRIORITY = 30;
const KEY_LINES = 12;
/** Round a line, so it reads on light ground and dark alike. */
const EDGE = "#0e0b10";

const finders = new WeakMap<Planet, ReturnType<typeof makeFinder>>();

function finderOf(planet: Planet) {
  const made = finders.get(planet) ?? makeFinder(planet);
  finders.set(planet, made);
  return made;
}

/** The tile a fact is on; null when this planet has no such tile. */
export function tileOf(planet: Planet, at: FactAt): number | null {
  if (typeof at === "number") return at < planet.tiles ? at : null;
  return finderOf(planet)(...pointAt(at[0], at[1]));
}

/** The tiles from one to another, each beside the last: always on to whichever neighbour is nearest the end. */
export function wayBetween(planet: Planet, from: number, to: number): number[] {
  const p = planet.positions;
  const near = (tile: number) =>
    p[tile * 3] * p[to * 3] +
    p[tile * 3 + 1] * p[to * 3 + 1] +
    p[tile * 3 + 2] * p[to * 3 + 2];
  const way = [from];
  let here = from;
  while (here !== to) {
    let next = here;
    for (const tile of neighbours(planet, here))
      if (tile === to || near(tile) > near(next)) {
        next = tile;
        if (tile === to) break;
      }
    // A planet made another way could have a spot with no way nearer: the line ends there rather than going round for ever.
    if (next === here) break;
    way.push(next);
    here = next;
  }
  return way;
}

/** The atlas with what plugins put on it: the planet and its own layers are the same ones, so nothing is worked out twice. */
export function withLayers(atlas: Atlas, layers: MapLayer[]): Added {
  if (layers.length === 0)
    return { atlas, lines: [], meanings: [], nowhere: 0 };
  const places: GlobePlaceData[] = [];
  const placesAt = new Map(atlas.placesAt);
  const linesAt = new Map(atlas.linesAt);
  const lines: LayerLines[] = [];
  const meanings: Added["meanings"] = [];
  let nowhere = 0;
  for (const layer of layers) {
    for (const fact of layer.facts.places) {
      const tile = tileOf(atlas.planet, fact.at);
      if (tile === null) {
        nowhere++;
        continue;
      }
      const place: GlobePlaceData = {
        tile,
        label: fact.title,
        kind: fact.kind ?? layer.plugin,
        group: layer.plugin,
        role: fact.role,
        detail: fact.detail ?? "",
        priority: PRIORITY,
      };
      places.push(place);
      placesAt.set(tile, [...(placesAt.get(tile) ?? []), place]);
    }
    const drawn: LayerLines = { key: layer.key, pairs: [], kinds: [] };
    const meant = new Map<string, LineMeaning>();
    for (const line of layer.facts.lines) {
      const through = line.through.map((at) => tileOf(atlas.planet, at));
      if (through.includes(null)) {
        nowhere++;
        continue;
      }
      const label = line.kind ?? line.title;
      meant.set(`${label} ${line.role}`, { label, role: line.role });
      const passed = new Set<number>();
      for (let i = 1; i < through.length; i++) {
        const way = wayBetween(atlas.planet, through[i - 1]!, through[i]!);
        way.forEach((tile) => passed.add(tile));
        for (let k = 1; k < way.length; k++) {
          drawn.pairs.push(way[k - 1], way[k]);
          drawn.kinds.push(LINE_ROLES.indexOf(line.role));
        }
      }
      for (const tile of passed)
        linesAt.set(tile, new Set([...(linesAt.get(tile) ?? []), line.title]));
    }
    if (drawn.pairs.length > 0) lines.push(drawn);
    if (meant.size > 0)
      meanings.push({
        plugin: layer.plugin,
        lines: [...meant.values()].slice(0, KEY_LINES),
      });
  }
  return {
    atlas: {
      ...atlas,
      placesAt,
      linesAt,
      globe: {
        ...atlas.globe,
        places: [...atlas.globe.places, ...places],
      },
    },
    lines,
    meanings,
    nowhere,
  };
}

/** How a plugin's lines are drawn: straight, over land and water alike, in the colour of what they mean on a dark edge. */
export function lineStyles(colours: Record<string, string>): GlobeLineStyle[] {
  return LINE_ROLES.map((role) => ({
    passes: [
      { colour: EDGE, width: 0.2, layer: 0 },
      { colour: colours[role], width: 0.12, layer: 1 },
    ],
    bend_frequency: 1,
    bend: 0,
    bend_squashed: false,
    pointed: false,
    group: "added",
    over_water: true,
  }));
}
