import { makeLayeredNoise } from "../atlas/noise";
import {
  at,
  clamp,
  mix,
  n1,
  pathOf,
  scattered,
  seedOf,
  smooth,
  TAU,
  type Point,
} from "../shell/drawing";
import { flowing, type Chart, type River } from "./rivers";

/**
 * What stands round the rivers on the Timeline's chart (0.242.0): contour lines, hachured hills, woods, stars, the coast's lines and
 * the sea's. Only scenery: it says nothing, keeps clear of every river and mark, and is the same each time the same chart is drawn.
 * Tested with no screen; `Chart.svelte` only draws it.
 */

/** One drawing used many times over: its pieces, each with what it is made of, which the page colours. */
export type Piece = {
  as:
    | "shade"
    | "body"
    | "tree-shade"
    | "tree-body"
    | "light"
    | "hatch"
    | "lamp"
    | "edge";
  d: string;
};
export interface Stamp {
  id: string;
  /** How wide and high it stands, from the middle of its foot. */
  wide: number;
  high: number;
  pieces: Piece[];
}

const zig = (
  from: Point,
  to: Point,
  steps: number,
  rough: number,
  next: () => number,
): Point[] =>
  Array.from({ length: steps + 1 }, (_, i): Point => {
    const share = i / steps;
    const inner = i > 0 && i < steps ? 1 : 0;
    return [
      mix(from[0], to[0], share) + inner * (next() - 0.5) * rough,
      mix(from[1], to[1], share) + inner * (next() - 0.5) * rough * 0.8,
    ];
  });

/** A mountain as old charts have them: the side away from the moon in shade and hatched, the other lit. */
function peak(id: string, wide: number, high: number): Stamp {
  const next = scattered(`peak ${id}`);
  const top: Point = [(next() - 0.5) * wide * 0.2, -high];
  const left = zig(top, [-wide / 2, 0], 6, 6, next);
  const right = zig(top, [wide / 2, 0], 6, 6, next);
  const spine = zig(
    top,
    [wide * (0.02 + next() * 0.12), -high * 0.08],
    6,
    9,
    next,
  );
  const hatch: string[] = [];
  for (let i = 1; i <= 15; i++) {
    const share = i / 16;
    const s = share * 6;
    const k = Math.min(5, Math.floor(s));
    const x = mix(left[k]![0], left[k + 1]![0], s - k);
    const y = mix(left[k]![1], left[k + 1]![1], s - k);
    const long = high * (0.16 + next() * 0.3) * (1 - share * 0.5);
    hatch.push(`M${n1(x + 1.5)} ${n1(y + 1)}l${n1(long * 0.34)} ${n1(long)}`);
  }
  const snow = [
    top,
    ...right.slice(1, 3),
    [right[2]![0] - 4, right[2]![1] + 3] as Point,
    [mix(spine[2]![0], right[2]![0], 0.6), right[2]![1] - 5] as Point,
    [mix(spine[2]![0], right[2]![0], 0.3), right[2]![1] + 5] as Point,
    ...spine.slice(1, 3).reverse(),
  ];
  return {
    id,
    wide,
    high,
    pieces: [
      { as: "shade", d: pathOf([...left, [0, 3], ...spine.slice().reverse()]) },
      { as: "body", d: pathOf([...right, [0, 3], ...spine.slice().reverse()]) },
      { as: "light", d: pathOf(snow) },
      { as: "hatch", d: hatch.join("") },
      { as: "edge", d: pathOf([...left.slice().reverse(), ...right], false) },
    ],
  };
}

