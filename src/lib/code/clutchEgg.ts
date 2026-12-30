import { clamp, pathOf, scattered, TAU, type Point } from "../shell/drawing";
import type { Look, Pattern } from "./clutchLooks";

/**
 * One version as a dragon's egg (0.241.0): a band of its shell for each entry, from the crown down, in the look of the entry's
 * section. The shell is a real round thing seen a little from above: every scale is placed on it by how far round and how far down it
 * is, so scales narrow toward the edges as they would. No screen, no colour: layers name what they are, and `ClutchEgg.svelte` draws.
 */

/** How wide an egg is for its height. */
export const EGG_SHAPE = 0.77;
/** How much sharper the crown is than the foot. */
const TAPER = 0.21;
/** How far a level round the egg hangs down at its front, for how wide the egg is there. */
const TILT = 0.24;
/** A band thinner than this shows no pattern, so an egg with no room for more says how many it shows. */
export const THINNEST_BAND = 7;

export type LayerKind =
  "under" | "t0" | "t1" | "t2" | "lit" | "dim" | "edge" | "line" | "ring";
export type Layer = { kind: LayerKind; d: string };
export type Band = { section: string; look: Look; layers: Layer[] };
export type Egg = {
  width: number;
  height: number;
  outline: string;
  /** From the crown down, as many as there is room for. */
  bands: Band[];
  /** The line between each band and the next, and whether a new section begins there. */
  seams: { d: string; section: boolean }[];
  /** How wide those lines are: thinner where the bands are. */
  groove: number;
  /** The fine cracks of a version still being written; null for any other. */
  cracks: { d: string; fine: string } | null;
  /** How many entries the version has, whether or not each has a band. */
  entries: number;
};

/** Half the egg's width at this share of its height. */
function halfAt(width: number, v: number): number {
  const c = 2 * clamp(v, 0, 1) - 1;
  return (width / 2.045) * Math.sqrt(1 - c * c) * (1 + TAPER * c);
}

/** How many entries an egg this tall can show as bands. */
export const roomForBands = (height: number): number =>
  Math.max(1, Math.floor(height / THINNEST_BAND));

/** Places on the shell: how far round (0 in front, a quarter turn at each edge), and how far down its front (0 to 1). */
export function shellOf(width: number, height: number) {
  const front = (v: number) => height * v + TILT * halfAt(width, v);
  const last = front(0.965);
  /** Where on the height a share of the front falls: the front is a little longer than the side. */
  const levels = Array.from({ length: 101 }, (_, i) => {
    const wanted = (last * i) / 100;
    let low = 0;
    let high = 0.965;
    for (let turn = 0; turn < 20; turn++) {
      const mid = (low + high) / 2;
      if (front(mid) < wanted) low = mid;
      else high = mid;
    }
    return (low + high) / 2;
  });
  const levelOf = (down: number) => {
    const at = clamp(down, 0, 1) * 100;
    const i = Math.min(99, Math.floor(at));
    return levels[i]! + (levels[i + 1]! - levels[i]!) * (at - i);
  };
  const place = (round: number, down: number): Point => {
    // Below the last level the shell turns under, out of sight.
    const v = down > 1 ? 0.965 + (down - 1) * 0.5 : levelOf(down);
    const half = halfAt(width, v);
    const turn = clamp(round, -TAU / 4, TAU / 4);
    return [
      width / 2 + half * Math.sin(turn),
      height * v + TILT * half * Math.cos(turn),
    ];
  };
  const half = (down: number) => halfAt(width, levelOf(down));
  /** How far down its front a height on the page is. */
  const downAt = (y: number) => clamp(y / last, 0.5, 1);
  const outline = Array.from({ length: 73 }, (_, i): Point => {
    const v = (1 - Math.cos((TAU / 2) * (i / 72))) / 2;
    return [width / 2 + halfAt(width, v), height * v];
  });
  const other = outline
    .slice(1, -1)
    .reverse()
    .map(([x, y]): Point => [width - x, y]);
  return { place, half, downAt, outline: [...outline, ...other] };
}
type Shell = ReturnType<typeof shellOf>;

