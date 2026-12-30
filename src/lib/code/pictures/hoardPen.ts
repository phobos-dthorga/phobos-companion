import type { Point } from "../../shell/drawing";

/**
 * The hoard's pen (0.239.0). The dragon has thousands of scales and every gem dozens of facets, so its paths are written as steps from
 * the last place, in tenths of a pixel: about half as long as `pathOf` writes them, and never adrift, since each step is worked out
 * from the rounded places. With it, the few sums on places that only the hoard needs.
 */
export const larger = ([x, y]: Point, times: number): Point => [
  x * times,
  y * times,
];

export const between = (from: Point, to: Point, share: number): Point => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
];

export const apart = (a: Point, b: Point): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The place after this one, going round a shape. */
export const nextOf = (points: readonly Point[], i: number): Point =>
  points[(i + 1) % points.length]!;

/** Twice the area of the triangle from 0 0 to two places: above 0 where the second is clockwise of the first, as a screen shows it. */
export const cross = (a: Point, b: Point): number => a[0] * b[1] - b[0] * a[1];

export const areaOf = (points: readonly Point[]): number =>
  Math.abs(
    points.reduce((sum, point, i) => sum + cross(point, nextOf(points, i)), 0),
  ) / 2;

/** The part of a convex shape where `far` is above 0; `far` must run evenly across it, as a distance from a line does. */
export function cutAlong(
  points: readonly Point[],
  far: (point: Point) => number,
): Point[] {
  const kept: Point[] = [];
  points.forEach((point, i) => {
    const next = nextOf(points, i);
    const [here, there] = [far(point), far(next)];
    if (here >= 0) kept.push(point);
    if (here * there < 0)
      kept.push(between(point, next, here / (here - there)));
  });
  return kept;
}

type Tenths = [x: number, y: number];

/** A place to the nearest `grain` tenths of a pixel. */
const tenths = (point: readonly number[], grain = 1): Tenths => [
  Math.round((point[0]! * 10) / grain) * grain,
  Math.round((point[1]! * 10) / grain) * grain,
];

/** A number of tenths as short as a path may write it: "12", "-3.4", ".5". */
function short(tenth: number): string {
  const size = Math.abs(tenth);
  const rest = size % 10;
  const ones = (size - rest) / 10;
  return `${tenth < 0 ? "-" : ""}${ones || rest === 0 ? ones : ""}${rest ? `.${rest}` : ""}`;
}

/** Numbers side by side, a space only where the next has no sign of its own to part it from the last. */
const joined = (numbers: readonly number[]): string =>
  numbers.reduce((text, tenth, i) => {
    const next = short(tenth);
    return text + (i > 0 && !next.startsWith("-") ? " " : "") + next;
  }, "");

/** A path through points, straight from each to the next. */
export function traced(points: readonly Point[], closed = true): string {
  if (points.length === 0) return "";
  let last = tenths(points[0]!);
  const steps = points.slice(1).flatMap((point) => {
    const here = tenths(point);
    const step = [here[0] - last[0], here[1] - last[1]];
    last = here;
    return step;
  });
  const start = `M${joined(tenths(points[0]!))}`;
  return `${start}${steps.length > 0 ? `l${joined(steps)}` : ""}${closed ? "z" : ""}`;
}

/** One stretch of a curved path: the place that draws it aside, then where it ends. */
export type Bend = readonly [aside: Point, end: Point];

/** A path of curves, each from where the last one ended. A coarser `grain` is shorter still: 5 is half a pixel. */
export function curved(
  start: Point,
  bends: readonly Bend[],
  closed = true,
  grain = 1,
): string {
  const first = tenths(start, grain);
  let last = first;
  const steps = bends.flatMap(([aside, end]) => {
    const [bend, here] = [tenths(aside, grain), tenths(end, grain)];
    const step = [
      bend[0] - last[0],
      bend[1] - last[1],
      here[0] - last[0],
      here[1] - last[1],
    ];
    last = here;
    return step;
  });
  return `M${joined(first)}q${joined(steps)}${closed ? "z" : ""}`;
}

/** A curve from one place to another, bowed to its side by this share of its length. */
export function bowed(from: Point, to: Point, bow: number): Bend {
  const middle = between(from, to, 0.5);
  return [
    [middle[0] + (to[1] - from[1]) * bow, middle[1] - (to[0] - from[0]) * bow],
    to,
  ];
}

/** The curves of a bow through several places, one after another. */
export const bowedThrough = (
  start: Point,
  ends: readonly (readonly [end: Point, bow: number])[],
): Bend[] =>
  ends.map(([end, bow], i) =>
    bowed(i === 0 ? start : ends[i - 1]![0], end, bow),
  );
