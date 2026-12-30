import { seeded } from "../atlas/noise";

/**
 * The small sums every drawn picture needs (0.239.0), once: numbers as an SVG path writes them, a smooth curve through points, and
 * numbers that look scattered yet are the same for the same words, so a picture never moves between two looks. No screen.
 */
export type Point = [number, number];

export const TAU = Math.PI * 2;

export const clamp = (value: number, least: number, most: number): number =>
  Math.min(most, Math.max(least, value));

export const mix = (from: number, to: number, share: number): number =>
  from + (to - from) * share;

/** From 0 at `from` to 1 at `to`, easing at both ends. */
export function smooth(from: number, to: number, value: number): number {
  const share = clamp((value - from) / (to - from), 0, 1);
  return share * share * (3 - 2 * share);
}

/** A number for a path or an attribute: one decimal is finer than any screen shows. */
export const n1 = (value: number): string =>
  String(Math.round(value * 10) / 10);

export const at = (point: readonly number[]): string =>
  `${n1(point[0]!)} ${n1(point[1]!)}`;

/** A path through points, straight from each to the next. */
export function pathOf(
  points: readonly (readonly number[])[],
  closed = true,
): string {
  return points.length === 0
    ? ""
    : `M${points.map(at).join("L")}${closed ? "Z" : ""}`;
}

/** A number that is always the same for the same words. */
export function seedOf(words: string): number {
  let hash = 2166136261;
  for (let i = 0; i < words.length; i++)
    hash = Math.imul(hash ^ words.charCodeAt(i), 16777619);
  return hash >>> 0;
}

/** Numbers from 0 to 1 that look scattered, and are the same every time for the same words. */
export const scattered = (words: string): (() => number) =>
  seeded(seedOf(words));

/** A smooth curve through points, `steps` to a stretch. A point may carry more numbers than two (a thickness): they run smoothly too. */
export function through<P extends readonly number[]>(
  points: readonly P[],
  steps = 16,
): P[] {
  const last = points.length - 1;
  if (last < 1) return [...points];
  const found: P[] = [];
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [
      points[Math.max(0, i - 1)]!,
      points[i]!,
      points[i + 1]!,
      points[Math.min(last, i + 2)]!,
    ];
    for (let step = 0; step < steps; step++) {
      const s = step / steps;
      found.push(
        b.map(
          (value, k) =>
            0.5 *
            (2 * value +
              (c[k]! - a[k]!) * s +
              (2 * a[k]! - 5 * value + 4 * c[k]! - d[k]!) * s * s +
              (3 * value - a[k]! - 3 * c[k]! + d[k]!) * s * s * s),
        ) as unknown as P,
      );
    }
  }
  found.push(points[last]!);
  return found;
}

/** The outline of something with a width along a line of points: `half` is half its width at each share of its length. */
export function limb(
  points: readonly Point[],
  half: (share: number) => number,
): Point[] {
  const last = points.length - 1;
  const one: Point[] = [];
  const other: Point[] = [];
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)]!;
    const [bx, by] = points[Math.min(last, i + 1)]!;
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const wide = half(last > 0 ? i / last : 0);
    const nx = ((by - ay) / long) * wide;
    const ny = (-(bx - ax) / long) * wide;
    one.push([x + nx, y + ny]);
    other.push([x - nx, y - ny]);
  });
  return [...one, ...other.reverse()];
}