/** Outlines of one scale of each pattern, from -1 to 1 each way, with those that make its lit and its shaded side. */
type Tile = {
  shape: Point[];
  lit?: Point[];
  dim?: Point[];
  /** Lines drawn light, along the scale's lower lip. */
  edge?: Point[];
  /** Lines drawn dark. */
  line?: Point[];
  /** How much taller and wider than its place it is, so rows lie over the ones beneath. */
  over: Point;
  /** How wide it is for its height. */
  wide: number;
  /** Rows lie over the ones beneath, so each is drawn whole before the next one up. */
  laid?: boolean;
  stagger: number;
};

const arc = (
  from: number,
  to: number,
  steps: number,
  rx = 1,
  ry = 1,
  cx = 0,
  cy = 0,
): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });

const HALF = TAU / 2;

const TILES: Record<Exclude<Pattern, "ring" | "wave" | "net">, Tile> = {
  scale: {
    shape: [
      [-1, -1],
      [1, -1],
      [1, -0.15],
      ...arc(0, HALF, 8, 1, 1.15, 0, -0.15),
      [-1, -0.15],
    ],
    lit: [
      [-0.72, -0.9],
      [-0.12, -0.9],
      [-0.2, 0.55],
      ...arc(HALF * 0.62, HALF, 3, 0.8, 0.9, 0, -0.15),
    ],
    edge: arc(HALF * 0.06, HALF * 0.94, 8, 0.93, 1.04, 0, -0.15),
    over: [1, 1.7],
    wide: 1.12,
    laid: true,
    stagger: 0.5,
  },
  keel: {
    shape: [
      [-1, -1],
      [1, -1],
      [0.96, 0],
      [0.55, 0.62],
      [0, 1.15],
      [-0.55, 0.62],
      [-0.96, 0],
    ],
    lit: [
      [-0.86, -0.9],
      [0, -1],
      [0, 0.98],
      [-0.48, 0.5],
      [-0.84, -0.04],
    ],
    dim: [
      [0, -1],
      [0.92, -0.95],
      [0.88, 0],
      [0.5, 0.56],
      [0, 1.02],
    ],
    line: [
      [0, -1],
      [0, 0.95],
    ],
    edge: [
      [-0.9, 0.05],
      [-0.5, 0.6],
      [0, 1.08],
      [0.5, 0.6],
    ],
    over: [1, 1.75],
    wide: 0.84,
    laid: true,
    stagger: 0.5,
  },
  petal: {
    shape: [
      [0, -1.1],
      ...arc(-HALF * 0.35, HALF * 0.35, 4, 0.9, 0.9),
      [0, 1.1],
      ...arc(HALF * 0.65, HALF * 1.35, 4, 0.9, 0.9),
    ],
    lit: [
      [0, -0.95],
      [-0.45, -0.5],
      [-0.7, 0],
      [-0.45, 0.5],
      [0, 0.95],
    ],
    over: [0.92, 1],
    wide: 0.66,
    stagger: 0.5,
  },
  diamond: {
    shape: [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ],
    lit: [
      [0, -0.92],
      [0, 0],
      [-0.92, 0],
    ],
    dim: [
      [0, 0.92],
      [0, 0],
      [0.92, 0],
    ],
    edge: [
      [-0.5, -0.5],
      [0, -1],
      [0.5, -0.5],
    ],
    over: [0.94, 1.86],
    wide: 1.05,
    stagger: 0.5,
  },
  socket: {
    shape: arc(0, TAU, 12, 0.98, 0.98).slice(0, -1),
    dim: arc(0, TAU, 12, 0.7, 0.66, 0, -0.14).slice(0, -1),
    edge: arc(HALF * 0.12, HALF * 0.88, 6, 0.84, 0.84),
    over: [0.86, 0.9],
    wide: 1.25,
    stagger: 0.5,
  },
  pearl: {
    shape: arc(0, TAU, 12).slice(0, -1),
    lit: arc(0, TAU, 8, 0.42, 0.36, -0.26, -0.34).slice(0, -1),
    edge: arc(HALF * 0.15, HALF * 0.6, 4, 0.82, 0.82),
    over: [0.84, 0.84],
    wide: 1,
    stagger: 0.5,
  },
  chevron: {
    shape: [
      [-1, -0.1],
      [0, -0.95],
      [1, -0.1],
      [1, 0.55],
      [0, -0.3],
      [-1, 0.55],
    ],
    lit: [
      [-1, -0.1],
      [0, -0.95],
      [0, -0.3],
      [-1, 0.55],
    ],
    over: [1, 1.15],
    wide: 1.5,
    stagger: 0,
  },
  flute: {
    shape: [
      [-0.86, -1],
      [0.86, -1],
      [0.86, 1],
      [-0.86, 1],
    ],
    lit: [
      [-0.7, -1],
      [-0.1, -1],
      [-0.1, 1],
      [-0.7, 1],
    ],
    dim: [
      [0.4, -1],
      [0.86, -1],
      [0.86, 1],
      [0.4, 1],
    ],
    over: [1, 1],
    wide: 0.62,
    stagger: 0,
  },
  hex: {
    shape: [
      [-0.5, -1],
      [0.5, -1],
      [1, 0],
      [0.5, 1],
      [-0.5, 1],
      [-1, 0],
    ],
    lit: [
      [-0.44, -0.86],
      [0.44, -0.86],
      [0, 0],
      [-0.86, 0],
    ],
    dim: [
      [0.86, 0],
      [0.44, 0.86],
      [-0.44, 0.86],
      [0, 0],
    ],
    over: [1.2, 0.93],
    wide: 0.95,
    stagger: 0.5,
  },
  brick: {
    shape: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
    lit: [
      [-1, -1],
      [1, -1],
      [0.86, -0.66],
      [-0.86, -0.66],
      [-0.86, 0.7],
      [-1, 1],
    ],
    over: [0.92, 0.84],
    wide: 2,
    stagger: 0.5,
  },
  twist: {
    shape: [
      [-1, 1],
      [-0.15, 1],
      [1, -1],
      [0.15, -1],
    ],
    lit: [
      [-0.94, 1],
      [-0.6, 1],
      [0.55, -1],
      [0.2, -1],
    ],
    over: [1.35, 0.94],
    wide: 0.92,
    stagger: 0,
  },
  star: {
    shape: [
      [0, -1],
      [0.26, -0.26],
      [1, 0],
      [0.26, 0.26],
      [0, 1],
      [-0.26, 0.26],
      [-1, 0],
      [-0.26, -0.26],
    ],
    lit: [
      [0, -0.9],
      [0, 0],
      [-0.9, 0],
      [-0.26, -0.26],
    ],
    dim: [
      [0, 0.9],
      [0, 0],
      [0.9, 0],
      [0.26, 0.26],
    ],
    over: [1.05, 1.05],
    wide: 1.1,
    stagger: 0.5,
  },
  dash: {
    shape: [
      [-0.8, -0.6],
      [0.8, -0.6],
      [1, 0],
      [0.8, 0.6],
      [-0.8, 0.6],
      [-1, 0],
    ],
    lit: [
      [-0.8, -0.6],
      [0.8, -0.6],
      [0.9, -0.1],
      [-0.9, -0.1],
    ],
    over: [0.86, 0.7],
    wide: 2.3,
    stagger: 0.5,
  },
  plain: {
    shape: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
    over: [1.02, 1.02],
    wide: 3,
    stagger: 0.4,
  },
};