function hill(id: string, wide: number, high: number): Stamp {
  const next = scattered(`hill ${id}`);
  const w = wide / 2;
  const lean = (next() - 0.5) * w * 0.4;
  const over = `C${n1(-w * 0.6)} 0 ${n1(lean - w * 0.42)} ${-high} ${n1(lean)} ${-high}C${n1(lean + w * 0.42)} ${-high} ${n1(w * 0.62)} 0 ${n1(w)} 0`;
  const hatch = Array.from({ length: 9 }, (_, i) => {
    const share = 0.12 + (i / 9) * 0.62;
    const x = -w * (1 - share) * 0.92;
    const y = -high * smooth(0, 1, share) * 0.94;
    const long = high * (0.2 + next() * 0.24) * (0.5 + share * 0.6);
    return `M${n1(x + 1)} ${n1(y + 1)}l${n1(long * 0.45)} ${n1(long * 0.9)}`;
  });
  return {
    id,
    wide,
    high,
    pieces: [
      { as: "shade", d: `M${-w} 0${over}Z` },
      {
        as: "body",
        d: `M${n1(lean)} ${-high}C${n1(lean + w * 0.42)} ${-high} ${n1(w * 0.62)} 0 ${n1(w)} 0H${n1(lean + 4)}C${n1(lean + 8)} ${n1(-high * 0.4)} ${n1(lean - 3)} ${n1(-high * 0.7)} ${n1(lean)} ${-high}Z`,
      },
      { as: "hatch", d: hatch.join("") },
      { as: "edge", d: `M${-w} 0${over}` },
    ],
  };
}

/** A few firs, each darker on the side away from the moon. */
function firs(id: string, count: number): Stamp {
  const next = scattered(`firs ${id}`);
  const shade: string[] = [];
  const light: string[] = [];
  const wide = count * 8 + 8;
  const all = Array.from({ length: count }, (_, i) => ({
    x: (i - (count - 1) / 2) * 8 + (next() - 0.5) * 4,
    y: (next() - 0.5) * 7,
    high: 15 + next() * 9,
  })).sort((a, b) => a.y - b.y);
  for (const { x, y, high } of all) {
    const w = high * 0.3;
    const tier = (k: number, side: number) =>
      `L${n1(x + side * w * (0.42 + k * 0.24))} ${n1(y - high * (0.66 - k * 0.24))}L${n1(x + side * w * (0.16 + k * 0.16))} ${n1(y - high * (0.66 - k * 0.24) - 1)}`;
    const down = (side: number) => [0, 1, 2].map((k) => tier(k, side)).join("");
    shade.push(`M${n1(x)} ${n1(y - high)}${down(-1)}L${n1(x)} ${n1(y)}Z`);
    light.push(`M${n1(x)} ${n1(y - high)}${down(1)}L${n1(x)} ${n1(y)}Z`);
  }
  return {
    id,
    wide,
    high: 26,
    pieces: [
      { as: "tree-shade", d: shade.join("") },
      { as: "tree-body", d: light.join("") },
    ],
  };
}

function grove(id: string, count: number): Stamp {
  const next = scattered(`grove ${id}`);
  const shade: string[] = [];
  const body: string[] = [];
  const hatch: string[] = [];
  const all = Array.from({ length: count }, (_, i) => ({
    x: (i - (count - 1) / 2) * 9 + (next() - 0.5) * 4,
    y: (next() - 0.5) * 6 - 6,
    r: 5 + next() * 3,
  })).sort((a, b) => a.y - b.y);
  for (const { x, y, r } of all) {
    hatch.push(`M${n1(x)} ${n1(y + r - 1)}v5`);
    shade.push(
      `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0Z`,
    );
    body.push(
      `M${n1(x - r * 0.2)} ${n1(y - r * 0.8)}a${n1(r * 0.8)} ${n1(r * 0.8)} 0 0 1 ${n1(r * 0.7)} ${n1(r * 1.4)}a${n1(r * 1.1)} ${n1(r * 1.1)} 0 0 0 ${n1(-r * 0.7)} ${n1(-r * 1.4)}Z`,
    );
  }
  return {
    id,
    wide: count * 9 + 8,
    high: 22,
    pieces: [
      { as: "hatch", d: hatch.join("") },
      { as: "tree-shade", d: shade.join("") },
      { as: "tree-body", d: body.join("") },
    ],
  };
}

