/*
 * The game's own pictures on the globe (0.128.0; the owner's card of 30 Nov 2026, "the game's own, read locally"): each biome's
 * texture, the hill and mountain sheets, the large-scale texture over the land, and the places' icons. The kit finds them in
 * the person's own install and names the files (tool kit 1.162.0); the host hands over only files an answer named. Everything
 * here but loading is plain arithmetic, tested without a screen; globeScene draws the result.
 */
import { decodePicture } from "../media/decode";
import { readViewable } from "../media/desktopClient";
import type { Raster } from "../media/pixels";
import { neighbours, type Planet } from "./planet";
import { seeded } from "./noise";
import type { GlobeLayerData, GlobeSpritesData } from "./types";

export type Pictures = Map<string, Raster>;

/** Every picture the globe names, decoded; one that cannot be read is left out, and its part is drawn in plain colour. */
export async function loadPictures(
  textures: Record<string, string>,
): Promise<Pictures> {
  const found: Pictures = new Map();
  await Promise.all(
    Object.entries(textures).map(async ([path, file]) => {
      const read = await readViewable(file);
      if (read.state !== "ready") return;
      const picture = await decodePicture(file, read.bytes);
      if (picture.ok) found.set(path, picture.raster);
    }),
  );
  return found;
}

/** A picture resampled to size x size (bilinear), as RGBA bytes, so pictures of any size share one texture array. */
export function resample(raster: Raster, size: number): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  const { width, height, pixels } = raster;
  for (let y = 0; y < size; y++) {
    const fy = ((y + 0.5) / size) * height - 0.5;
    const y0 = Math.max(0, Math.floor(fy));
    const y1 = Math.min(height - 1, y0 + 1);
    const ty = Math.min(1, Math.max(0, fy - y0));
    for (let x = 0; x < size; x++) {
      const fx = ((x + 0.5) / size) * width - 0.5;
      const x0 = Math.max(0, Math.floor(fx));
      const x1 = Math.min(width - 1, x0 + 1);
      const tx = Math.min(1, Math.max(0, fx - x0));
      for (let c = 0; c < 4; c++) {
        const a = pixels[(y0 * width + x0) * 4 + c];
        const b = pixels[(y0 * width + x1) * 4 + c];
        const d = pixels[(y1 * width + x0) * 4 + c];
        const e = pixels[(y1 * width + x1) * 4 + c];
        const top = a + (b - a) * tx;
        const bottom = d + (e - d) * tx;
        out[(y * size + x) * 4 + c] = Math.round(top + (bottom - top) * ty);
      }
    }
  }
  return out;
}

/** The mean brightness of a picture, 0 to 1, so a texture laid over another darkens and lightens about its own middle. */
export function meanBrightness(raster: Raster): number {
  const { pixels } = raster;
  let sum = 0;
  const count = pixels.length / 4;
  for (let i = 0; i < pixels.length; i += 4)
    sum += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
  return count ? sum / count / 255 : 0.5;
}

export type Layers = {
  /** size x size x 4 bytes per layer, the layers one after another. */
  data: Uint8Array;
  count: number;
  size: number;
  /** For each category (or sprite grade), its layer, or -1 when it has no picture. */
  layerOf: number[];
};

/** Pictures by the paths a list names, stacked as layers of one texture array. */
export function stackLayers(
  paths: string[],
  pictures: Pictures,
  size: number,
): Layers {
  const layerOf: number[] = [];
  const stacked: Uint8Array[] = [];
  const seen = new Map<string, number>();
  for (const path of paths) {
    const picture = path ? pictures.get(path) : undefined;
    if (!picture) {
      layerOf.push(-1);
      continue;
    }
    let layer = seen.get(path);
    if (layer === undefined) {
      layer = stacked.length;
      seen.set(path, layer);
      stacked.push(resample(picture, size));
    }
    layerOf.push(layer);
  }
  const data = new Uint8Array(Math.max(1, stacked.length) * size * size * 4);
  stacked.forEach((layer, i) => data.set(layer, i * size * size * 4));
  return { data, count: Math.max(1, stacked.length), size, layerOf };
}

/** Each tile's texture layer plus one (0: none) in the red byte, laid out as the scene's per-tile textures are. */
export function tileLayers(
  layer: GlobeLayerData,
  values: ArrayLike<number>,
  layerOf: number[],
  width: number,
): Uint8Array {
  const rows = Math.ceil(values.length / width);
  const out = new Uint8Array(width * rows * 4);
  for (let t = 0; t < values.length; t++) {
    const raw = values[t];
    const category = layer.categories[raw];
    const found =
      category && !category.water && layer.missing !== raw
        ? (layerOf[raw] ?? -1)
        : -1;
    out[t * 4] = found + 1;
  }
  return out;
}