/** Lines round the shell, for the patterns that are lines and not scales: from one edge to the other. */
function across(
  shell: Shell,
  down: (round: number) => number,
  steps: number,
): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const round = -TAU / 4 + ((TAU / 2) * i) / steps;
    return shell.place(round, down(round));
  });
}

function bandLayers(
  shell: Shell,
  pattern: Pattern,
  [top, foot]: [number, number],
  size: number,
  height: number,
  words: string,
): Layer[] {
  const random = scattered(words);
  const tall = (foot - top) * height;
  /** Down one edge of the egg, so the band reaches all the way round to where the shell turns away. */
  const side = (way: 1 | -1) =>
    Array.from({ length: 13 }, (_, i) =>
      shell.place((way * TAU) / 4, top + ((foot - top) * i) / 12),
    );
  const strip = pathOf([
    ...across(shell, () => top - 0.02, 20),
    ...side(1),
    ...across(shell, () => foot + 0.012, 20).reverse(),
    ...side(-1).reverse(),
  ]);
  const found: Layer[] = [{ kind: "under", d: strip }];
  const wide = Math.max(4, shell.half((top + foot) / 2));

  if (pattern === "wave" || pattern === "net") {
    const lines = Math.max(1, Math.round(tall / (size * 0.62)));
    const step = (foot - top) / lines;
    const turns = Math.max(4, Math.round((wide * 3) / size));
    found.push({ kind: "t1", d: strip });
    const [one, two]: string[][] = [[], []];
    for (let i = 0; i < lines; i++) {
      const middle = top + (i + 0.5) * step;
      const wave = (way: number) =>
        pathOf(
          across(
            shell,
            (round) => middle + way * Math.sin(round * turns) * step * 0.34,
            turns * 5,
          ),
          false,
        );
      one.push(wave(1));
      if (pattern === "net") two.push(wave(-1));
      else
        two.push(
          pathOf(
            across(
              shell,
              (round) =>
                middle + step * 0.3 + Math.sin(round * turns) * step * 0.34,
              turns * 5,
            ),
            false,
          ),
        );
    }
    found.push({ kind: "line", d: two.join("") });
    found.push({ kind: pattern === "net" ? "ring" : "edge", d: one.join("") });
    return found;
  }

  const tile = pattern === "ring" ? TILES.pearl : TILES[pattern];
  const rows = Math.max(1, Math.round(tall / size));
  const step = (foot - top) / rows;
  const layers = (
    ["t0", "t1", "t2", "dim", "lit", "line", "edge"] as const
  ).map((kind) => ({ kind, d: [] as string[] }));
  const into = (kind: string, points: Point[], closed = true) =>
    layers.find((one) => one.kind === kind)!.d.push(pathOf(points, closed));
  const put = () => {
    for (const one of layers) {
      if (one.d.length > 0) found.push({ kind: one.kind, d: one.d.join("") });
      one.d = [];
    }
  };
  const rings: string[] = [];
  // From the foot up, so each row lies over the one beneath it.
  for (let row = rows - 1; row >= 0; row--) {
    const down = top + (row + 0.5) * step;
    const here = Math.max(size * 0.4, shell.half(down));
    const each = clamp((step * height * tile.wide) / here, 0.09, 1.25);
    const count = Math.ceil(TAU / 4 / each) + 1;
    const lean = (row % 2) * tile.stagger;
    for (let i = -count; i <= count; i++) {
      const round = (i + lean) * each;
      if (Math.abs(round) - each * 0.6 > TAU / 4) continue;
      const on = (points: Point[]) =>
        points.map(([a, b]) =>
          shell.place(
            round + (a * each * tile.over[0]) / 2,
            // Rows that lie over the ones beneath reach up under the row above, so each band's own lip is whole.
            Math.max(
              top,
              down +
                (b * step * tile.over[1]) / 2 -
                (tile.laid ? (step * (tile.over[1] - 1)) / 2 : 0),
            ),
          ),
        );
      if (pattern === "ring") {
        rings.push(pathOf(on(arc(0, TAU, 14, 1.36, 0.98).slice(0, -1))));
        continue;
      }
      const luck = random();
      into(luck < 0.3 ? "t0" : luck < 0.72 ? "t1" : "t2", on(tile.shape));
      if (tile.lit) into("lit", on(tile.lit));
      if (tile.dim) into("dim", on(tile.dim));
      if (tile.edge) into("edge", on(tile.edge), false);
      if (tile.line) into("line", on(tile.line), false);
    }
    if (tile.laid) put();
  }
  put();
  if (pattern === "ring") {
    found.push({ kind: "t0", d: strip });
    found.push({ kind: "ring", d: rings.join("") });
  }
  return found;
}