/** A castle on its crag, a light in every hall: once, and only where there is wide land. */
const CASTLE: Stamp = {
  id: "castle",
  wide: 132,
  high: 104,
  pieces: [
    {
      as: "shade",
      d: "M-66 2L-52 -14L-44 -18L-36 -36L-24 -44L26 -46L36 -34L46 -28L54 -12L66 2Z",
    },
    {
      as: "body",
      d: "M8 -45L26 -46L36 -34L46 -28L54 -12L66 2H12L20 -16L10 -28Z",
    },
    {
      as: "hatch",
      d: "M-48 -12L-54 -2M-42 -16L-46 -2M-36 -32L-38 -6M-29 -38L-30 -8M-21 -42L-22 -12M-13 -42L-12 -16M-5 -42L-2 -20M24 -40L32 -14M32 -34L42 -10M42 -26L50 -6",
    },
    {
      as: "shade",
      d: "M-30 -40V-62H-22V-54H-16V-78H-6V-58H0V-92H7V-40ZM12 -42V-66H20V-42Z",
    },
    {
      as: "body",
      d: "M-11 -78H-6V-41H-11ZM3 -92H7V-41H3ZM7 -54H12V-41H7ZM16 -66H20V-42H16ZM-26 -62H-22V-42H-26ZM20 -52H28V-42H20Z",
    },
    {
      as: "body",
      d: "M-18.5 -77L-11 -94L-3.5 -77ZM-2.5 -91L3.5 -108L9.5 -91ZM9.5 -65L16 -79L22.5 -65ZM-32 -61L-26 -73L-20 -61Z",
    },
    {
      as: "lamp",
      d: "M-14 -70h2.4v4h-2.4ZM-14 -60h2.4v4h-2.4ZM1.4 -84h2.4v4.4h-2.4ZM1.4 -72h2.4v4.4h-2.4ZM1.4 -60h2.4v4.4h-2.4ZM14 -60h2.2v3.6h-2.2ZM-27.4 -55h2.2v3.4h-2.2ZM-9 -48h5a2.5 2.5 0 0 0 -5 0Z",
    },
    {
      as: "edge",
      d: "M-66 2L-52 -14L-44 -18L-36 -36L-24 -44M26 -46L36 -34L46 -28L54 -12L66 2",
    },
  ],
};

/** Three roofs with a lamp in each window. */
const HAMLET: Stamp = {
  id: "hamlet",
  wide: 46,
  high: 22,
  pieces: [
    {
      as: "shade",
      d: "M-20 0V-8L-13 -14L-6 -8V0ZM-3 1V-10L5 -18L13 -10V1ZM12 0V-6L17 -11L22 -6V0Z",
    },
    {
      as: "body",
      d: "M-22 -7.5L-13 -15.5L-4 -7.5L-6 -6.5L-13 -12.5L-20 -6.5ZM-5 -9.5L5 -19.5L15 -9.5L13 -8.5L5 -16L-3 -8.5ZM11 -5.5L17 -12L23 -5.5L21.5 -5L17 -9.5L12.5 -5Z",
    },
    {
      as: "lamp",
      d: "M-14.6 -6h3v3.4h-3ZM2 -7h2.6v3.6h-2.6ZM6.6 -7h2.6v3.6h-2.6ZM16 -4.4h2.4v2.6h-2.4Z",
    },
  ],
};

/** A tower on a rise, one window lit. */
const TOWER: Stamp = {
  id: "tower",
  wide: 34,
  high: 40,
  pieces: [
    { as: "shade", d: "M-17 1C-12 -7 12 -7 17 1Z" },
    { as: "shade", d: "M-6 -4L-5 -28H0V-4Z" },
    { as: "body", d: "M6 -4L5 -28H0V-4Z" },
    {
      as: "body",
      d: "M-7.5 -28V-34H-4.5V-31H-1.5V-34H1.5V-31H4.5V-34H7.5V-28Z",
    },
    { as: "lamp", d: "M-1.4 -22a1.4 1.4 0 0 1 2.8 0v3.6h-2.8Z" },
  ],
};

/** A ring of standing stones. */
const STONES: Stamp = {
  id: "stones",
  wide: 40,
  high: 18,
  pieces: [
    {
      as: "shade",
      d: "M-18 0L-17 -12L-13 -13L-12 0ZM-7 -3L-6.6 -15H-2.6L-2 -3ZM3 -3L3.4 -14L7.4 -15L8 -3ZM12 0L13 -12L17 -11L18 0Z",
    },
    {
      as: "body",
      d: "M-14.6 0L-14.4 -12.6L-13 -13L-12 0ZM-4 -3L-4 -15H-2.6L-2 -3ZM6 -3L6 -14.6L7.4 -15L8 -3ZM16 0L16 -11.4L17 -11L18 0ZM-8 -15.4L9 -16.6V-14L-8 -13Z",
    },
  ],
};

