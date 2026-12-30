import {
  clamp,
  mix,
  scattered,
  through,
  type Point,
} from "../../shell/drawing";
import { apart, between, curved, traced, type Bend } from "./hoardPen";

/**
 * A dragon's body as the hoard draws it (0.239.0), and its legs, which are bodies too: a line of places with a thickness, and on it
 * scales, plates, and a mane down its back. Its back is side -1 and its belly side 1. Geometry only.
 */
export type Stop = readonly [x: number, y: number, half: number];

export type Body = {
  /** A place on it: `along` from its tail (0) to its head (1), `side` from its back (-1) to its belly (1), or past either. */
  at: (along: number, side: number) => Point;
  /** Half its width there. */
  thick: (along: number) => number;
  long: number;
};

export function bodyOf(stops: readonly Stop[]): Body {
  const line = through(stops, 14);
  const last = line.length - 1;
  const find = (along: number) => {
    const place = clamp(along, 0, 1) * last;
    const i = Math.min(last - 1, Math.floor(place));
    return { i, part: place - i, from: line[i]!, to: line[i + 1]! };
  };
  return {
    at(along, side) {
      const { i, part, from, to } = find(along);
      const before = line[Math.max(0, i - 1)]!;
      const after = line[Math.min(last, i + 2)]!;
      const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
      const out =
        (mix(from[2], to[2], part) * side) / (Math.hypot(dx, dy) || 1);
      return [
        mix(from[0], to[0], part) - dy * out,
        mix(from[1], to[1], part) + dx * out,
      ];
    },
    thick(along) {
      const { part, from, to } = find(along);
      return mix(from[2], to[2], part);
    },
    long: line.reduce(
      (sum, [x, y], i) =>
        i > 0 ? sum + apart([x, y], [line[i - 1]![0], line[i - 1]![1]]) : 0,
      0,
    ),
  };
}

const steps = (from: number, to: number, close: number): number[] => {
  const count = Math.max(3, Math.ceil((to - from) * close));
  return Array.from({ length: count + 1 }, (_, i) => mix(from, to, i / count));
};

/** The part of a body between two places along it, from one side to another. */
export const stripOf = (
  body: Body,
  from: number,
  to: number,
  upper = -1,
  lower = 1,
): string => {
  const places = steps(from, to, 120);
  return traced([
    ...places.map((along) => body.at(along, upper)),
    ...places.reverse().map((along) => body.at(along, lower)),
  ]);
};

/** A line along a body on one side of it. */
export const edgeOf = (
  body: Body,
  from: number,
  to: number,
  side: number,
): string =>
  traced(
    steps(from, to, 90).map((along) => body.at(along, side)),
    false,
  );

/** Scales gathered by how the light falls on them: `tone` 0 is the darkest of these many. */
export type Scales = { tone: number; d: string }[];
const TONES = 7;

type ScaleLook = {
  /** How many lie side by side across it. */
  rows: number;
  /** The side they begin and end at. */
  sides: readonly [number, number];
  /** Whether something in front hides a place: a scale nobody can see is not drawn. */
  hidden: (place: Point) => boolean;
};

/** Too small for its rounding to show: such a scale is drawn with straight edges. */
const STRAIGHT_UNDER = 8;

/**
 * A body's scales: brightest a little above its middle, dark where it turns away. Each is a lozenge whose round end laps over the hollow
 * shoulders of the next two, so they meet with no gap and no overlap.
 */
export function scalesOf(body: Body, look: ScaleLook, name: string): Scales {
  const random = scattered(name);
  const [first, last] = look.sides;
  const wide = (last - first) / look.rows;
  const tones = Array.from({ length: TONES }, () => "");
  let along = 0.012;
  for (let ring = 0; along < 0.99; ring++) {
    const step = Math.max(
      0.0035,
      (body.thick(along) * wide * 0.66) / body.long,
    );
    for (let row = 0; row < look.rows; row++) {
      const side = first + (row + 0.5 + (ring % 2) * 0.5) * wide;
      if (side > last) continue;
      const light =
        Math.cos((side + 0.3) * 1.75) * 0.43 + 0.5 + (random() - 0.5) * 0.12;
      const [front, back, upper, lower] = [
        body.at(along + step, side),
        body.at(along - step, side),
        body.at(along, side - wide / 2),
        body.at(along, side + wide / 2),
      ];
      if ([front, back, upper, lower].every(look.hidden)) continue;
      const small =
        Math.max(apart(front, back), apart(upper, lower)) < STRAIGHT_UNDER;
      const middle = between(upper, lower, 0.5);
      const bend = (from: Point, to: Point, inward: number): Bend => [
        between(between(from, to, 0.5), middle, inward),
        to,
      ];
      const tone = clamp(Math.floor(light * TONES), 0, TONES - 1);
      tones[tone] += small
        ? traced([front, upper, back, lower])
        : curved(
            front,
            [
              bend(front, upper, 0.34),
              bend(upper, back, -0.34),
              bend(back, lower, -0.34),
              bend(lower, front, 0.34),
            ],
            true,
            10,
          );
    }
    along += step;
  }
  return tones.map((d, tone) => ({ tone, d })).filter(({ d }) => d !== "");
}