/** Fine cracks round the crown and down from it, as a shell has when what is inside is about to come out. */
function cracksOf(shell: Shell, words: string): { d: string; fine: string } {
  const random = scattered(`${words} cracks`);
  const wander = (
    from: Point,
    to: Point,
    steps: number,
    loose: number,
  ): Point[] =>
    Array.from({ length: steps + 1 }, (_, i): Point => {
      const share = i / steps;
      const ends = i === 0 || i === steps ? 0 : 1;
      return [
        from[0] + (to[0] - from[0]) * share + (random() - 0.5) * loose * ends,
        from[1] +
          (to[1] - from[1]) * share +
          (random() - 0.5) * loose * 0.3 * ends,
      ];
    });
  const drawn = (points: Point[]) =>
    pathOf(
      points.map(([round, down]) => shell.place(round, down)),
      false,
    );
  const crown = wander([-1.5, 0.3], [1.5, 0.27], 15, 0.3).map(
    ([round, down], i): Point => [round, down + (i % 2 ? 0.028 : -0.028)],
  );
  const wide = [drawn(crown)];
  const fine: string[] = [];
  for (let i = 2; i < crown.length - 1; i += 2) {
    const from = crown[i]!;
    const up = i % 4 === 0;
    const to: Point = [
      from[0] + (random() - 0.5) * 0.7,
      up ? 0.04 + random() * 0.1 : 0.46 + random() * 0.42,
    ];
    const branch = wander(from, to, 6, 0.24);
    (up ? fine : wide).push(drawn(branch));
    const fork = branch[3]!;
    fine.push(
      drawn(
        wander(
          fork,
          [
            fork[0] + (random() < 0.5 ? -1 : 1) * (0.2 + random() * 0.3),
            fork[1] + (up ? -0.05 : 0.1 + random() * 0.12),
          ],
          3,
          0.1,
        ),
      ),
    );
  }
  return { d: wide.join(""), fine: fine.join("") };
}

