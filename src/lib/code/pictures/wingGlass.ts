import type { ChangeModel, FilePart, PlaceChanged } from "../change";
import {
  at,
  clamp,
  mix,
  pathOf,
  scattered,
  smooth,
  TAU,
  type Point,
} from "../../shell/drawing";
import { far, runningTotals, shares } from "./wingShapes";

/**
 * One file as a strip of stained glass (0.239.0): how large it is, its panes (one a place changed, brighter for more lines), what is
 * broken out of them (the lines removed), and its marks. The same for the open wing and the folded one, which only say where a
 * strip's points lie.
 */

/** Where a point of a strip lies: across it from 0 to 1, and along it from 0 at the wrist to 1 at the wing's edge. */
export type Place = (across: number, along: number) => Point;

export type Pane = {
  d: string;
  /** How bright it is, 0 to 1. */
  level: number;
  /** Clear glass: a file with no lines to show. */
  clear: boolean;
};

export type Mark = {
  kind: "added" | "renamed" | "removed" | "binary";
  x: number;
  y: number;
  r: number;
};

export type Glass = {
  outline: Point[];
  lit: Pane[];
  broken: string[];
  /** Every crack of its broken panes, in one path. */
  cracks: string;
  place: Place;
  /** Its width at the wing's edge, and its length. */
  wide: number;
  long: number;
};

/** A strip where it lies on the wing. */
export type Strip = Glass & {
  file: FilePart;
  group: number;
  /** Where it lies on the wing, from the body (0) to the leading edge (1), which says its colour. */
  tone: number;
  marks: Mark[];
};

const linesIn = (place: PlaceChanged): number => place.added + place.removed;

/** A file's share of the wing: the root of its lines over a floor, so one line is still seen. */
export const weightOf = (file: FilePart): number =>
  0.62 + 0.62 * Math.sqrt(file.binary ? 4 : file.additions + file.deletions);

export type OrderedGroup = { group: number; files: number[] };

/**
 * The groups from the body out to the leading edge, the heaviest last. A crowd of small files counts for less than a few large ones:
 * strips are longest at the leading edge, so a small file there would be a thread too thin to press.
 */
export function orderOf({ files, groups }: ChangeModel): OrderedGroup[] {
  return groups
    .map((one, group) => {
      const weight = one.files.reduce(
        (total, file) => total + weightOf(files[file]!),
        0,
      );
      return {
        group,
        files: [...one.files].reverse(),
        heft: weight / Math.pow(Math.max(1, one.files.length), 0.7),
      };
    })
    .sort((a, b) => a.heft - b.heft || b.group - a.group)
    .map(({ group, files }) => ({ group, files }));
}

/** The most lines any one place gained: the brightest glass. */
export const brightestOf = (files: readonly FilePart[]): number =>
  files.reduce(
    (most, file) =>
      file.places.reduce((now, place) => Math.max(now, place.added), most),
    1,
  );

/** How much a number of lines weighs beside the most there are, 0 to 1: doubling it counts the same anywhere. */
export const levelOf = (lines: number, most: number): number =>
  Math.min(1, Math.log2(1 + lines) / Math.log2(1 + Math.max(1, most)));

/** The places changed that a strip has room for: neighbours of the fewest lines are gathered into one. */
function placesOf(file: FilePart, length: number): PlaceChanged[] {
  const places = file.places.filter((place) => linesIn(place) > 0);
  if (places.length === 0)
    return [{ added: file.additions, removed: file.deletions, kept: 0 }];
  const room = Math.max(1, Math.floor(length / 9));
  while (places.length > room) {
    const pair = (i: number) => linesIn(places[i]!) + linesIn(places[i + 1]!);
    let least = 0;
    for (let i = 1; i < places.length - 1; i++)
      if (pair(i) < pair(least)) least = i;
    const [one, other] = [places[least]!, places[least + 1]!];
    places.splice(least, 2, {
      added: one.added + other.added,
      removed: one.removed + other.removed,
      kept: one.kept + other.kept,
    });
  }
  return places;
}

