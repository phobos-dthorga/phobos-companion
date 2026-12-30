import { clamp, scattered, TAU, type Point } from "../../shell/drawing";
import type { FilePart } from "../change";
import { cutFor, FINE_FROM, onEdge, type Cut } from "./hoardCuts";
import {
  areaOf,
  between,
  cross,
  cutAlong,
  larger,
  nextOf,
  traced,
} from "./hoardPen";

/**
 * One file as one piece of the hoard (0.239.0), about its own middle: a cut stone, its bright facets the lines added and its dark,
 * cracked ones the lines removed; a pearl where there are no lines to count; and, for a file taken away, a gold setting with no stone in
 * it. Light falls from above and to the left, as on everything else here.
 */
export type Stone = {
  shape: "stone";
  edge: string;
  table: string;
  /** The facets of the lines added, gathered by how bright they are: `tone` 0 is the darkest of `LIT_TONES`. */
  lit: { tone: number; d: string }[];
  /** The facets of the lines removed, in the same way. */
  dark: { tone: number; d: string }[];
  cracks: string;
  /** The seams between one place changed and the next. */
  grooves: string;
  /** The window's light lying on the table, and the edge towards it. */
  shine: string;
  rim: string;
  /** Large enough for its cracks to glow. */
  glows: boolean;
  /** So small that its cracks are drawn thinner. */
  small: boolean;
};
export type Pearl = { shape: "pearl"; size: number };
export type Setting = {
  shape: "setting";
  /** The gold band and the hollow in it, its edge where the stone was, and the four claws that held it. */
  outside: string;
  band: string;
  hollow: string;
  seat: string;
  claws: string;
};
export type Piece = Stone | Pearl | Setting;

/** As many as HoardPaints.svelte has paints for. */
const LIT_TONES = 7;
const DARK_TONES = 4;
const LIGHT = Math.atan2(-0.8, -0.6);
const TOWARDS_LIGHT: Point = [Math.cos(LIGHT), Math.sin(LIGHT)];
/** How far towards the light a place is. */
const lightward = (point: Point): number =>
  point[0] * TOWARDS_LIGHT[0] + point[1] * TOWARDS_LIGHT[1];

/** A pearl is a little smaller than a stone of the same weight: a circle fills its room better. */
const PEARL = 0.93;

export const linesOf = (file: FilePart): number =>
  file.additions + file.deletions;
const isPearl = (file: FilePart): boolean =>
  file.change !== "removed" && (file.binary || linesOf(file) === 0);

/** How a gem lies: tipped a little, a round one any way up. The same file always lies the same way. */
const turnOf = (file: FilePart): number =>
  (scattered(`turn${file.path}`)() - 0.5) *
  (file.kind === "words" ? TAU : 1.25);

/** A gem's places as it lies, from those of its cut. */
const lying = (turn: number, size: number) => {
  const [along, down] = [Math.cos(turn) * size, Math.sin(turn) * size];
  return ([x, y]: Point): Point => [x * along - y * down, x * down + y * along];
};

/** How far below its middle a gem's lowest place is, for a size of 1: it stands on that place. */
export const depthOf = (file: FilePart): number =>
  isPearl(file)
    ? PEARL
    : Math.max(
        ...cutFor(file.kind, 0)
          .edge.map(lying(turnOf(file), 1))
          .map(([, y]) => y),
      );

/** How near another gem may come, for a size of 1: a tall cut is narrower than it is long, so its neighbours lean in. */
const CLOSE = { code: 0.875, data: 0.92, words: 0.955, other: 0.955 };
export const closeOf = (file: FilePart): number =>
  isPearl(file) ? PEARL : CLOSE[file.kind];

/** A part of a stone, by the share of its area it runs from and to. */
type Share = { from: number; to: number; added: boolean; place: number };

/** The bright and dark parts of a file, place by place where there is room to see them, else as two. */
function sharesOf(
  file: FilePart,
  size: number,
): { shares: Share[]; seams: number[] } {
  const places = file.places.filter((one) => one.added + one.removed > 0);
  // A very long file comes with only its first lines, though all of them are counted: what is missing is one more part, so the bright
  // and the dark keep their true shares.
  const missing = (of: "added" | "removed", all: number) =>
    Math.max(0, all - places.reduce((sum, one) => sum + one[of], 0));
  const added = missing("added", file.additions);
  const removed = missing("removed", file.deletions);
  if (added + removed > 0) places.push({ added, removed, kept: 0 });
  const roomEach = (size * TAU) / places.length;
  const apart = places.length > 1 && size >= 19 && roomEach > 13;
  const parts = apart
    ? places
    : [{ added: file.additions, removed: file.deletions }];
  const all = parts.reduce((sum, one) => sum + one.added + one.removed, 0);
  const shares: Share[] = [];
  const seams: number[] = [];
  let passed = 0;
  parts.forEach((one, place) => {
    seams.push(passed / all);
    for (const added of [true, false]) {
      const lines = added ? one.added : one.removed;
      if (lines === 0) continue;
      const from = passed / all;
      passed += lines;
      shares.push({ from, to: passed / all, added, place });
    }
  });
  return { shares, seams: apart ? seams : [] };
}

