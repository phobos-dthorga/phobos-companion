import {
  at,
  clamp,
  limb,
  mix,
  pathOf,
  smooth,
  through,
  type Point,
} from "../../shell/drawing";
import type { LaidOut, Membrane } from "./wingMembrane";
import {
  add,
  between,
  claw,
  far,
  left,
  runningTotals,
  shares,
  swell,
  toward,
  unit,
  wayAt,
  type Claw,
} from "./wingShapes";

/**
 * The dragon the open wing belongs to (0.239.0): its arm from the flank round the elbow to the wrist, with its scales, and the flank
 * itself, running out of the picture on the left. Decoration: nothing here is a file.
 */

export type Arm = {
  shape: string;
  shine: string;
  shade: string;
  /** The shadow it throws on the flank. */
  shadow: string;
  scales: string;
  /** The skin before the elbow, drawn tight between the upper arm and the forearm. */
  web: string;
  /** The hide between the arm and the first strip, where no file is, and the folds in it. */
  hide: string;
  folds: string;
  /** The hide the fingers grow out of, before the glass begins. */
  palm: string;
  thumb: Claw;
  /** Where it comes out of the flank, and where the flank begins under it. */
  root: Point;
  armpit: Point;
};

export type Flank = {
  shape: string;
  /** Its edge toward the wing, where the glass lights it. */
  edge: string;
  points: Point[];
  /** The crest along its back, the furthest plate first. */
  crest: { d: string; ray: string }[];
  /** How large its scales are: a tile of the pattern they are drawn with. */
  scale: number;
};

/** A row of scales is this share of a scale's size below the one before. */
const ROW = 0.95;

/** One scale: a shallow cup between two points, hanging back along the limb. */
const cup = (from: Point, to: Point, back: Point): string =>
  `M${at(from)}Q${at(add(from, back))} ${at(add(between(from, to, 0.5), back))}Q${at(add(to, back))} ${at(to)}`;

export function armOf(skin: Membrane, laid: LaidOut): Arm {
  const { scale: k, wrist, shoulder, elbow } = skin.frame;
  const points = through<Point>(
    [
      add(shoulder, [-62 * k, 46 * k]),
      shoulder,
      between(add(shoulder, [14 * k, -20 * k]), elbow, 0.52),
      elbow,
      between(elbow, add(wrist, [-14 * k, 10 * k]), 0.5),
      wrist,
    ],
    16,
  );
  const last = points.length - 1;
  /** Thick at the shoulder, thin before the elbow, and swelling again with the forearm's muscle. */
  const half = (share: number) =>
    k *
    (mix(
      mix(62, 20, smooth(0.05, 0.5, share)),
      14.5,
      smooth(0.62, 0.93, share),
    ) +
      6 * swell(share, 0.6, 0.045) +
      7 * swell(share, 0.76, 0.085));
  /** A point of the arm: along it, and across it from its outer edge (1) to its inner one (-1). */
  const place = (along: number, across: number): Point => {
    const step = clamp(along, 0, 1) * last;
    const i = Math.min(last - 1, Math.floor(step));
    const way = between(wayAt(points, i), wayAt(points, i + 1), step - i);
    return add(
      between(points[i]!, points[i + 1]!, step - i),
      left(unit(way)),
      half(along) * across,
    );
  };
  const stripe = (from: number, to: number, one: number, other: number) =>
    pathOf([
      ...shares(24).map((share) => place(mix(from, to, share), one)),
      ...shares(24).map((share) => place(mix(to, from, share), other)),
    ]);

  const forward = wayAt(points, last);
  const wide = half(1);
  const rounded = shares(10)
    .slice(1, -1)
    .map((share) => {
      const side = add(wrist, left(forward), Math.cos(share * Math.PI) * wide);
      return add(side, forward, Math.sin(share * Math.PI) * wide * 1.15);
    });
  const sides = limb(points, half);

  const inner = (u: number) => skin.point(0, u);
  const [upper, fore] = [place(0.36, 0.7), place(0.86, 0.6)];
  return {
    shape: pathOf([
      ...sides.slice(0, points.length),
      ...rounded,
      ...sides.slice(points.length),
    ]),
    shine: stripe(0.26, 0.97, 0.72, 0.3),
    shade: stripe(0.2, 0.98, -0.35, -1),
    shadow: stripe(0.06, 0.5, -0.5, -1.55),
    scales: armScales(points, half, place) + wristScales(wrist, forward, wide),
    web: `M${at(upper)}Q${at(add(between(upper, fore, 0.5), [-k, 26 * k]))} ${at(fore)}L${at(place(0.7, -0.2))}L${at(place(0.56, 0))}Z`,
    hide: pathOf([
      ...shares(20).map(inner),
      ...shares(20).map((share) => place(mix(0.2, 1, share), -0.2)),
    ]),
    folds: [0.5, 0.62, 0.75]
      .map((share, i) => {
        const from = place(0.62 - 0.1 * i, -0.8);
        const to = inner(share + 0.12);
        const middle = add(between(from, to, 0.5), [7 * k, -5 * k]);
        return `M${at(from)}Q${at(middle)} ${at(to)}`;
      })
      .join(""),
    palm: pathOf([
      wrist,
      ...shares(40).map((s) => {
        const line = skin.line(s);
        return skin.point(s, laid.begins(line) * 1.12, line);
      }),
    ]),
    thumb: claw(
      add(wrist, [4 * k, -2 * k]),
      unit([0.2, -1]),
      Math.min(62 * k, wrist[1] - (skin.frame.top > 40 ? 44 : 10)),
      11 * k,
      0.44,
    ),
    root: add(shoulder, [-34 * k, 24 * k]),
    armpit: place(0.37, -0.5),
  };
}