/** Cracks from where the glass was struck to the lead all round it. */
function cracksOf(
  roll: () => number,
  wide: number,
  tall: number,
): [number, number][][] {
  const struck: [number, number] = [0.3 + 0.4 * roll(), 0.35 + 0.3 * roll()];
  const count = clamp(Math.round((wide + Math.min(tall, wide * 2)) / 17), 2, 6);
  const first = roll() * TAU;
  const toLead = (from: number, step: number) =>
    step > 0 ? (1 - from) / step : step < 0 ? -from / step : 9;
  const knots: [number, number][] = [];
  const cracks = Array.from({ length: count }, (_, i) => {
    const turn = first + ((i + 0.5 * roll()) * TAU) / count;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    const reach = Math.min(toLead(struck[0], x), toLead(struck[1], y));
    const knot: [number, number] = [
      struck[0] + x * reach * 0.5 + (roll() - 0.5) * 0.14,
      struck[1] + y * reach * 0.5 + (roll() - 0.5) * 0.1,
    ];
    knots.push(knot);
    return [struck, knot, [struck[0] + x * reach, struck[1] + y * reach]] as [
      number,
      number,
    ][];
  });
  if (wide > 16 && tall > 16)
    knots.forEach((knot, i) => {
      if (roll() < 0.6) cracks.push([knot, knots[(i + 1) % count]!]);
    });
  return cracks;
}

/**
 * One strip of glass: `long` is its length and `lead` the width of the lead round its panes. A pane's broken part is its own share of
 * removed lines, drawn smaller in a pane of few lines: a crowd of one-line changes is no ruin.
 */
export function glassOf(
  file: FilePart,
  place: Place,
  long: number,
  lead: number,
  brightest: number,
): Glass {
  const roll = scattered(file.path);
  /** Its sides are so little bent that straight lengths of this many pixels are off by less than a fifth of one. */
  const steps = Math.max(3, Math.round(long / 36));
  const widthAt = (along: number) =>
    Math.max(0.01, far(place(0, along), place(1, along)));
  /** A point inside the lead of the strip's two sides. */
  const within: Place = (across, along) => {
    const edge = Math.min(0.17, lead / 2 / widthAt(along));
    return place(mix(edge, 1 - edge, across), along);
  };
  const partsAcross = (along: number, most: number) =>
    clamp(Math.round(widthAt(along) / 11), 2, most);
  /** A border between two panes, as points across and along; a plain one is straight across. */
  const straight = (along: number): [number, number][] =>
    shares(partsAcross(along, 60)).map((across) => [across, along]);
  const pane = (from: [number, number][], to: [number, number][]) => {
    const side = (across: number, a: number, b: number) =>
      shares(Math.max(1, Math.ceil((b - a) * steps))).map((share) =>
        within(across, mix(a, b, share)),
      );
    const inner = (border: [number, number][]) =>
      border.slice(1, -1).map(([across, along]) => within(across, along));
    return pathOf([
      ...side(0, from[0]![1], to[0]![1]),
      ...inner(to),
      ...side(1, from.at(-1)![1], to.at(-1)![1]).reverse(),
      ...inner(from).reverse(),
    ]);
  };
  /** A crack follows the glass, so a long one is drawn in short lengths. */
  const crackle = (points: [number, number][]) =>
    pathOf(
      points.flatMap(([across, along], i) => {
        if (i === 0) return [within(across, along)];
        const [fromAcross, fromAlong] = points[i - 1]!;
        const reach = Math.max(
          Math.abs(across - fromAcross) * widthAt(along),
          Math.abs(along - fromAlong) * long,
        );
        return shares(Math.max(1, Math.ceil(reach / 22)))
          .slice(1)
          .map((share) =>
            within(
              mix(fromAcross, across, share),
              mix(fromAlong, along, share),
            ),
          );
      }),
      false,
    );

  const lit: Pane[] = [];
  const broken: string[] = [];
  let cracks = "";
  const places = placesOf(file, long);
  const sizes = runningTotals(
    places.length,
    (i) => 1 + Math.sqrt(linesIn(places[i - 1]!)),
  );
  places.forEach((one, i) => {
    const gap = lead / 2 / long;
    const from = sizes[i]! / sizes.at(-1)! + gap;
    const to = Math.max(from + 0.002, sizes[i + 1]! / sizes.at(-1)! - gap);
    const span = to - from;
    const lines = linesIn(one);
    if (file.binary || lines === 0) {
      const d = pane(straight(from), straight(to));
      if (file.change === "removed") broken.push(d);
      else lit.push({ d, level: file.binary ? 0.5 : 0.2, clear: true });
      return;
    }
    const level = levelOf(one.added, brightest);
    const least = Math.min(0.42, 5 / (span * long));
    const heft = smooth(0.05, 0.75, levelOf(lines, brightest));
    const lost =
      one.removed === 0
        ? 0
        : one.added === 0
          ? 1
          : clamp((one.removed / lines) * mix(0.45, 1, heft), least, 1 - least);
    if (lost === 0) {
      lit.push({
        d: pane(straight(from), straight(to)),
        level,
        clear: false,
      });
      return;
    }
    const breaks = to - span * lost;
    let border = straight(from);
    if (lost < 1) {
      const wide = widthAt(breaks);
      const teeth = clamp(Math.round(wide / (wide > 60 ? 11 : 7)), 2, 30);
      const deep = Math.min(
        lost * span * 0.34,
        (1 - lost) * span * 0.3,
        Math.max(3, wide * 0.2) / long,
      );
      const jagged = shares(teeth).map((across, tooth): [number, number] => [
        across,
        breaks + (tooth % 2 ? 1 : -1) * deep * (0.35 + 0.65 * roll()),
      ]);
      lit.push({ d: pane(border, jagged), level, clear: false });
      border = jagged;
    }
    broken.push(pane(border, straight(to)));
    const start = lost < 1 ? breaks : from;
    const wide = widthAt(mix(start, to, 0.5));
    // Cracks in a thread of glass would only fill it with their own colour.
    if (wide > 3)
      cracks += cracksOf(roll, wide, (to - start) * long)
        .map((points) =>
          crackle(
            points.map(([across, along]) => [
              clamp(across, 0, 1),
              mix(start, to, clamp(along, 0, 1)),
            ]),
          ),
        )
        .join("");
  });

  return {
    outline: [
      ...shares(steps).map((along) => place(0, along)),
      ...shares(partsAcross(1, 60))
        .slice(1)
        .map((across) => place(across, 1)),
      ...shares(steps)
        .slice(1)
        .map((along) => place(1, 1 - along)),
    ],
    lit,
    broken,
    cracks,
    place,
    wide: widthAt(0.985),
    long,
  };
}