/** A share as slices from the middle to two places on the edge, each less than half the stone so that two cuts can part it off. */
function slicesOf(share: Share, edge: readonly Point[]) {
  const count = Math.max(1, Math.ceil((share.to - share.from) / 0.48));
  const place = (i: number) =>
    onEdge(edge, share.from + ((share.to - share.from) * i) / count);
  return Array.from({ length: count }, (_, i) => ({
    share,
    from: place(i),
    to: place(i + 1),
  }));
}

/** The facets of a stone, cut along its shares and gathered by how bright each is. */
function facetsOf(
  cut: Cut,
  shares: readonly Share[],
  put: (point: Point) => Point,
  turn: number,
  size: number,
  random: () => number,
) {
  const fine = size >= FINE_FROM;
  const lit = Array.from({ length: LIT_TONES }, () => "");
  const dark = Array.from({ length: DARK_TONES }, () => "");
  const slices = shares.flatMap((share) => slicesOf(share, cut.edge));
  // A sliver too small to see: half a square pixel.
  const least = 0.5 / (size * size);
  for (const facet of cut.facets) {
    const middle = facet.points.reduce<Point>(
      (sum, [x, y]) => [
        sum[0] + x / facet.points.length,
        sum[1] + y / facet.points.length,
      ],
      [0, 0],
    );
    const facing = Math.cos(Math.atan2(middle[1], middle[0]) + turn - LIGHT);
    const byTurns = facet.step % 2 ? 1 : -1;
    // The crown is brightest towards the light, the far side where the light comes out again.
    const bright =
      facet.part === "crown"
        ? 0.43 +
          0.36 * facing +
          byTurns * (fine ? 0.035 : 0.06) +
          (random() - 0.5) * 0.22
        : 0.47 - 0.26 * facing + byTurns * 0.22 + (random() - 0.5) * 0.3;
    const lay = (share: Share, points: readonly Point[]) => {
      const d = traced(points.map(put));
      if (share.added) {
        const tone = bright + (share.place % 2 ? -0.07 : 0.03);
        lit[clamp(Math.floor(tone * LIT_TONES), 0, LIT_TONES - 1)] += d;
      } else
        dark[clamp(Math.floor(bright * DARK_TONES), 0, DARK_TONES - 1)] += d;
    };
    if (shares.length === 1) lay(shares[0]!, facet.points);
    else
      for (const { share, from, to } of slices) {
        const part = cutAlong(
          cutAlong(facet.points, (point) => cross(from, point)),
          (point) => cross(point, to),
        );
        if (part.length > 2 && areaOf(part) > least) lay(share, part);
      }
  }
  const told = (tones: string[]) =>
    tones.map((d, tone) => ({ tone, d })).filter(({ d }) => d !== "");
  return { lit: told(lit), dark: told(dark) };
}

/** A removed share is cracked through, from the heart to the edge; a large one's cracks branch. */
function cracksOf(
  cut: Cut,
  shares: readonly Share[],
  put: (point: Point) => Point,
  size: number,
  random: () => number,
): string {
  let cracks = "";
  for (const { from, to, added } of shares) {
    if (added) continue;
    const wide = to - from;
    const count = clamp(Math.round(wide * size * 0.2), 1, 5);
    const room = (wide * 1.5) / count;
    for (let i = 0; i < count; i++) {
      const end = onEdge(cut.edge, from + (wide * (i + 0.5)) / count);
      const far = Math.hypot(...end);
      const aside: Point = [-end[1] / far, end[0] / far];
      const beside = (point: Point, off: number): Point => [
        point[0] + aside[0] * off,
        point[1] + aside[1] * off,
      ];
      const crack = [0.2, 0.42, 0.6, 0.8, 1].map((share, step) => {
        const sway =
          (step % 2 ? 1 : -1) *
          Math.min(0.09, room * 0.35) *
          (0.6 + random() * 0.8);
        return beside(larger(end, share), share === 1 ? 0 : sway);
      });
      cracks += traced(crack.map(put), false);
      if (size > 26 && room > 0.2) {
        const fork = crack[2]!;
        const tip = beside(
          [fork[0] + end[0] * 0.16, fork[1] + end[1] * 0.16],
          0.2,
        );
        cracks += traced([fork, tip].map(put), false);
      }
    }
  }
  return cracks;
}