export const STAMPS: readonly Stamp[] = [
  peak("peak-1", 66, 50),
  peak("peak-2", 58, 40),
  peak("peak-3", 74, 44),
  peak("peak-4", 50, 34),
  hill("hill-1", 58, 17),
  hill("hill-2", 46, 13),
  firs("firs-1", 5),
  firs("firs-2", 3),
  firs("firs-3", 7),
  grove("grove-1", 4),
  grove("grove-2", 6),
  HAMLET,
  TOWER,
  STONES,
  CASTLE,
];
const STAMP = new Map(STAMPS.map((stamp) => [stamp.id, stamp]));
const MOUNTAINS = ["peak-1", "peak-3", "peak-2", "peak-4", "hill-1", "hill-2"];
const WOODS = ["firs-3", "firs-1", "grove-2", "firs-2", "grove-1"];
const RARE = ["tower", "hamlet", "stones"];

export interface Placed {
  id: string;
  x: number;
  y: number;
  scale: number;
}

type Glints = { river: River; d: string }[];

export interface Scenery {
  contours: string;
  strong: string;
  placed: Placed[];
  /** The hills a river springs from, behind its first water. */
  springs: Placed[];
  /** Two ranges on the horizon. */
  ranges: [string, string];
  stars: { x: number; y: number; r: number; faint: number }[];
  sea: string;
  /** The sea's own hatching along the coast, nearest first. */
  tides: string[];
  waves: string;
  swell: string;
  /** Glints where each river still running comes out. */
  mouths: { river: River; d: string }[];
  /** Stars of light on each river's water, in two halves that breathe by turns. */
  glints: [Glints, Glints];
  /** The coast alone, for a stark theme. */
  coast: string;
  /** Where a river that ended alone sinks: sand. */
  sands: { x: number; y: number; dots: string }[];
}

/** Each river's middle and half width at a place across; nothing where it does not run. */
function across(river: River, x: number): readonly number[] | null {
  const { course } = river;
  if (course.length < 2 || x < river.from || x > river.to) return null;
  const step = course[1]![0] - course[0]![0];
  return course[
    clamp(Math.round((x - course[0]![0]) / step), 0, course.length - 1)
  ]!;
}

