import { LOCALE } from "../i18n/runtime";
/*
 * What the atlas says in words: a tile's details, the places grouped for the list, and the order things are offered
 * in. Reads the decoded globe; draws nothing.
 */
import { t } from "../i18n/runtime";
import { shownValue, unitSuffix } from "./colours";
import {
  decodeArray,
  formatLongLat,
  longLatOf,
  planetOf,
  type Planet,
} from "./planet";
import type {
  GlobeBlockData,
  GlobeLayerData,
  GlobePlaceData,
  TypedValues,
} from "./types";

export type Atlas = {
  globe: GlobeBlockData;
  planet: Planet;
  values: Map<string, TypedValues>;
  /** Places by tile. */
  placesAt: Map<number, GlobePlaceData[]>;
  /** Landscape features by tile. */
  tagsAt: Map<number, string[]>;
  /** Roads and rivers through each tile: the kinds' names. */
  linesAt: Map<number, Set<string>>;
};

/** Decodes everything the window needs once, when a globe arrives. */
export function readAtlas(globe: GlobeBlockData): Atlas {
  const values = new Map<string, TypedValues>();
  for (const layer of globe.layers)
    values.set(layer.key, decodeArray(layer.values));
  const placesAt = new Map<number, GlobePlaceData[]>();
  for (const place of globe.places) {
    const list = placesAt.get(place.tile) ?? [];
    list.push(place);
    placesAt.set(place.tile, list);
  }
  for (const list of placesAt.values())
    list.sort((a, b) => b.priority - a.priority);
  const tagsAt = new Map<number, string[]>();
  for (const tags of globe.tags) {
    const tiles = decodeArray(tags.tiles);
    const which = decodeArray(tags.tags);
    tiles.forEach((tile, i) => {
      const list = tagsAt.get(tile) ?? [];
      list.push(tags.names[which[i]] ?? "");
      tagsAt.set(tile, list);
    });
  }
  const linesAt = new Map<number, Set<string>>();
  for (const lines of globe.lines) {
    const pairs = decodeArray(lines.pairs);
    const kinds = lines.kinds ? decodeArray(lines.kinds) : null;
    for (let i = 0; i < pairs.length / 2; i++) {
      const name = kinds ? (lines.names[kinds[i]] ?? lines.label) : lines.label;
      for (const tile of [pairs[i * 2], pairs[i * 2 + 1]]) {
        const set = linesAt.get(tile) ?? new Set<string>();
        set.add(name);
        linesAt.set(tile, set);
      }
    }
  }
  return {
    globe,
    planet: planetOf(globe),
    values,
    placesAt,
    tagsAt,
    linesAt,
  };
}

/** 1 for each tile whose biome is a sea or lake (kit 1.161.0); all 0 when the kit says nothing of water. */
export function waterTiles(atlas: Atlas): Uint8Array {
  const out = new Uint8Array(atlas.globe.tiles);
  for (const layer of atlas.globe.layers) {
    if (layer.kind !== "categories" || !layer.categories.some((c) => c.water))
      continue;
    const values = atlas.values.get(layer.key)!;
    for (let t = 0; t < out.length; t++)
      if (layer.categories[values[t]]?.water) out[t] = 1;
    break;
  }
  return out;
}

/** Each tile's height in metres from the elevation layer, or 0 everywhere when there is none. */
export function elevationOf(atlas: Atlas): (tile: number) => number {
  const layer = atlas.globe.layers.find((l) => l.key === "elevation");
  const values = layer ? atlas.values.get(layer.key) : undefined;
  if (!layer || !values) return () => 0;
  return (tile) => values[tile] * layer.scale + layer.offset;
}

/** Whether a view is the one that draws seas as water: the categories layer that names them. */
export function drawsSeas(layer: GlobeLayerData | null): boolean {
  return (
    !!layer &&
    layer.kind === "categories" &&
    layer.categories.some((c) => c.water)
  );
}

/** The views a person can choose between: every layer drawn as colour, in the kit's order. */
export function viewsOf(globe: GlobeBlockData): GlobeLayerData[] {
  return globe.layers.filter(
    (layer) => layer.kind !== "names" && !layer.overlay,
  );
}

export function overlaysOf(globe: GlobeBlockData): GlobeLayerData[] {
  return globe.layers.filter((layer) => layer.overlay);
}

/** The view to open with: the first category layer, as the kit says. */
export function firstView(globe: GlobeBlockData): GlobeLayerData | null {
  const views = viewsOf(globe);
  return views.find((layer) => layer.kind === "categories") ?? views[0] ?? null;
}

export function formatValue(layer: GlobeLayerData, raw: number): string {
  if (layer.missing !== null && raw === layer.missing)
    return layer.missing_label || "—";
  if (layer.kind !== "measure")
    return layer.categories[raw]?.label ?? String(raw);
  const shown = shownValue(layer, raw);
  const smallest = 10 ** -layer.precision;
  if (raw !== 0 && shown > 0 && shown < smallest / 2)
    return t("atlas-under", { value: `${smallest}${unitSuffix(layer.unit)}` });
  return `${shown.toLocaleString(LOCALE, {
    minimumFractionDigits: layer.precision,
    maximumFractionDigits: layer.precision,
  })}${unitSuffix(layer.unit)}`;
}

