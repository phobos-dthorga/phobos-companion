import { clamp, TAU, type Point } from "../../shell/drawing";
import type { FileKind } from "../types";
import { areaOf, between, cross, larger, nextOf } from "./hoardPen";

/**
 * The four cuts of stone in the hoard (0.239.0), one for each kind of file: code is cut as an emerald, data square, words round, and
 * anything else is struck as a coin. All have the same area for the same size, about 0 0, so no kind looks larger than it is.
 */
export type Facet = {
  /** The crown slopes outward; the deep is what the table lets you see of the stone's far side. */
  part: "crown" | "deep";
  /** Its place in the row it belongs to: neighbours are bright and dark by turns. */
  step: number;
  points: Point[];
};

export type Cut = {
  /** The outline, clockwise from the top. */
  edge: Point[];
  /** The flat face the stone is seen through. */
  table: Point[];
  facets: Facet[];
};

const MIDDLE: Point = [0, 0];

const ring = (count: number, far: number, turn = 0): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = turn - Math.PI / 2 + (TAU * i) / count;
    return [Math.cos(angle) * far, Math.sin(angle) * far];
  });

/** An outline with its four corners cut off. */
const cornered = (wide: number, high: number, corner: number): Point[] => [
  [-wide + corner, -high],
  [wide - corner, -high],
  [wide, -high + corner],
  [wide, high - corner],
  [wide - corner, high],
  [-wide + corner, high],
  [-wide, high - corner],
  [-wide, -high + corner],
];

/** The band between an outline at one size and at a smaller one, a facet to each side. */
function* terrace(outline: readonly Point[], outer: number, inner: number) {
  for (const [i, from] of outline.entries()) {
    const to = nextOf(outline, i);
    yield {
      side: i,
      points: [
        larger(from, outer),
        larger(to, outer),
        larger(to, inner),
        larger(from, inner),
      ],
    };
  }
}

/** Code: long steps down to the table, and the far side's steps showing one inside the other through it, down to the keel. */
function emerald(fine: boolean): Cut {
  const edge = cornered(0.76, 1, 0.27);
  const tableAt = 0.56;
  const steps = fine ? [1, 0.9, 0.79, 0.68, tableAt] : [1, 0.86, 0.71, tableAt];
  const depths = fine ? [1, 0.8, 0.6, 0.42] : [1, 0.6];
  const facets: Facet[] = [];
  for (let step = 0; step < steps.length - 1; step++)
    for (const { points } of terrace(edge, steps[step]!, steps[step + 1]!))
      facets.push({ part: "crown", step, points });
  const table = edge.map((point) => larger(point, tableAt));
  for (let depth = 0; depth < depths.length - 1; depth++)
    for (const { side, points } of terrace(
      table,
      depths[depth]!,
      depths[depth + 1]!,
    ))
      facets.push({ part: "deep", step: side + depth, points });
  const deepest = table.map((point) => larger(point, depths.at(-1)!));
  const keelBy = (point: Point): Point => [0, point[1] < 0 ? -0.2 : 0.2];
  deepest.forEach((from, side) => {
    const to = nextOf(deepest, side);
    const [near, far] = [keelBy(from), keelBy(to)];
    facets.push({
      part: "deep",
      step: side + 1,
      points: near[1] === far[1] ? [from, to, near] : [from, to, far, near],
    });
  });
  return { edge, table, facets };
}

/** The deep of one side of a square cut: blades to the middle; a large one's are broken where a second row of cuts crosses them. */
function squareDeep(from: Point, to: Point, fine: boolean): Facet[] {
  if (!fine) {
    const middle = between(from, to, 0.5);
    const ends = [
      from,
      between(from, middle, 0.45),
      middle,
      between(middle, to, 0.55),
      to,
    ];
    return ends.slice(1).map((end, step) => ({
      part: "deep",
      step,
      points: [ends[step]!, end, MIDDLE],
    }));
  }
  const blades = 6;
  const ends = Array.from({ length: blades + 1 }, (_, i) =>
    between(from, to, i / blades),
  );
  const broken = ends.map((end, i) => larger(end, i % 2 ? 0.62 : 0.4));
  return Array.from({ length: blades }, (_, step): Facet[] => [
    {
      part: "deep",
      step,
      points: [ends[step]!, ends[step + 1]!, broken[step + 1]!, broken[step]!],
    },
    {
      part: "deep",
      step: step + 1,
      points: [broken[step]!, broken[step + 1]!, MIDDLE],
    },
  ]).flat();
}

