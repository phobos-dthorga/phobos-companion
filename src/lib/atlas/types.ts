/*
 * The kit's globe block (phobos-modkit docs/manifest.md, 1.7.0): a planet of tiles to draw and explore. The kit says
 * what is where; the window decides only how it looks.
 */
import type { ChartRole } from "../reports/types";

/** An array as the kit sends it: little-endian bytes in base64. */
export type GlobeArray = {
  dtype: "u8" | "u16" | "i32" | "f32";
  count: number;
  data: string;
};

export type GlobeRamp =
  "temperature" | "rainfall" | "elevation" | "sequential" | "pollution";

export type GlobeCategory = {
  label: string;
  colour: string;
  description: string;
  /** (kit 1.161.0) A sea or lake: drawn as water, its depth from elevation. */
  water?: boolean;
  /** (kit 1.161.0) The game's picture for it, by the game's own path; "" none. */
  texture?: string;
};

export type GlobeBand = { label: string; low: number; high: number };

export type GlobeLayerData = {
  key: string;
  label: string;
  description: string;
  kind: "categories" | "measure" | "names";
  values: GlobeArray;
  categories: GlobeCategory[];
  unit: string;
  scale: number;
  offset: number;
  precision: number;
  ramp: GlobeRamp;
  missing: number | null;
  missing_label: string;
  overlay: boolean;
  bands: GlobeBand[];
};

export type GlobePlaceData = {
  tile: number;
  label: string;
  kind: string;
  group: string;
  role: ChartRole;
  detail: string;
  priority: number;
  /** (kit 1.161.0) "#rrggbb": the map's own colour for it, such as its faction's; "" none. */
  colour?: string;
  /** (kit 1.161.0) The game's icon for it, by the game's own path; "" none. */
  icon?: string;
  icon_size?: number;
};

/** (kit 1.161.0) One pass of a line's ribbon: a half-width as a share of the edge it crosses, drawn lowest layer first. */
export type GlobePass = { colour: string; width: number; layer: number };

/** (kit 1.161.0) How one kind of line is drawn: ribbons through the middles of the edges it crosses, bent by noise. */
export type GlobeLineStyle = {
  passes: GlobePass[];
  /** Waves of bending per planet radius. */
  bend_frequency: number;
  /** At most this far, in planet radii. */
  bend: number;
  bend_squashed: boolean;
  pointed: boolean;
  group: string;
  over_water: boolean;
};

export type GlobeLinesData = {
  key: string;
  label: string;
  description: string;
  style: "river" | "road";
  pairs: GlobeArray;
  widths: GlobeArray;
  names: string[];
  kinds: GlobeArray | null;
  /** (kit 1.161.0) One per name, or none. */
  styles?: GlobeLineStyle[];
};

/** (kit 1.161.0) Pictures scattered over a categories layer's tiles, as the game scatters hills. */
export type GlobeSpritesData = {
  key: string;
  label: string;
  layer: string;
  textures: string[];
  nudge: number[];
  cells: number;
  size: [number, number];
  seed: number;
};

/** (kit 1.161.0) Light on the planet. */
export type GlobeLightData = {
  /** From the planet to the sun, or null for even light. */
  sun: [number, number, number] | null;
  day_night: boolean;
  surface: string;
};

export type GlobeTagsData = {
  key: string;
  label: string;
  names: string[];
  tiles: GlobeArray;
  tags: GlobeArray;
};

export type GlobeLabelData = {
  label: string;
  kind: string;
  position: [number, number, number];
  size: number;
};

export type GlobeBlockData = {
  type: "globe";
  title: string;
  description: string;
  tiles: number;
  positions: GlobeArray;
  ring_start: GlobeArray;
  ring: GlobeArray;
  layers: GlobeLayerData[];
  places: GlobePlaceData[];
  lines: GlobeLinesData[];
  tags: GlobeTagsData[];
  labels: GlobeLabelData[];
  /** (kit 1.161.0) */
  sprites?: GlobeSpritesData[];
  light?: GlobeLightData | null;
  /** (kit 1.161.0) "left": a left-handed game's positions, drawn mirrored so the planet is not its own mirror image. */
  handedness?: "left" | "right";
  labels_shown?: boolean;
  /** (kit 1.162.0) The game's path -> a file on this PC that draws it, for the pictures the globe names. */
  textures?: Record<string, string>;
};

export type TypedValues = Uint8Array | Uint16Array | Int32Array | Float32Array;