/** One tuft of the mane, or several of one colour side by side. */
export type Tuft = { colour: "far" | "near" | "gold" | "leaf"; d: string };

/** The mane: two rows of tufts down the back, longest at the neck, with streaks of gold and green among them. */
function maneOf(body: Body, unit: number): Tuft[] {
  const random = scattered("mane");
  const rows = [
    { colour: "far", count: 88, tall: 1 },
    { colour: "near", count: 104, tall: 0.6 },
  ] as const;
  const tufts = rows.flatMap(({ colour, count, tall }) =>
    Array.from({ length: count }, (_, i): Tuft => {
      const along = 0.13 + ((i + random() * 0.5) / count) * 0.865;
      const long =
        (9 + 30 * Math.pow(along, 1.5)) * unit * tall * (0.7 + random() * 0.6);
      const half = 0.0085 + random() * 0.004;
      const back = 0.011 + random() * 0.012;
      const out = long / body.thick(along);
      const [root, rootEnd] = [
        body.at(along - half, -0.94),
        body.at(along + half, -0.94),
      ];
      const tip = body.at(Math.max(0, along - back), -1 - out);
      const skin = body.at(along, -1);
      const above = body.at(along, -1 - out * 0.35);
      const lean: Point = [above[0] - skin[0], above[1] - skin[1]];
      const bend = (
        from: Point,
        to: Point,
        share: number,
        by: number,
      ): Point => {
        const [x, y] = between(from, to, share);
        return [x + lean[0] * by, y + lean[1] * by];
      };
      const luck = random();
      return {
        colour: luck < 0.1 ? "gold" : luck < 0.19 ? "leaf" : colour,
        d: curved(root, [
          [bend(root, tip, 0.55, 0.5), tip],
          [bend(rootEnd, tip, 0.5, 1), rootEnd],
        ]),
      };
    }),
  );
  const joined: Tuft[] = [];
  for (const tuft of tufts) {
    const last = joined.at(-1);
    if (last?.colour === tuft.colour) last.d += tuft.d;
    else joined.push(tuft);
  }
  return joined;
}

/** Where the tail's bands of colour end and the hide begins. */
const TAIL_TO = 0.42;

export type Creature = {
  mane: Tuft[];
  hide: string;
  /** The tail in short pieces, each a little further from the colour of its fin; `along` says how far. */
  tail: { along: number; d: string }[];
  /** Its paler underside: the tail's, then the rest. */
  belly: string;
  plates: string;
  scales: Scales;
  /** The scales the hoard shines on from below, and the lit line of its belly. */
  warm: string;
  under: string;
};

export function creatureOf(
  stops: readonly Stop[],
  unit: number,
  rows: number,
  hidden: (place: Point) => boolean = () => false,
): Creature {
  const body = bodyOf(stops);
  const pieces = 27;
  let plates = "";
  for (let along = 0.36; along < 0.995; along += 0.0125)
    plates += traced(
      [body.at(along, 0.52), body.at(along + 0.004, 0.99)],
      false,
    );
  return {
    mane: maneOf(body, unit),
    hide: stripOf(body, 0.4, 1),
    tail: Array.from({ length: pieces }, (_, i) => ({
      along: ((i + 0.5) / pieces) * TAIL_TO,
      // Each runs a little under the next, so no seam shows between them.
      d: stripOf(
        body,
        (i / pieces) * TAIL_TO,
        ((i + 1) / pieces) * TAIL_TO + 0.004,
      ),
    })),
    belly: stripOf(body, 0.02, 1, 0.5, 1),
    plates,
    scales: scalesOf(body, { rows, sides: [-0.95, 0.56], hidden }, "scales"),
    warm: stripOf(body, 0.012, 0.99, 0.24, 0.56),
    under: edgeOf(body, 0.03, 1, 0.985),
  };
}