function stoneOf(file: FilePart, size: number): Stone {
  const cut = cutFor(file.kind, size);
  const turn = turnOf(file);
  const put = lying(turn, size);
  const random = scattered(file.path);
  const { shares, seams } = sharesOf(file, size);
  const facets = facetsOf(cut, shares, put, turn, size, random);
  const edge = cut.edge.map(put);
  const table = cut.table.map(put);
  /** The part of the table between two distances towards the light. */
  const streak = (from: number, to: number) =>
    cutAlong(
      cutAlong(table, (point) => lightward(point) - from * size),
      (point) => to * size - lightward(point),
    );
  const rim = edge
    .map((point, i): [Point, Point] => [point, nextOf(edge, i)])
    .filter(([from, to]) => {
      const middle = between(from, to, 0.5);
      return lightward(middle) / Math.hypot(...middle) > 0.35;
    });
  return {
    shape: "stone",
    edge: traced(edge),
    table: traced(table),
    ...facets,
    cracks: cracksOf(cut, shares, put, size, random),
    grooves: seams
      .map((share) => onEdge(cut.edge, share))
      .map((end) =>
        traced([larger(end, 0.56), larger(end, 0.99)].map(put), false),
      )
      .join(""),
    shine: [streak(0.14, 0.4), streak(-0.02, 0.05)]
      .filter((points) => points.length > 2)
      .map((points) => traced(points))
      .join(""),
    rim: rim.map((side) => traced(side, false)).join(""),
    glows: size > 15,
    small: size <= 24,
  };
}

/** Four claws, one to each corner, from `far` out to a point at `near`. */
const clawsOf = (far: number, near: number, half: number): string =>
  [1, 3, 5, 7]
    .map((eighth) => {
      const angle = (eighth * TAU) / 8;
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      return traced([
        [x * far - y * half, y * far + x * half],
        [x * near, y * near],
        [x * far + y * half, y * far - x * half],
      ]);
    })
    .join("");

/** A file taken away: its setting is still here, and no stone is in it. */
function settingOf(file: FilePart, size: number): Setting {
  const { edge } = cutFor(file.kind, 0);
  const at = (times: number) =>
    traced(edge.map(lying(turnOf(file), size * times)));
  return {
    shape: "setting",
    outside: at(0.98),
    band: at(0.98) + at(0.8),
    hollow: at(0.8),
    seat: at(0.89),
    claws: clawsOf(size * 1.02, size * 0.52, size * 0.11),
  };
}

export function pieceOf(file: FilePart, size: number): Piece {
  if (file.change === "removed") return settingOf(file, size);
  if (isPearl(file)) return { shape: "pearl", size: size * PEARL };
  return stoneOf(file, size);
}

/** The gold that holds the gem in hand: a band round it and four claws over its edge. */
export type Holding = { band: string; claws: string };

/** How far a held gem's claws reach, for a size of 1. */
const HOLDS_TO = 1.16;

export function holdingOf(file: FilePart, size: number): Holding {
  const { edge } = cutFor(isPearl(file) ? "words" : file.kind, 0);
  const at = (times: number) =>
    traced(edge.map(lying(turnOf(file), size * times)));
  return {
    band: at(1.02) + at(0.87),
    claws: clawsOf(size * HOLDS_TO, size * 0.66, size * 0.13),
  };
}

/** A new file's own light: four long rays and four short. */
export const starOf = (size: number): string =>
  traced(
    Array.from({ length: 16 }, (_, i) => {
      const angle = (i * TAU) / 16 - Math.PI / 2;
      const rays = [1, 0.17, 0.4, 0.17, 0.8, 0.17, 0.4, 0.17];
      const far = size * rays[i % 8]!;
      return [Math.cos(angle) * far, Math.sin(angle) * far];
    }),
  );

/** The jeweller's tag of a file that has a new name: the same stone, written up again. Hung from 0 0, the hole in its top. */
export type Tag = { card: string; writing: string; hole: number };

export function tagOf(size: number): Tag {
  const at = (points: Point[], closed = true) =>
    traced(
      points.map((point) => larger(point, size)),
      closed,
    );
  return {
    card: at([
      [-0.2, -0.24],
      [0.2, -0.24],
      [0.44, 0.06],
      [0.44, 1.1],
      [-0.44, 1.1],
      [-0.44, 0.06],
    ]),
    writing: [0.42, 0.66, 0.9]
      .map((y, i) =>
        at(
          [
            [-0.26, y],
            [i === 2 ? 0.08 : 0.26, y],
          ],
          false,
        ),
      )
      .join(""),
    hole: size * 0.1,
  };
}