/** Lines of one height round the rivers, which run in the valleys between. */
function contours(chart: Chart): { contours: string; strong: string } {
  const dx = 24;
  const dy = 11;
  const x0 = chart.names - 24;
  const y0 = chart.horizon;
  const cols = Math.ceil((chart.shore + 40 - x0) / dx) + 1;
  const rows = Math.ceil((chart.height - y0) / dy) + 1;
  const noise = makeLayeredNoise(seedOf("land"), 3);
  const field = new Float32Array(cols * rows);
  for (let c = 0; c < cols; c++) {
    const x = x0 + c * dx;
    const here = chart.rivers.flatMap((river) => {
      const on = across(river, x);
      return on ? [[on[1]!, on[2]!] as const] : [];
    });
    const ends = chart.rivers.filter(
      (river) => river.from > x && river.from - x < 120,
    );
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * dy;
      let away = 90;
      for (const [mid, half] of here)
        away = Math.min(away, Math.abs(y - mid) - half);
      for (const river of ends)
        away = Math.min(
          away,
          Math.hypot(river.from - x, y - river.course[0]![1]),
        );
      field[r * cols + c] =
        1.15 * smooth(0, 80, away) + 0.75 * noise(x / 170, y / 80, 0.3);
    }
  }
  const lines: [string[], string[]] = [[], []];
  let level = 0.24;
  for (let k = 0; level < 1.9; k++, level += 0.17) {
    // Each cell's edges a line crosses, joined into whole lines so that they can be drawn smooth.
    const joined = new Map<number, number[]>();
    const join = (a: number, b: number) => {
      const from = joined.get(a);
      if (from) from.push(b);
      else joined.set(a, [b]);
      const to = joined.get(b);
      if (to) to.push(a);
      else joined.set(b, [a]);
    };
    for (let r = 0; r < rows - 1; r++)
      for (let c = 0; c < cols - 1; c++) {
        const i = r * cols + c;
        const a = field[i]! > level;
        const b = field[i + 1]! > level;
        const d = field[i + cols]! > level;
        const e = field[i + cols + 1]! > level;
        if (a === b && b === d && d === e) continue;
        const cuts: number[] = [];
        if (a !== b) cuts.push(i * 2);
        if (b !== e) cuts.push((i + 1) * 2 + 1);
        if (d !== e) cuts.push((i + cols) * 2);
        if (a !== d) cuts.push(i * 2 + 1);
        join(cuts[0]!, cuts[1]!);
        if (cuts.length === 4) join(cuts[2]!, cuts[3]!);
      }
    const pointOf = (edge: number): Point => {
      const i = edge >> 1;
      const c = i % cols;
      const r = (i - c) / cols;
      const other = edge % 2 === 0 ? i + 1 : i + cols;
      const share = clamp(
        (level - field[i]!) / (field[other]! - field[i]! || 1),
        0,
        1,
      );
      return edge % 2 === 0
        ? [x0 + (c + share) * dx, y0 + r * dy]
        : [x0 + c * dx, y0 + (r + share) * dy];
    };
    const seen = new Set<number>();
    const follow = (start: number) => {
      const line = [start];
      seen.add(start);
      let here = start;
      for (;;) {
        const on = joined.get(here)!.find((one) => !seen.has(one));
        if (on === undefined) break;
        seen.add(on);
        line.push(on);
        here = on;
      }
      if (line.length < 5) return;
      const closed = joined.get(here)!.includes(start) && line.length > 5;
      lines[k % 4 === 1 ? 1 : 0].push(
        flowing((closed ? [...line, start] : line).map(pointOf)),
      );
    };
    for (const [edge, next] of joined)
      if (next.length === 1 && !seen.has(edge)) follow(edge);
    for (const edge of joined.keys()) if (!seen.has(edge)) follow(edge);
  }
  return { contours: lines[0].join(""), strong: lines[1].join("") };
}