/** Data: four sides, each a pair of long facets, a star facet and the blades beneath. */
function square(fine: boolean): Cut {
  const edge = cornered(1, 1, 0.1);
  const tableAt = 0.54;
  const corners: Point[] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const table = corners.map((corner) => larger(corner, tableAt));
  const facets = corners.flatMap((corner, side): Facet[] => {
    const middle = between(corner, nextOf(corners, side), 0.5);
    const inner = larger(middle, 0.78);
    const [from, to] = [table[side]!, nextOf(table, side)];
    const [start, end] = [edge[side * 2]!, edge[side * 2 + 1]!];
    return [
      { part: "crown", step: 0, points: [start, middle, inner, from] },
      { part: "crown", step: 1, points: [middle, end, to, inner] },
      { part: "crown", step: 2, points: [from, inner, to] },
      {
        part: "crown",
        step: 1,
        points: [end, edge[(side * 2 + 2) % edge.length]!, to],
      },
      ...squareDeep(from, to, fine),
    ];
  });
  return { edge, table, facets };
}

/** Words: a round brilliant, its table an eight-pointed star. */
function round(): Cut {
  const sides = 8;
  const edge = ring(sides * 2, 1);
  const table = ring(sides, 0.55);
  const kites = ring(sides, 0.76, Math.PI / sides);
  const star = ring(sides, 0.27, Math.PI / sides);
  const facets = table.flatMap((from, side): Facet[] => {
    const to = nextOf(table, side);
    const before = (side + sides - 1) % sides;
    const kite = kites[side]!;
    const [start, middle] = [edge[side * 2]!, edge[side * 2 + 1]!];
    const end = edge[(side * 2 + 2) % edge.length]!;
    return [
      { part: "crown", step: 2, points: [from, kite, to] },
      { part: "crown", step: 0, points: [from, kites[before]!, start, kite] },
      { part: "crown", step: 1, points: [kite, start, middle] },
      { part: "crown", step: 3, points: [kite, middle, end] },
      { part: "deep", step: side, points: [from, to, star[side]!] },
      {
        part: "deep",
        step: side + 3,
        points: [from, star[side]!, MIDDLE, star[before]!],
      },
    ];
  });
  return { edge, table, facets };
}

/** Anything else: a coin, milled round its edge. */
function coin(): Cut {
  const edge = ring(24, 1);
  const milled = 0.82;
  const table = ring(24, 0.62);
  const facets = [...terrace(edge, 1, milled)].flatMap(
    ({ side, points }): Facet[] => {
      const [from, to] = [table[side]!, nextOf(table, side)];
      return [
        { part: "crown", step: side, points },
        { part: "crown", step: 2, points: [points[3]!, points[2]!, to, from] },
        { part: "deep", step: 0, points: [from, to, MIDDLE] },
      ];
    },
  );
  return { edge, table, facets };
}

/** A cut made as large as a circle of size 1, near enough: each has the same area. */
function evened(cut: Cut): Cut {
  const size = Math.sqrt((Math.PI * 0.94) / areaOf(cut.edge));
  const up = (points: Point[]) => points.map((point) => larger(point, size));
  return {
    edge: up(cut.edge),
    table: up(cut.table),
    facets: cut.facets.map((facet) => ({ ...facet, points: up(facet.points) })),
  };
}

const CUTS: Record<FileKind, Cut> = {
  code: evened(emerald(false)),
  data: evened(square(false)),
  words: evened(round()),
  other: evened(coin()),
};

/** The same outlines with more facets, for a stone large enough to show them. */
const FINE: Record<FileKind, Cut> = {
  ...CUTS,
  code: evened(emerald(true)),
  data: evened(square(true)),
};
export const FINE_FROM = 36;

export const cutFor = (kind: FileKind, size: number): Cut =>
  (size >= FINE_FROM ? FINE : CUTS)[kind];

/** The place on a cut's edge that this share of its AREA lies before, going round from the top: so a share of lines is a true share. */
export function onEdge(edge: readonly Point[], share: number): Point {
  const slices = edge.map((point, i) =>
    Math.abs(cross(point, nextOf(edge, i))),
  );
  let left = clamp(share, 0, 1) * slices.reduce((sum, slice) => sum + slice, 0);
  for (const [i, slice] of slices.entries()) {
    if (left <= slice || i === slices.length - 1)
      return between(edge[i]!, nextOf(edge, i), clamp(left / slice, 0, 1));
    left -= slice;
  }
  return edge[0]!;
}