export type EggWish = {
  /** What it is of: the same words give the same shell. */
  version: string;
  sections: readonly string[];
  looks: ReadonlyMap<string, Look>;
  height: number;
  hatching?: boolean;
  /** How many rows of scales it has where there is room: an egg far off or small has fewer, and larger. */
  rows?: number;
  /** How much of its height lies in the straw: every band is kept above it, or the last entries would be out of sight. */
  sunk?: number;
};

const PLAIN: Look = { pattern: "plain", colour: "stone" };

export function drawEgg(wish: EggWish): Egg {
  const height = Math.max(24, wish.height);
  const width = height * EGG_SHAPE;
  const shell = shellOf(width, height);
  const seen = wish.sunk ? shell.downAt(height - wish.sunk) : 1;
  const shown = wish.sections.slice(0, roomForBands(height * seen));
  const each = seen / Math.max(1, shown.length);
  const size = clamp(
    Math.min(each * height, height / (wish.rows ?? 9.5)),
    4,
    34,
  );
  const bands = shown.map((section, i): Band => {
    const look = wish.looks.get(section) ?? PLAIN;
    return {
      section,
      look,
      layers: bandLayers(
        shell,
        look.pattern,
        [i * each, i === shown.length - 1 ? 1 : (i + 1) * each],
        size,
        height,
        `${wish.version} ${i}`,
      ),
    };
  });
  return {
    width,
    height,
    outline: pathOf(shell.outline),
    bands,
    seams: shown.slice(1).map((section, i) => ({
      d: pathOf(
        across(shell, () => (i + 1) * each, 24),
        false,
      ),
      section: section !== shown[i],
    })),
    groove: clamp(each * height * 0.15, 1.2, 3.6),
    cracks: wish.hatching ? cracksOf(shell, wish.version) : null,
    entries: wish.sections.length,
  };
}