/** Hills, woods and a lamp or two, wherever there is land to stand on. */
function standing(chart: Chart): Placed[] {
  const next = scattered("standing");
  const biome = makeLayeredNoise(seedOf("woods"), 2);
  const taken: { x: number; y: number; w: number; id: string }[] = [];
  const found: Placed[] = [];
  /** Whether a thing of this size, with its foot here, stands clear of all water, every mark and every mouth. */
  function free(x: number, y: number, wide: number, high: number): boolean {
    if (
      x - wide / 2 < chart.names + 6 ||
      x + wide / 2 > chart.shore - 24 ||
      y - high < chart.top - 6 ||
      y > chart.height - 8
    )
      return false;
    if (chart.road && y > chart.road.top - 4) return false;
    for (const river of chart.rivers) {
      if (river.to < x - wide / 2 - 8 || river.from > x + wide / 2 + 8)
        continue;
      if (
        river.top - 90 > y + 8 ||
        (river.fate !== "joins" && river.top + river.height < y - high)
      )
        continue;
      for (let i = -2; i <= 2; i++) {
        const on = across(river, x + (i / 4) * wide);
        if (!on) continue;
        // A mark and its number stand out of a narrow river: 18 px above its middle, 22 below.
        if (
          y > on[1]! - Math.max(19, on[2]! + 3) &&
          y - high < on[1]! + Math.max(23, on[2]! + 3)
        )
          return false;
      }
    }
    return true;
  }
  /** What stands on its own: the castle, and each lit house. */
  const homes: typeof taken = [];
  const put = (id: string, x: number, y: number, scale: number) => {
    const one = { x, y, w: STAMP.get(id)!.wide * scale, id };
    taken.push(one);
    if (id === "castle" || RARE.includes(id)) homes.push(one);
    found.push({ id, x, y, scale });
  };
  // The castle first, on the widest land there is: the rest keeps clear of it.
  for (const scale of [1.25, 1, 0.8]) {
    const { wide, high } = CASTLE;
    const spots: Point[] = [];
    for (let y = chart.top + high * scale; y < chart.foot; y += 16)
      for (let x = chart.shore - 150; x > chart.names + 60; x -= 40)
        if (free(x, y, wide * scale + 20, high * scale)) spots.push([x, y]);
    if (spots.length === 0) continue;
    const [x, y] = spots[Math.floor(next() * Math.min(12, spots.length))]!;
    put("castle", x, y, scale);
    break;
  }
  let rare = 0;
  const nearRare = (x: number, y: number) =>
    homes.some(
      (one) =>
        (one.id === "castle" &&
          Math.abs(one.x - x) < one.w * 0.5 + 40 &&
          y > one.y - 110 * (one.w / 132) &&
          y < one.y + 44) ||
        (one.id !== "castle" && Math.hypot(one.x - x, one.y - y) < 40),
    );
  for (let y = chart.top + 16; y < chart.foot + 6; y += 21) {
    for (let x = chart.names + 30; x < chart.shore - 20; x += 40) {
      const px = x + (next() - 0.5) * 34;
      const py = y + (next() - 0.5) * 13;
      const wild = biome(px / 230, py / 105, 0.7) + (next() - 0.5) * 0.12;
      const pick = next();
      const size = 0.8 + next() * 0.55;
      const kinds =
        pick > 0.95 && rare < 10
          ? RARE
          : wild > 0.13
            ? MOUNTAINS.slice(Math.floor(next() * 3))
            : wild < -0.1
              ? WOODS.slice(Math.floor(next() * 3))
              : pick < 0.16
                ? ["hill-1", "hill-2", "firs-2"]
                : [];
      if (kinds.length === 0 || nearRare(px, py)) continue;
      const id = kinds.find((one) => {
        const { wide, high } = STAMP.get(one)!;
        return (
          free(px, py, wide * size, high * size) &&
          !taken.some(
            (t) =>
              Math.abs(t.y - py) < 15 &&
              Math.abs(t.x - px) < (t.w + wide * size) * 0.34,
          ) &&
          // A lamp's house stands on its own.
          !(
            kinds === RARE &&
            taken.some((t) => Math.hypot(t.x - px, t.y - py) < 46)
          )
        );
      });
      if (!id) continue;
      if (kinds === RARE) rare += 1;
      put(id, px, py, size);
    }
  }
  return found.sort((a, b) => a.y - b.y);
}

/** Drawings of hills on the horizon, down to the sea at their end. */
function range(chart: Chart, high: number, shift: number): string {
  const noise = makeLayeredNoise(seedOf(`range ${shift}`), 4);
  const points: Point[] = [];
  for (let x = 0; x <= chart.shore + 60; x += 13) {
    const fall = 1 - smooth(chart.shore - 240, chart.shore + 40, x);
    const rise = 0.5 + 0.62 * noise(x / 165, shift, 0.5);
    points.push([x, chart.horizon - high * Math.max(0.04, rise) * fall]);
  }
  return `${pathOf(points, false)}V${chart.horizon + 2}H0Z`;
}

const coastAt = (chart: Chart, y: number): number => {
  const i = clamp(
    Math.round((y - chart.coast[0]![1]) / 9),
    0,
    chart.coast.length - 1,
  );
  return chart.coast[i]![0];
};

