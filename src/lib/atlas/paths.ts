/*
 * Rivers and roads as ribbons, built as the game builds its own (WorldDrawLayer_Paths.GeneratePaths, read from the 1.7
 * code, 30 Nov 2026): in each tile a soft patch round the centre, and from it a strip to the middle of each edge a line
 * crosses, full colour along its middle and clear at its sides, so neighbouring tiles' strips meet edge to edge. A tile
 * a line only passes straight through is one strip from edge to edge. Each pass of every kind is drawn lowest layer
 * first, so a road's wide dark pass becomes its outline. Points are bent by noise as the kit's style says. Plain
 * arithmetic, tested without a screen; globeScene draws the result.
 */
import { hexToRgb } from "./colours";
import { makeLayeredNoise } from "./noise";
import { neighbours, type Planet } from "./planet";
import type { GlobeLineStyle } from "./types";

export type Ribbons = {
  position: Float32Array;
  /** RGBA, 0 to 255. */
  colour: Uint8Array;
  index: Uint32Array;
};

export type RibbonInput = {
  planet: Planet;
  /** Two tiles a piece. */
  pairs: ArrayLike<number>;
  /** One per piece: an index into styles. */
  kinds: ArrayLike<number> | null;
  styles: GlobeLineStyle[];
  /** 1 for a water tile. */
  water: Uint8Array;
  /** How far above the surface, in planet radii. */
  lift: number;
  seed: number;
};

type Node = { side: number; width: number; style: GlobeLineStyle };

class Builder {
  positions: number[] = [];
  colours: number[] = [];
  index: number[] = [];

  get count(): number {
    return this.positions.length / 3;
  }

  push(p: [number, number, number], rgb: number[], alpha: number): void {
    this.positions.push(p[0], p[1], p[2]);
    this.colours.push(rgb[0], rgb[1], rgb[2], alpha);
  }

  tri(a: number, b: number, c: number): void {
    this.index.push(a, b, c);
  }
}

function lerp(
  a: [number, number, number],
  b: [number, number, number],
  share: number,
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share,
    a[2] + (b[2] - a[2]) * share,
  ];
}

/** A tile's corners in the game's order: the game's corner k and k + 1 bound the edge it shares with neighbour k. */
function gameCorners(planet: Planet, tile: number): [number, number, number][] {
  const around = neighbours(planet, tile);
  const p = planet.positions;
  const count = around.length;
  const out: [number, number, number][] = [];
  for (let j = 0; j < count; j++) {
    // Our corner k is the centre of (tile, neighbour k, neighbour k + 1); the game's corner j is our corner j - 1.
    const k = (j - 1 + count) % count;
    const a = around[k] * 3;
    const b = around[(k + 1) % count] * 3;
    const x = p[tile * 3] + p[a] + p[b];
    const y = p[tile * 3 + 1] + p[a + 1] + p[b + 1];
    const z = p[tile * 3 + 2] + p[a + 2] + p[b + 2];
    const length = Math.hypot(x, y, z);
    out.push([x / length, y / length, z / length]);
  }
  return out;
}

/** Each tile's lines: which side they leave by and of what kind, as the game keeps them on both tiles of a piece. */
export function linesByTile(
  planet: Planet,
  pairs: ArrayLike<number>,
  kinds: ArrayLike<number> | null,
): Map<number, { side: number; kind: number }[]> {
  const found = new Map<number, { side: number; kind: number }[]>();
  const add = (tile: number, other: number, kind: number) => {
    const side = neighbours(planet, tile).indexOf(other);
    if (side < 0) return;
    const list = found.get(tile) ?? [];
    list.push({ side, kind });
    found.set(tile, list);
  };
  for (let i = 0; i < pairs.length / 2; i++) {
    const kind = kinds ? kinds[i] : 0;
    add(pairs[i * 2], pairs[i * 2 + 1], kind);
    add(pairs[i * 2 + 1], pairs[i * 2], kind);
  }
  return found;
}

