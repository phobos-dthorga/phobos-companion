import { at, clamp, mix, pathOf, type Point } from "../../shell/drawing";

/**
 * The sums the wing's own shapes need (0.239.0), beyond those every picture shares: steps along a line and across it, a claw, and
 * running totals, which turn "a hundredth of the glass" into a place along the wing's edge.
 */

export const add = (point: Point, by: Point, times = 1): Point => [
  point[0] + by[0] * times,
  point[1] + by[1] * times,
];
export const less = (point: Point, by: Point): Point => [
  point[0] - by[0],
  point[1] - by[1],
];
export const far = (one: Point, other: Point): number =>
  Math.hypot(one[0] - other[0], one[1] - other[1]);
export const between = (one: Point, other: Point, share: number): Point => [
  mix(one[0], other[0], share),
  mix(one[1], other[1], share),
];

/** The same direction, one pixel long. */
export function unit([x, y]: Point): Point {
  const long = Math.hypot(x, y) || 1;
  return [x / long, y / long];
}

/** A quarter turn from a direction, to the side that is up when it points right. */
export const left = ([x, y]: Point): Point => [y, -x];

/** The way from one point to another, one pixel long. */
export const toward = (from: Point, to: Point): Point => unit(less(to, from));

/** Shares from 0 to 1 in even steps, both ends among them. */
export const shares = (steps: number): number[] =>
  Array.from({ length: steps + 1 }, (_, i) => i / steps);

/** Which way a line of points runs at one of them. */
export const wayAt = (points: readonly Point[], i: number): Point =>
  toward(
    points[Math.max(0, i - 1)]!,
    points[Math.min(points.length - 1, i + 1)]!,
  );

/** How thick something is along its length: half its width at a share of it. */
export type Half = (share: number) => number;

/** A knuckle or a muscle: 1 where it is thickest, falling to nothing about twice `wide` away. */
export const swell = (share: number, middle: number, wide: number): number =>
  Math.exp(-Math.pow((share - middle) / wide, 2));

/** A band along a limb, between two shares of its half-width: 1 is its left edge and -1 its right. */
export function band(
  points: readonly Point[],
  half: Half,
  from: number,
  to: number,
): string {
  const last = points.length - 1;
  const edge = (side: number) =>
    points.map((point, i) =>
      add(point, left(wayAt(points, i)), half(i / last) * side),
    );
  return pathOf([...edge(from), ...edge(to).reverse()]);
}

/** Folds in the hide across a limb, one at each of these shares of its length. */
export function creases(
  points: readonly Point[],
  half: Half,
  where: readonly number[],
): string {
  const last = points.length - 1;
  return where
    .map((share) => {
      const i = clamp(Math.round(share * last), 1, last - 1);
      const along = wayAt(points, i);
      const wide = half(i / last) * 0.92;
      const one = add(points[i]!, left(along), wide);
      const other = add(points[i]!, left(along), -wide);
      return `M${at(one)}Q${at(add(points[i]!, along, wide))} ${at(other)}`;
    })
    .join("");
}

export type Claw = { d: string; shaded: string };

/** A claw from its root along a direction, curling to one side (`curl`, a share of its length); and the half of it in shade. */
export function claw(
  root: Point,
  along: Point,
  long: number,
  wide: number,
  curl: number,
): Claw {
  const across = left(along);
  const place = (forward: number, side: number) =>
    add(add(root, along, forward), across, side);
  const one = place(0, wide);
  const other = place(0, -wide);
  const tip = place(long, curl * long);
  const outer = place(long * 0.55, wide * 1.15 + curl * long * 0.1);
  const inner = place(long * 0.6, -wide * 0.55 + curl * long * 0.22);
  const back = `${at(tip)}Q${at(inner)} ${at(other)}Z`;
  return {
    d: `M${at(one)}Q${at(outer)} ${back}`,
    shaded: `M${at(between(one, other, 0.52))}Q${at(between(outer, inner, 0.62))} ${back}`,
  };
}

/** Running totals of `sizeOf(1)` to `sizeOf(count)`, from 0. */
export function runningTotals(
  count: number,
  sizeOf: (step: number) => number,
): number[] {
  const totals = [0];
  for (let step = 1; step <= count; step++)
    totals.push(totals[step - 1]! + sizeOf(step));
  return totals;
}

/** What running totals come to at a step, or part of the way from one step to the next. */
export function totalAt(totals: readonly number[], step: number): number {
  const last = totals.length - 1;
  const i = Math.min(last - 1, Math.floor(clamp(step, 0, last)));
  return mix(totals[i]!, totals[i + 1]!, clamp(step, 0, last) - i);
}

/** The step, with its part, at which running totals reach an amount. */
export function stepAt(totals: readonly number[], amount: number): number {
  let low = 1;
  let high = totals.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (totals[middle]! < amount) low = middle + 1;
    else high = middle;
  }
  const before = totals[low - 1]!;
  return (
    low - 1 + clamp((amount - before) / (totals[low]! - before || 1), 0, 1)
  );
}