export type Detail = { label: string; value: string };

/** Everything known about one tile, in the order a person reads it. */
export function tileDetails(atlas: Atlas, tile: number): Detail[] {
  const details: Detail[] = [];
  details.push({
    label: t("atlas-detail-where"),
    value: formatLongLat(longLatOf(atlas.planet, tile)),
  });
  for (const layer of atlas.globe.layers) {
    const values = atlas.values.get(layer.key);
    if (!values) continue;
    const raw = values[tile];
    if (layer.kind === "names") {
      if (layer.missing !== null && raw === layer.missing) continue;
      const region = layer.categories[raw];
      if (region)
        details.push({
          label: layer.label,
          value: region.description
            ? `${region.label} (${region.description.toLowerCase()})`
            : region.label,
        });
      continue;
    }
    if (layer.overlay && raw === 0) {
      details.push({ label: layer.label, value: t("atlas-detail-none") });
      continue;
    }
    details.push({ label: layer.label, value: formatValue(layer, raw) });
  }
  const tags = atlas.tagsAt.get(tile);
  if (tags?.length)
    details.push({ label: t("atlas-detail-features"), value: tags.join(", ") });
  const lines = atlas.linesAt.get(tile);
  if (lines?.size)
    details.push({
      label: t("atlas-detail-lines"),
      value: [...lines].join(", "),
    });
  details.push({
    label: t("atlas-detail-tile"),
    value: tile.toLocaleString(LOCALE),
  });
  return details;
}

export type PlaceGroup = { group: string; places: GlobePlaceData[] };

/** Places grouped as the kit groups them, most important group first, each sorted by name; filtered by text. */
export function placeGroups(
  places: GlobePlaceData[],
  filter = "",
): PlaceGroup[] {
  const wanted = filter.trim().toLowerCase();
  const groups = new Map<
    string,
    { priority: number; places: GlobePlaceData[] }
  >();
  for (const place of places) {
    if (
      wanted &&
      !`${place.label} ${place.kind} ${place.detail}`
        .toLowerCase()
        .includes(wanted)
    )
      continue;
    const entry = groups.get(place.group) ?? {
      priority: place.priority,
      places: [],
    };
    entry.priority = Math.max(entry.priority, place.priority);
    entry.places.push(place);
    groups.set(place.group, entry);
  }
  return [...groups.entries()]
    .sort((a, b) => b[1].priority - a[1].priority || a[0].localeCompare(b[0]))
    .map(([group, entry]) => ({
      group,
      places: entry.places.sort((a, b) => a.label.localeCompare(b.label)),
    }));
}

/** The place to go to first: the most important one, such as the player's own colony. */
export function homePlace(places: GlobePlaceData[]): GlobePlaceData | null {
  let best: GlobePlaceData | null = null;
  for (const place of places) {
    if (place.kind.toLowerCase() !== "settlement") continue;
    if (!best || place.priority > best.priority) best = place;
  }
  return best ?? places[0] ?? null;
}

export type PlaceMark = {
  tile: number;
  radius: number;
  fill: string;
  ring: string;
  /** The game's icon for it (kit 1.161.0), by the game's path; "" for a plain dot. */
  icon: string;
};

/** How far across a place's mark is at the game's usual icon size, in pixels. */
export const PLACE_MARK_RADIUS = 7;

/**
 * How large places' marks are at a zoom, given how many pixels a tile spans: about half size with the whole planet in
 * view, where hundreds of places crowd together, and full size once tiles are a few pixels across (agent choice, 0.127.0).
 */
export function placeMarkScale(tilePixels: number): number {
  return Math.min(1, Math.max(0.5, 0.4 + tilePixels / 12));
}

/**
 * Each place's mark, least important first so the most important is drawn on top: its own colour (its faction's, kit
 * 1.161.0) inside a ring in the colour of how it stands with you, so both read at a glance; the standing colour alone
 * when the kit gives none. A picked place's mark is larger.
 */
export function placeMarks(
  places: GlobePlaceData[],
  roles: Record<string, string>,
  selected: number | null,
  scale = 1,
): PlaceMark[] {
  return places
    .map((place, order) => ({ place, order }))
    .sort((a, b) => a.place.priority - b.place.priority || a.order - b.order)
    .map(({ place }) => ({
      tile: place.tile,
      radius:
        PLACE_MARK_RADIUS *
        scale *
        Math.max(0.6, Math.min(2, place.icon_size ?? 1)) *
        (place.tile === selected ? 1.35 : 1),
      fill: place.colour || roles[place.role],
      ring: roles[place.role],
      icon: place.icon ?? "",
    }));
}