/** Every ribbon of a set of lines, ready for the graphics card. */
export function buildRibbons(input: RibbonInput): Ribbons {
  const { planet, styles, water, lift } = input;
  const builder = new Builder();
  const byTile = linesByTile(planet, input.pairs, input.kinds);
  const noise = [0, 1, 2].map((axis) =>
    makeLayeredNoise(input.seed + axis * 101),
  );
  const p = planet.positions;

  const bent = (
    point: [number, number, number],
    style: GlobeLineStyle,
    strength: number,
  ): [number, number, number] => {
    let [x, y, z] = point;
    if (style.bend > 0 && strength > 0) {
      const f = style.bend_frequency;
      let dx = noise[0](x * f, y * f, z * f);
      let dy = noise[1](x * f, y * f, z * f);
      let dz = noise[2](x * f, y * f, z * f);
      if (style.bend_squashed) {
        // The game's roads: the noise squeezed so it never passes its strength.
        const size = Math.hypot(dx, dy, dz);
        if (size > 0.0001) {
          const squeezed = (1 / (1 + Math.exp(-size * 2))) * 2 - 1;
          dx = (dx / size) * squeezed;
          dy = (dy / size) * squeezed;
          dz = (dz / size) * squeezed;
        }
      }
      const amount = style.bend * strength;
      x += dx * amount;
      y += dy * amount;
      z += dz * amount;
    }
    const scale = (1 + lift) / Math.hypot(x, y, z);
    return [x * scale, y * scale, z * scale];
  };

  // The middle of a tile bends only for plain noise (the game's rivers); squeezed noise (its roads) bends the ends alone.
  const middleStrength = (style: GlobeLineStyle) =>
    style.bend_squashed ? 0 : 1;

  const layers = [
    ...new Set(
      styles.flatMap((style) => style.passes.map((pass) => pass.layer)),
    ),
  ].sort((a, b) => a - b);

  for (const layer of layers) {
    for (const [tile, lines] of byTile) {
      const nodes: Node[] = [];
      let rgb: number[] | null = null;
      for (const line of lines) {
        const style = styles[line.kind];
        if (!style) continue;
        const pass = style.passes.find(
          (candidate) => candidate.layer === layer,
        );
        if (pass && pass.width > 0 && rgb === null) rgb = hexToRgb(pass.colour);
        nodes.push({ side: line.side, width: pass?.width ?? 0, style });
      }
      if (rgb === null || !nodes.length) continue;
      if (water[tile] && nodes.every((node) => !node.style.over_water))
        continue;
      let smooth = true;
      for (let i = 0; i < nodes.length - 1; i++)
        if (nodes[i].style.group !== nodes[i + 1].style.group) smooth = false;
      pathsInTile(tile, nodes, rgb, smooth);
    }
  }

  function pathsInTile(
    tile: number,
    nodes: Node[],
    rgb: number[],
    smooth: boolean,
  ) {
    const corners = gameCorners(planet, tile);
    const around = neighbours(planet, tile);
    const count = corners.length;
    const centre: [number, number, number] = [
      p[tile * 3],
      p[tile * 3 + 1],
      p[tile * 3 + 2],
    ];

    const endpoint = (node: Node) => {
      const other = around[node.side];
      // Where water lies beside both tiles, a road bends half as far there (AddPathEndpoint).
      const otherAround = neighbours(planet, other);
      let near = 1;
      for (const n of around)
        if (water[n] && otherAround.includes(n)) {
          near = 0.5;
          break;
        }
      const a = bent(corners[node.side], node.style, near);
      const b = bent(corners[(node.side + 1) % count], node.style, near);
      // Back onto the sphere: a point along the edge's chord would sink under the ground on a large tile.
      const across = (share: number) => {
        const [x, y, z] = lerp(a, b, share);
        const scale = (1 + lift) / Math.hypot(x, y, z);
        return [x * scale, y * scale, z * scale] as [number, number, number];
      };
      builder.push(across(0.5 - node.width), rgb, 0);
      builder.push(across(0.5), rgb, 255);
      builder.push(across(0.5 + node.width), rgb, 0);
    };

    const first = nodes[0];
    if (nodes.length === 1 && first.style.pointed) {
      const base = builder.count;
      endpoint(first);
      builder.push(bent(centre, first.style, 1), rgb, 0);
      builder.tri(base, base + 3, base + 1);
      builder.tri(base + 1, base + 3, base + 2);
      return;
    }
    if (nodes.length === 2 && smooth) {
      const a = nodes[0].side;
      const b = nodes[1].side;
      if (
        Math.abs(a - b) > 1 &&
        (((a - b + count) % count) + count) % count > 1
      ) {
        const base = builder.count;
        endpoint(nodes[0]);
        endpoint(nodes[1]);
        builder.tri(base, base + 5, base + 1);
        builder.tri(base + 5, base + 4, base + 1);
        builder.tri(base + 1, base + 4, base + 2);
        builder.tri(base + 4, base + 3, base + 2);
        return;
      }
    }
    let widest = 0;
    for (const node of nodes) widest = Math.max(widest, node.width);
    const strength = middleStrength(first.style);
    const middle = builder.count;
    builder.push(bent(centre, first.style, strength), rgb, 255);
    const ring = builder.count;
    for (let k = 0; k < count; k++) {
      builder.push(
        bent(lerp(centre, corners[k], widest), first.style, strength),
        rgb,
        0,
      );
      builder.tri(middle, ring + ((k + 1) % count), ring + k);
    }
    for (const node of nodes) {
      if (node.width === 0) continue;
      const base = builder.count;
      endpoint(node);
      builder.tri(base, ring + ((node.side + count - 1) % count), middle);
      builder.tri(base, middle, base + 1);
      builder.tri(base + 1, middle, base + 2);
      builder.tri(middle, ring + ((node.side + 2) % count), base + 2);
    }
  }

  return {
    position: new Float32Array(builder.positions),
    colour: new Uint8Array(builder.colours),
    index: new Uint32Array(builder.index),
  };
}