export function drawScenery(chart: Chart): Scenery {
  const next = scattered(`scenery ${chart.rivers.length}`);
  const { width, height, horizon } = chart;
  const spread = width - chart.shore;

  const waves: string[] = [];
  const swell: string[] = [];
  let gap = 6;
  for (let y = horizon + 9; y < height - 8; y += gap) {
    gap = Math.min(19, gap + 0.75);
    const size = 2 + gap * 0.34;
    let x = coastAt(chart, y) + 26 + next() * 40;
    while (x < width - size * 5) {
      const crests = 1 + Math.floor(next() * 3);
      (next() > 0.62 ? swell : waves).push(
        `M${n1(x)} ${n1(y)}${`q${n1(size)} ${n1(-size * 0.8)} ${n1(size * 2)} 0`.repeat(crests)}`,
      );
      x += crests * size * 2 + 14 + next() * (30 + gap * 3);
    }
  }

  const sides: [Glints, Glints] = [[], []];
  chart.rivers.forEach((river, k) => {
    const found = ["", ""];
    river.course.forEach(([x, y, half], i) => {
      // Between the marks, never on one: a quarter and three quarters of the way along a day.
      if (half < 6 || x > chart.shore || next() > 0.24) return;
      const near = Math.abs((((x - chart.left) / chart.day) % 1) - 0.5);
      if (near < 0.22) return;
      const py = y + (next() - 0.5) * half * 1.3;
      const r = 1.6 + next() * Math.min(4.4, half * 0.2);
      found[(i + k) % 2] +=
        `M${n1(x)} ${n1(py - r)}q${n1(r * 0.12)} ${n1(r * 0.88)} ${n1(r)} ${n1(r)}q${n1(-r * 0.88)} ${n1(r * 0.12)} ${n1(-r)} ${n1(r)}q${n1(-r * 0.12)} ${n1(-r * 0.88)} ${n1(-r)} ${n1(-r)}q${n1(r * 0.88)} ${n1(-r * 0.12)} ${n1(r)} ${n1(-r)}Z`;
    });
    found.forEach((d, side) => {
      if (d) sides[side]!.push({ river, d });
    });
  });

  return {
    ...contours(chart),
    placed: standing(chart),
    springs: chart.rivers
      .filter((river) => river.course.length > 0)
      .map((river, i) => ({
        id: MOUNTAINS[i % 4]!,
        x: river.from - 6,
        y: river.course[0]![1] + 7,
        scale: clamp(river.height / 62, 0.6, 0.92),
      })),
    ranges: [
      range(chart, horizon * 0.62, 1.7),
      range(chart, horizon * 0.4, 6.1),
    ],
    stars: Array.from({ length: Math.round(width / 11) }, () => ({
      x: next() * width,
      y: 3 + Math.pow(next(), 1.4) * (horizon - 8),
      r: 0.4 + Math.pow(next(), 4) * 1.5,
      faint: 0.3 + next() * 0.6,
    })),
    sea: `${flowing(chart.coast)}H${width}V${horizon}Z`,
    tides: [6, 13, 22, 33].map((far) =>
      flowing(
        chart.coast.map(([, y], i): Point => {
          // Each line smoother than the last, as an engraver draws them.
          const reach = Math.round(far / 6);
          const near = chart.coast.slice(Math.max(0, i - reach), i + reach + 1);
          return [
            near.reduce((sum, one) => sum + one[0], 0) / near.length + far,
            y,
          ];
        }),
      ),
    ),
    waves: waves.join(""),
    swell: swell.join(""),
    mouths: chart.rivers
      .filter((river) => river.fate === "sea" && river.course.length > 0)
      .map((river) => {
        const y = river.course[river.course.length - 1]![1];
        const x = coastAt(chart, y);
        const steady = scattered(`${river.lane.name} mouth`);
        const far = Math.min(spread * 0.42, 130);
        return {
          river,
          d: Array.from({ length: 11 }, (_, i) => {
            const share = i / 10;
            const long = (1 - share * 0.55) * (9 + steady() * 13);
            return `M${n1(x + 12 + share * far + steady() * 8)} ${n1(y + (steady() - 0.5) * (6 + share * 17))}h${n1(long)}`;
          }).join(""),
        };
      }),
    glints: sides,
    coast: flowing(chart.coast),
    sands: chart.rivers
      .filter((river) => river.fate === "sand" && river.course.length > 0)
      .map((river) => {
        const [x, y] = river.course[river.course.length - 1]!;
        const steady = scattered(`${river.lane.name} sand`);
        const high = Math.min(17, river.height * 0.36);
        return {
          x,
          y,
          dots: Array.from({ length: 90 }, () => {
            const turn = steady() * TAU;
            const out = Math.sqrt(steady());
            return `M${at([x - 6 + Math.cos(turn) * out * 46, y + Math.sin(turn) * out * high])}h0`;
          }).join(""),
        };
      }),
  };
}