/** Rows of scales along the arm, smaller toward the wrist. */
function armScales(
  points: readonly Point[],
  half: (share: number) => number,
  place: (along: number, across: number) => Point,
): string {
  const last = points.length - 1;
  const long = runningTotals(last, (i) => far(points[i]!, points[i - 1]!)).at(
    -1,
  )!;
  const thick = half(1) / 14.5;
  let drawn = "";
  for (let along = 0.04, row = 0; along < 1.005; row++) {
    const wide = half(along) * 2;
    const count = Math.max(2, Math.round(wide / (9.5 * thick)));
    const size = wide / count;
    const back = toward(place(along, 0), place(along - 0.02, 0));
    for (let i = row % 2 ? -0.5 : 0; i < count; i++) {
      const [from, to] = [1 - (2 * i) / count, 1 - (2 * (i + 1)) / count];
      if (from > 1 || to < -1) continue;
      drawn += cup(place(along, from * 0.96), place(along, to * 0.96), [
        back[0] * size * ROW,
        back[1] * size * ROW,
      ]);
    }
    along += (size * 0.6) / long;
  }
  return drawn;
}

/** And two rows on over the wrist itself, to the root of its claw. */
function wristScales(wrist: Point, forward: Point, wide: number): string {
  const size = (wide * 2) / 3;
  const across = left(forward);
  const back: Point = [-forward[0] * size * ROW, -forward[1] * size * ROW];
  return [
    { count: 3, on: 0.1 },
    { count: 2, on: 0.62 },
  ]
    .flatMap(({ count, on }) =>
      Array.from({ length: count }, (_, i) => {
        const middle = add(
          add(wrist, forward, wide * on),
          across,
          (i - (count - 1) / 2) * size,
        );
        return cup(
          add(middle, across, size / 2),
          add(middle, across, -size / 2),
          back,
        );
      }),
    )
    .join("");
}

export function flankOf(skin: Membrane, armpit: Point): Flank {
  const { scale: k, shoulder, hip, height } = skin.frame;
  const [x, y] = shoulder;
  const back = through<Point>(
    [
      [-40 * k, y - 40 * k],
      [x * 0.3, y - 52 * k],
      [x * 0.8, y - 54 * k],
      [x + 34 * k, y - 44 * k],
      [x + 74 * k, y - 44 * k],
    ],
    14,
  );
  const points = through<Point>(
    [
      armpit,
      between(armpit, add(hip, [15 * k, -3 * k]), 0.55),
      add(hip, [12 * k, 10 * k]),
      [hip[0] * 0.86, hip[1] + (height - hip[1]) * 0.55],
      [hip[0] * 0.62, height + 24 * k],
    ],
    12,
  );
  return {
    points,
    shape: pathOf([...back, ...points, [-40 * k, height + 24 * k]]),
    edge: pathOf(points, false),
    crest: crestOf(back, x, k),
    scale: 17 * k,
  };
}

/** The plates of the crest, larger the further back they stand. */
function crestOf(back: readonly Point[], x: number, k: number): Flank["crest"] {
  const heightAt = (across: number) => {
    const i = clamp(
      back.findIndex((point) => point[0] >= across),
      1,
      back.length - 1,
    );
    const [one, other] = [back[i - 1]!, back[i]!];
    const share = (across - one[0]) / (other[0] - one[0] || 1);
    return between(one, other, clamp(share, 0, 1))[1];
  };
  const plates: Flank["crest"] = [];
  let right = x + 22 * k;
  for (let i = 0; right > -26 * k && i < 9; i++) {
    const tall = (13 + 7.5 * i) * k;
    const wide = 17 * k * (1 + 0.16 * i);
    const one: Point = [right - wide, heightAt(right - wide) + 7 * k];
    const other: Point = [right, heightAt(right) + 7 * k];
    const tip: Point = [right - wide * 1.22, one[1] - tall];
    const rayTo = between(tip, [right - wide, one[1] - tall * 0.8], 0.35);
    plates.unshift({
      d: `M${at(one)}Q${at([one[0] + wide * 0.12, one[1] - tall * 0.5])} ${at(tip)}Q${at([other[0] - wide * 0.1, other[1] - tall * 0.72])} ${at(other)}Z`,
      ray: `M${at(between(one, other, 0.5))}Q${at([right - wide * 0.55, one[1] - tall * 0.5])} ${at(rayTo)}`,
    });
    right -= wide * 0.86;
  }
  return plates;
}