export type Sprites = {
  /** x, y, z per corner, four corners a sprite, in the planet's coordinates. */
  position: Float32Array;
  uv: Float32Array;
  /** The texture layer of each corner's sprite. */
  layer: Float32Array;
  index: Uint32Array;
};

/**
 * One picture per tile whose category has one, as the game scatters its hills (WorldDrawLayer_Hills, 1.7): a square lying
 * flat on the planet, 0.9 to 1.1 tiles across, turned at random, nudged off the tile's centre by up to the category's
 * nudge, showing one cell of its sheet. Placement comes from the kit's seed, so it never moves, though it is not where the
 * game puts each one.
 */
export function scatterSprites(
  planet: Planet,
  sprites: GlobeSpritesData,
  values: ArrayLike<number>,
  layerOf: number[],
  lift: number,
): Sprites {
  const random = seeded(sprites.seed);
  const cells = Math.max(1, sprites.cells);
  const p = planet.positions;
  const chosen: number[] = [];
  for (let t = 0; t < planet.tiles; t++)
    if ((layerOf[values[t]] ?? -1) >= 0) chosen.push(t);
  const position = new Float32Array(chosen.length * 12);
  const uv = new Float32Array(chosen.length * 8);
  const layer = new Float32Array(chosen.length * 4);
  const index = new Uint32Array(chosen.length * 6);
  chosen.forEach((tile, i) => {
    const grade = values[tile];
    const cx = p[tile * 3];
    const cy = p[tile * 3 + 1];
    const cz = p[tile * 3 + 2];
    // The tile's size: the mean distance from its point to its neighbours' points, which lie a tile apart.
    const around = neighbours(planet, tile);
    let spread = 0;
    for (const n of around)
      spread += Math.hypot(p[n * 3] - cx, p[n * 3 + 1] - cy, p[n * 3 + 2] - cz);
    const across = spread / Math.max(1, around.length);
    // Two directions lying flat on the planet at the tile.
    const [ux, uy, uz] = Math.abs(cy) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let ax = uy * cz - uz * cy;
    let ay = uz * cx - ux * cz;
    let az = ux * cy - uy * cx;
    const al = Math.hypot(ax, ay, az);
    ax /= al;
    ay /= al;
    az /= al;
    const bx = cy * az - cz * ay;
    const by = cz * ax - cx * az;
    const bz = cx * ay - cy * ax;
    const nudge = (sprites.nudge[grade] ?? 0) * across * random();
    const nudgeAngle = random() * Math.PI * 2;
    const ox =
      cx + (ax * Math.cos(nudgeAngle) + bx * Math.sin(nudgeAngle)) * nudge;
    const oy =
      cy + (ay * Math.cos(nudgeAngle) + by * Math.sin(nudgeAngle)) * nudge;
    const oz =
      cz + (az * Math.cos(nudgeAngle) + bz * Math.sin(nudgeAngle)) * nudge;
    const [low, high] = sprites.size;
    const half = ((low + (high - low) * random()) * across) / 2;
    const turn = random() * Math.PI * 2;
    const cell = Math.floor(random() * cells * cells);
    const u0 = (cell % cells) / cells;
    const v0 = Math.floor(cell / cells) / cells;
    const corners = [
      [-1, -1, u0, v0],
      [1, -1, u0 + 1 / cells, v0],
      [1, 1, u0 + 1 / cells, v0 + 1 / cells],
      [-1, 1, u0, v0 + 1 / cells],
    ];
    corners.forEach(([sx, sy, u, v], k) => {
      const da = (sx * Math.cos(turn) - sy * Math.sin(turn)) * half;
      const db = (sx * Math.sin(turn) + sy * Math.cos(turn)) * half;
      let x = ox + ax * da + bx * db;
      let y = oy + ay * da + by * db;
      let z = oz + az * da + bz * db;
      const scale = (1 + lift) / Math.hypot(x, y, z);
      x *= scale;
      y *= scale;
      z *= scale;
      position.set([x, y, z], (i * 4 + k) * 3);
      uv.set([u, v], (i * 4 + k) * 2);
      layer[i * 4 + k] = layerOf[grade];
    });
    index.set(
      [i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3],
      i * 6,
    );
  });
  return { position, uv, layer, index };
}
