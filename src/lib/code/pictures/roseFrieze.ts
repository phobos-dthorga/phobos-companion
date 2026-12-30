import { at, clamp, n1, pathOf, type Point } from "../../shell/drawing";
import type { ChangeModel } from "../change";
import { headAt } from "./roseDragon";
import { leadPane, weightOf, type Pane, type Sun } from "./rosePanes";
import { placeRuns } from "./rosePetals";
import { sumOf, tipOf } from "./roseShapes";

/**
 * The picture folded (0.239.0): the rose unrolled into a row of arches along the dragon's back, in the order its petals stand, each
 * as wide and as tall as its file is heavy. The file whose code is shown stands forward of its neighbours, taller and never slender.
 */
export type Arch = {
  pane: Pane;
  /** How far along its folder's arches it stands, 0 to 1. */
  along: number;
  left: number;
  width: number;
  /** The part of the strip that is its own to press. */
  press: { x: number; width: number };
};

export type Frieze = {
  width: number;
  height: number;
  arches: Arch[];
  body: { d: string; along: number }[];
  scales: string;
  head: string;
};

/** The file shown, over the row: its arch, its middle and the clasp that marks it on the dragon's back. */
export type Standing = {
  pane: Pane;
  along: number;
  group: number;
  middle: number;
  width: number;
  clasp: string;
};

const LEFT = 18;
/** Room for the head at the right end. */
const HEAD = 98;
/** An arch slenderer than this shows nothing of its glass. */
const SEEN_INTO = 17;
/** Folders with fewer pixels than this are one colour. */
const ROOM_FOR_A_BAND = 60;

const floorOf = (height: number) => height - 22;
const sunOf = (width: number): Sun => ({
  at: [width * 0.42, -10],
  far: width * 1.15,
});

/** An arch from the floor up: its tip is pointed where it is slender and a round scale where it is broad. */
function archCell(left: number, width: number, top: number, floor: number) {
  const rise = Math.min(width * 0.62, 17, (floor - top) / 2);
  const tip = tipOf(width / 78);
  return (across: number, up: number): Point => [
    left + width * across,
    floor + (top - rise * tip(across * 2 - 1) - floor) * up,
  ];
}

export function drawFrieze(
  model: ChangeModel,
  width: number,
  height: number,
): Frieze {
  const { files, groups } = model;
  const floor = floorOf(height);
  const order = placeRuns(model, 0).flatMap((run) =>
    run.petals.flatMap((petal) =>
      petal.share.files.map((index) => ({ index, group: run.group })),
    ),
  );

  const span = Math.max(1, width - LEFT - HEAD);
  const between = Math.min(
    clamp(width / 110, 8, 16),
    (span * 0.2) / groups.length,
  );
  const gap = Math.min(2.2, (span * 0.16) / files.length);
  const room =
    span - between * (groups.length - 1) - gap * (files.length - groups.length);
  const weights = files.map((file) => weightOf(file) ** 0.8);
  const all = sumOf(weights, (weight) => weight);
  const heaviest = Math.max(...weights);
  const least = Math.min(9, (room / files.length) * 0.72);
  const widest = Math.min(Math.max(170, room * 0.23), room);
  const widths = weights.map((weight) =>
    Math.min(widest, least + ((room - least * files.length) * weight) / all),
  );
  // What the widest could not take widens the walls between the folders.
  const spare = room - sumOf(widths, (wide) => wide);
  const wall =
    between +
    (groups.length > 1 ? clamp(spare / (groups.length - 1), 0, 46) : 0);

  // Where a few files leave some of the back bare, they stand in the middle of it.
  let next =
    LEFT + Math.max(0, spare - (wall - between) * (groups.length - 1)) / 2;
  const placed = order.map(({ index, group }, i) => {
    if (i > 0) next += group === order[i - 1]!.group ? gap : wall;
    const left = next;
    next += widths[index]!;
    return { index, group, left, width: widths[index]! };
  });
  const sun = sunOf(width);
  const arches = placed.map(({ index, group, left, width: wide }, i): Arch => {
    const own = placed.filter((one) => one.group === group);
    const [from, last] = [own[0]!.left, own.at(-1)!];
    const long = last.left + last.width - from;
    const share = (weights[index]! / heaviest) ** 0.6;
    const top = floor - (floor - 16) * (0.6 + 0.4 * share);
    const [before, after] = [placed[i - 1], placed[i + 1]];
    const start = before ? (before.left + before.width + left) / 2 : left - 6;
    const end = after ? (left + wide + after.left) / 2 : left + wide + 6;
    return {
      pane: leadPane(
        files[index]!,
        group,
        archCell(left, wide, top, floor),
        sun,
      ),
      along: long > ROOM_FOR_A_BAND ? (left + wide / 2 - from) / long : 0.5,
      left,
      width: wide,
      press: { x: start, width: end - start },
    };
  });

  /* The body under them, from the tail at the left to the head. */
  const right = LEFT + span;
  const end = right + 40;
  const middle = floor + 9;
  const half = (along: number) =>
    along < 0.5 ? 1.2 + 6.3 * (along / 0.5) ** 0.7 : 7.5;
  const across = (along: number) => 6 + (end - 6) * along;
  const pieces = 60;
  const body = Array.from({ length: pieces }, (_, i) => {
    const from = i / pieces;
    const to = Math.min(1, (i + 1.1) / pieces);
    return {
      along: 1 - (from + to) / 2,
      d: pathOf([
        [across(from), middle - half(from)],
        [across(to), middle - half(to)],
        [across(to), middle + half(to)],
        [across(from), middle + half(from)],
      ]),
    };
  });
  let scales = "";
  for (let x = 40; x < end - 6; x += 9) {
    const thick = half((x - 6) / (end - 6));
    scales +=
      `M${at([x, middle - thick])}Q${at([x - 6, middle - thick / 2])} ${at([x, middle])}` +
      `M${at([x + 4.5, middle])}Q${at([x - 1.5, middle + thick / 2])} ${at([x + 4.5, middle + thick])}`;
  }
  return {
    width,
    height,
    arches,
    body,
    scales,
    head: headAt(right + 54, middle - 7, 0.42),
  };
}

/** The file shown, drawn once more over the row, so that choosing another lays only one arch anew. */
export function standForward(
  model: ChangeModel,
  frieze: Frieze,
  path: string | null,
): Standing | null {
  const own = frieze.arches.find((one) => one.pane.path === path);
  if (!own) return null;
  const floor = floorOf(frieze.height);
  const width = Math.max(SEEN_INTO, own.width);
  const middle = own.left + own.width / 2;
  const { index, group } = own.pane;
  return {
    pane: leadPane(
      model.files[index]!,
      group,
      archCell(middle - width / 2, width, 7, floor),
      sunOf(frieze.width),
    ),
    group,
    along: own.along,
    middle,
    width,
    clasp: `M${n1(middle)} ${n1(floor + 1)}l8 9l-8 9l-8 -9Z`,
  };
}
