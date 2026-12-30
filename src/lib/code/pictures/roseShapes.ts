import { at, clamp, n1, TAU, type Point } from "../../shell/drawing";

/** The sums only the rose window needs (0.239.0): places by angle and distance, and areas. No screen. */

export const sumOf = <T>(list: readonly T[], of: (one: T) => number): number =>
  list.reduce((total, one) => total + of(one), 0);

export const apart = (a: Point, b: Point): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Places round a centre, by angle (0 to the right, growing clockwise) and distance. */
export type Round = (angle: number, distance: number) => Point;

export const round =
  ([x, y]: Point): Round =>
  (angle, distance) => [
    x + Math.cos(angle) * distance,
    y + Math.sin(angle) * distance,
  ];

/** An angle moved by whole turns to lie from 0 up to one turn. */
export const oneTurn = (angle: number): number => ((angle % TAU) + TAU) % TAU;

/** A line along a circle, from one angle clockwise to another. */
export function arc(
  place: Round,
  from: number,
  to: number,
  distance: number,
): string {
  const long = to - from > Math.PI ? 1 : 0;
  const wide = n1(distance);
  return `M${at(place(from, distance))}A${wide} ${wide} 0 ${long} 1 ${at(place(to, distance))}`;
}

/** The part of a ring between two angles and two distances. */
export function ringPart(
  place: Round,
  from: number,
  to: number,
  inner: number,
  outer: number,
): string {
  return `${arc(place, from, to, outer)}L${at(place(to, inner))}L${at(place(from, inner))}Z`;
}

export function areaOf(points: readonly Point[]): number {
  let twice = 0;
  points.forEach(([x, y], i) => {
    const [px, py] = points.at(i - 1)!;
    twice += px * y - x * py;
  });
  return Math.abs(twice) / 2;
}

/** How far a line may stray when points are left out of it: less than any screen shows. */
const STRAY = 0.12;

/** A line with the points left out that lie on it anyway: the picture is a quarter lighter for it, and looks the same. */
export function thinned(points: readonly Point[]): Point[] {
  if (points.length < 3) return [...points];
  const kept: Point[] = [points[0]!];
  let last = 0;
  const strays = (end: number) => {
    const [ax, ay] = points[last]!;
    const [bx, by] = points[end]!;
    const long = Math.hypot(bx - ax, by - ay) || 1;
    for (let i = last + 1; i < end; i++) {
      const [x, y] = points[i]!;
      const off = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
      if (Math.abs(off) / long > STRAY) return true;
    }
    return false;
  };
  for (let end = 2; end < points.length; end++)
    if (strays(end)) {
      last = end - 1;
      kept.push(points[last]!);
    }
  kept.push(points.at(-1)!);
  return kept;
}

/** The largest in the middle, the rest falling away to each side. */
export function centred<T>(list: readonly T[], size: (one: T) => number): T[] {
  const row: T[] = [];
  [...list]
    .sort((a, b) => size(b) - size(a))
    .forEach((one, i) => (i % 2 === 1 ? row.push(one) : row.unshift(one)));
  return row;
}

/** Both ways out from a middle: a gothic point and a dragon's round scale, each with its mean taken off so a pane keeps its area. */
const point = (out: number) => (1 - Math.abs(out)) ** 0.62 - 0.617;
export const scale = (out: number): number =>
  (1 - Math.abs(out) ** 2.3) ** (1 / 2.1) - 0.83;

/** The tip of a pane by how wide it is for its height: a gothic point where it is slender, a round scale where it is broad. */
export function tipOf(widthToHeight: number): (out: number) => number {
  const broad = clamp((widthToHeight - 0.7) / 0.65, 0, 1);
  return (out) =>
    (point(out) - 0.383) * (1 - broad) + (scale(out) - 0.17) * broad;
}