/**
 * Each strip's marks: a new file's star, a renamed file's arrows or a removed file's cross at its end, and the rings of a file that is
 * no text a little further up. Each slides up its own strip until it is clear of those already laid.
 */
export function layMarks(strips: readonly Strip[], small: boolean): void {
  const laid: Mark[] = [];
  const put = (strip: Strip, kind: Mark["kind"], r: number, from: number) => {
    let mark: Mark = { kind, x: 0, y: 0, r };
    for (let tries = 0; tries < 14; tries++) {
      const along = from - (tries * r * 0.9) / strip.long;
      const [x, y] = strip.place(0.5, clamp(along, 0.3, 1));
      mark = { kind, x, y, r };
      const touches = (other: Mark) =>
        Math.hypot(other.x - x, other.y - y) < (other.r + r) * 0.9;
      if (!laid.some(touches)) break;
    }
    laid.push(mark);
    strip.marks.push(mark);
  };
  for (const strip of strips) {
    const { file, wide, long } = strip;
    if (file.change !== "changed") {
      const star = file.change === "added";
      const r = small
        ? star
          ? 5.5
          : 4.5
        : star
          ? clamp(wide * 0.5, 6.5, 10)
          : clamp(wide * 0.4, 5, 8);
      const inside = small ? 0 : (r * (wide > 30 ? 0.9 : 0.25)) / long;
      put(strip, file.change, r, 1 - inside);
    }
    if (file.binary) {
      const r = small ? clamp(wide * 0.36, 4.5, 9) : clamp(wide * 0.4, 5.5, 15);
      put(strip, "binary", r, 1 - (small ? r + 9 : r * 2 + 13) / long);
    }
  }
}

/** A four-pointed star: a new file. */
export function starPath({ x, y, r }: Mark): string {
  const waist = r * 0.32;
  return pathOf(
    [
      [0, -r],
      [waist, -waist],
      [r, 0],
      [waist, waist],
      [0, r],
      [-waist, waist],
      [-r, 0],
      [-waist, -waist],
    ].map(([dx, dy]) => [x + dx!, y + dy!]),
  );
}

/** Two arrowheads one after the other: a file that moved or took another name. */
export const arrowsPath = ({ x, y, r }: Mark): string =>
  [x - r, x]
    .map(
      (back) =>
        `M${at([back, y - r])}L${at([back + r, y])}L${at([back, y + r])}`,
    )
    .join("");

export const crossPath = ({ x, y, r }: Mark): string =>
  `M${at([x - r, y - r])}L${at([x + r, y + r])}M${at([x + r, y - r])}L${at([x - r, y + r])}`;
