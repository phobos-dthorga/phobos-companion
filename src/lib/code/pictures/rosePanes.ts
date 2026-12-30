import {
  at,
  clamp,
  n1,
  pathOf,
  scattered,
  TAU,
  type Point,
} from "../../shell/drawing";
import type { FilePart, PlaceChanged } from "../change";
import { apart, areaOf, sumOf, thinned } from "./roseShapes";

/**
 * One file as a pane of glass (0.239.0): a piece leaded in for each place that changed, each piece cut into lit glass for the lines it
 * gained and dark cracked glass for those it lost, in their shares of its area. Whatever the pane's own shape, a petal's or an arch's.
 */

/** The room one pane fills: `across` runs from side to side (0 to 1), `up` from its root to its tip. */
export type Cell = (across: number, up: number) => Point;

/** A four-cornered part of a cell, in the cell's own measure: root left, root right, tip right, tip left. */
type Part = readonly [Point, Point, Point, Point];
const WHOLE: Part = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/** Where the light behind the glass stands, and how far it reaches. */
export type Sun = { at: Point; far: number };

export type LitPiece = {
  d: string;
  /** Glass with no lines to count, a picture or a file only moved, has no colour of its folder's strength. */
  clear: boolean;
  /** Lighter near the sun, and a little uneven, as old glass is: how light, how strong and how far its hue is turned. */
  light: string;
  strength: string;
  turn: number;
};

export type DarkPiece = { d: string; light: string };

/** What a pane says besides its lines, each a shape of its own: never told by colour alone. */
export type PaneMark =
  | { kind: "new" | "moved" | "still"; d: string; place: string }
  | { kind: "gone"; d: string; rays: string; place: string }
  | { kind: "media"; radius: number; place: string };

export type Pane = {
  index: number;
  path: string;
  group: number;
  d: string;
  edge: Point[];
  area: number;
  lit: LitPiece[];
  dark: DarkPiece[];
  /** The lead between its pieces. */
  leads: string;
  /** How wide the lead is between the pieces, round the pane, and at each piece's own edge: thinner where the pane is a sliver. */
  lead: { within: string; round: string; edge: string };
  cracks: string;
  /** Fine painted lines, one for every ten lines gained, as a scale grows. */
  growth: string;
  marks: PaneMark[];
};

export const linesOf = (file: FilePart): number =>
  file.additions + file.deletions;

/** A file's share of the glass: the square root of its lines, with a least, so a file of one line is still a pane to press. */
export const weightOf = (file: FilePart): number =>
  file.binary ? 2.2 : Math.max(1.35, Math.sqrt(linesOf(file)));

/** A place inside a part, by how far across and how far up it is. */
function within(part: Part, across: number, up: number): Point {
  const along = (i: 0 | 1) =>
    (part[0][i] * (1 - across) + part[1][i] * across) * (1 - up) +
    (part[3][i] * (1 - across) + part[2][i] * across) * up;
  return [along(0), along(1)];
}

const seenAt = (cell: Cell, part: Part, across: number, up: number): Point =>
  cell(...within(part, across, up));

/** The four sides of a part in turn, from corner to corner. */
const SIDES = [
  [0, 0, 1, 0],
  [1, 0, 1, 1],
  [1, 1, 0, 1],
  [0, 1, 0, 0],
] as const;

/** A part's outline as it is seen, a point about every `step` pixels. */
function outline(cell: Cell, part: Part, step: number): Point[] {
  const points: Point[] = [];
  for (const [a0, u0, a1, u1] of SIDES) {
    const start = seenAt(cell, part, a0, u0);
    const middle = seenAt(cell, part, (a0 + a1) / 2, (u0 + u1) / 2);
    const end = seenAt(cell, part, a1, u1);
    const long = apart(start, middle) + apart(middle, end);
    const steps = clamp(Math.ceil(long / step), 2, 72);
    for (let i = 0; i < steps; i++)
      points.push(
        seenAt(
          cell,
          part,
          a0 + ((a1 - a0) * i) / steps,
          u0 + ((u1 - u0) * i) / steps,
        ),
      );
  }
  return points;
}

/** How wide and how tall a part is, measured through its middle. */
const sizeOf = (cell: Cell, part: Part) => ({
  wide: apart(seenAt(cell, part, 0, 0.5), seenAt(cell, part, 1, 0.5)),
  tall: apart(seenAt(cell, part, 0.5, 0), seenAt(cell, part, 0.5, 1)),
});

/** A part cut in two by a slightly slanted lead, the first piece holding `share` of its area as it is seen. */
function cut(
  cell: Cell,
  part: Part,
  sideways: boolean,
  share: number,
  slant: number,
): [Part, Part] {
  const whole = areaOf(outline(cell, part, 7)) || 1;
  const cutAt = (place: number): [Part, Part] => {
    const one = clamp(place + slant, 0.001, 0.999);
    const other = clamp(place - slant, 0.001, 0.999);
    const [rootLeft, rootRight, tipRight, tipLeft] = part;
    if (sideways) {
      const root = within(part, one, 0);
      const tip = within(part, other, 1);
      return [
        [rootLeft, root, tip, tipLeft],
        [root, rootRight, tipRight, tip],
      ];
    }
    const right = within(part, 1, one);
    const left = within(part, 0, other);
    return [
      [rootLeft, rootRight, right, left],
      [left, right, tipRight, tipLeft],
    ];
  };
  let least = 0;
  let most = 1;
  for (let i = 0; i < 13; i++) {
    const middle = (least + most) / 2;
    if (areaOf(outline(cell, cutAt(middle)[0], 12)) / whole < share)
      least = middle;
    else most = middle;
  }
  return cutAt((least + most) / 2);
}

type Lines = Pick<PlaceChanged, "added" | "removed">;
const linesAt = (place: Lines) => place.added + place.removed;
const joined = (a: Lines, b: Lines): Lines => ({
  added: a.added + b.added,
  removed: a.removed + b.removed,
});

/** A piece smaller than this, in square pixels, cannot be told from its lead. */
const LEAST_PIECE = 105;
const ROOM_A_PIECE = 330;

/** The places a file changed that get a piece each: where there is no room for all, the smallest shares its smaller neighbour's. */
function placesShown(file: FilePart, area: number): Lines[] {
  const places: Lines[] = file.places.filter((place) => linesAt(place) > 0);
  // The kit leaves out the lines of a long file past some number: those it only counted are one more place, so the glass stays true.
  const left = {
    added: Math.max(0, file.additions - sumOf(places, (one) => one.added)),
    removed: Math.max(0, file.deletions - sumOf(places, (one) => one.removed)),
  };
  if (linesAt(left) > 0) places.push(left);
  const room = Math.max(1, Math.floor(area / ROOM_A_PIECE));
  const all = sumOf(places, linesAt);
  while (places.length > 1) {
    const sizes = places.map(linesAt);
    const least = Math.min(...sizes);
    if (places.length <= room && (least / all) * area >= LEAST_PIECE) break;
    const small = sizes.indexOf(least);
    const before = sizes[small - 1] ?? Infinity;
    const after = sizes[small + 1] ?? Infinity;
    const first = before < after ? small - 1 : small;
    places.splice(first, 2, joined(places[first]!, places[first + 1]!));
  }
  return places;
}

/** Fine lines across lit glass, one for every ten lines gained, as many as there is room for. */
function growthOf(cell: Cell, part: Part, lines: number, tall: number): string {
  const count = Math.min(Math.floor(lines / 10), Math.floor(tall / 5) - 1);
  let d = "";
  for (let i = 1; i <= count; i++) {
    const up = i / (count + 1);
    d += pathOf(
      thinned(
        Array.from({ length: 11 }, (_, j) =>
          seenAt(cell, part, 0.1 + j * 0.08, up),
        ),
      ),
      false,
    );
  }
  return d;
}

/** Cracks wandering through dark glass from end to end, most with a branch. */
function cracksOf(
  cell: Cell,
  part: Part,
  { wide, tall }: { wide: number; tall: number },
  random: () => number,
): string {
  const level = wide > tall;
  const count = clamp(Math.round((wide * tall) / 520), 1, 6);
  let d = "";
  for (let i = 0; i < count; i++) {
    let beside = (i + 0.2 + random() * 0.6) / count;
    const line: Point[] = [];
    for (let j = 0; j <= 4; j++) {
      const along = 0.04 + j * 0.23;
      const from = level
        ? seenAt(cell, part, clamp(beside, 0.04, 0.96), along)
        : seenAt(cell, part, along, clamp(beside, 0.06, 0.94));
      line.push(from);
      if (j === 2 && Math.min(wide, tall) > 8) {
        const end = clamp(
          beside + (random() - 0.5) * (2.2 / count),
          0.05,
          0.95,
        );
        const to = level
          ? seenAt(cell, part, end, 0.9)
          : seenAt(cell, part, 0.9, end);
        d += pathOf([from, to], false);
      }
      beside += (random() - 0.5) * (0.5 / count);
    }
    d += pathOf(line, false);
  }
  return d;
}

/** Cracks over a plain box of dark glass: a tall window's light has no shape of its own. */
export function boxCracks(
  x: number,
  y: number,
  wide: number,
  tall: number,
  random: () => number,
): string {
  return cracksOf(
    (across, up) => [x + wide * across, y + tall * up],
    WHOLE,
    { wide, tall },
    random,
  );
}

const star = (reach: number): string => {
  const waist = reach * 0.27;
  return pathOf(
    Array.from({ length: 8 }, (_, i): Point => {
      const angle = (i / 8) * TAU;
      const out = i % 2 === 0 ? reach : waist * Math.SQRT2;
      return [Math.cos(angle) * out, Math.sin(angle) * out];
    }),
  );
};

/**
 * A star for a new file, two arrowheads for one that moved, a hole broken through one taken away, a spun roundel for a picture or a
 * sound, and a small lozenge where a file changed and no line of it did.
 */
function marksOf(
  file: FilePart,
  [x, y]: Point,
  small: number,
  random: () => number,
): PaneMark[] {
  const place = `translate(${n1(x)} ${n1(y)})`;
  if (file.change === "removed") {
    const reach = Math.min(clamp(small * 0.3, 5, 26), small * 0.5);
    const hole = Array.from({ length: 11 }, (_, i): Point => {
      const angle = (i / 11) * TAU;
      const out = reach * (i % 2 === 1 ? 0.55 : 1) * (0.8 + random() * 0.4);
      return [Math.cos(angle) * out, Math.sin(angle) * out];
    });
    const rays = hole
      .filter((_, i) => i % 2 === 0)
      .map((end) => `M${at(end)}L${at(end.map((side) => side * 1.7))}`)
      .join("");
    return [{ kind: "gone", d: pathOf(hole), rays, place }];
  }
  const arrows = (reach: number) => {
    const half = n1(reach * 0.6);
    const out = n1(reach);
    return `M-${out} -${half}L0 0L-${out} ${half}M0 -${half}L${out} 0L0 ${half}`;
  };
  if (file.binary) {
    const radius = Math.min(Math.max(small * 0.36, 4.5), 26, small * 0.5);
    const marks: PaneMark[] = [{ kind: "media", radius, place }];
    const reach = Math.min(Math.max(radius * 0.55, 4.5), 9, radius);
    const beside = `translate(${n1(x + radius * 0.85)} ${n1(y - radius * 0.85)})`;
    if (file.change === "added")
      marks.push({ kind: "new", d: star(reach), place: beside });
    if (file.change === "renamed")
      marks.push({ kind: "moved", d: arrows(reach * 0.8), place: beside });
    return marks;
  }
  if (file.change === "added") {
    const reach = Math.min(Math.max(small * 0.26, 5.5), 17, small * 0.62);
    return [{ kind: "new", d: star(reach), place }];
  }
  if (file.change === "renamed") {
    const reach = Math.min(clamp(small * 0.22, 4.5, 14), small * 0.6);
    return [{ kind: "moved", d: arrows(reach), place }];
  }
  if (linesOf(file) === 0) {
    const reach = Math.min(clamp(small * 0.2, 4, 12), small * 0.5);
    const d = pathOf([
      [0, -reach],
      [reach * 0.7, 0],
      [0, reach],
      [-reach * 0.7, 0],
    ]);
    return [{ kind: "still", d, place }];
  }
  return [];
}

/** A file's pane, leaded into its cell. The same file always gets the same glass. */
export function leadPane(
  file: FilePart,
  group: number,
  cell: Cell,
  sun: Sun,
): Pane {
  const random = scattered(file.path);
  const edge = outline(cell, WHOLE, 5);
  const area = areaOf(edge);
  const size = sizeOf(cell, WHOLE);
  const small = Math.min(size.wide, size.tall);
  const lit: LitPiece[] = [];
  const dark: DarkPiece[] = [];
  let cracks = "";
  let growth = "";

  const setLit = (part: Part, lines: number, clear = false) => {
    const near = clamp(
      1 - apart(seenAt(cell, part, 0.5, 0.5), sun.at) / sun.far,
      0,
      1,
    );
    const uneven = random() - 0.5;
    const turned = random() - 0.5;
    lit.push({
      d: pathOf(thinned(outline(cell, part, 5))),
      clear,
      light: (0.45 + near * 0.21 + uneven * 0.15).toFixed(3),
      strength: (0.175 + turned * 0.03).toFixed(3),
      turn: Math.round(turned * 34),
    });
    growth += growthOf(cell, part, lines, sizeOf(cell, part).tall);
  };
  const setDark = (part: Part) => {
    dark.push({
      d: pathOf(thinned(outline(cell, part, 5))),
      light: (0.16 + random() * 0.07).toFixed(3),
    });
    // Cracks finer than this would only muddy it.
    if (small > 5) cracks += cracksOf(cell, part, sizeOf(cell, part), random);
  };
  /** One place's piece: what it lost at the root, what it gained above it. */
  const setPlace = (part: Part, { added, removed }: Lines) => {
    if (removed === 0) return setLit(part, added);
    if (added === 0) return setDark(part);
    const { wide, tall } = sizeOf(cell, part);
    const sideways = wide > tall * 1.9;
    // Even one line lost among hundreds can be seen.
    const least = Math.min(0.42, 4.5 / (sideways ? wide : tall));
    const share = clamp(removed / (added + removed), least, 1 - least);
    const slant = (random() - 0.5) * 0.12;
    const [lost, gained] = cut(cell, part, sideways, share, slant);
    setDark(lost);
    setLit(gained, added);
  };
  /** The places halved, and halved again, each half in the share of its lines. */
  const setPlaces = (part: Part, places: Lines[]): void => {
    if (places.length === 1) return setPlace(part, places[0]!);
    const all = sumOf(places, linesAt);
    let half = 1;
    let nearest = Infinity;
    let before = 0;
    places.slice(0, -1).forEach((place, i) => {
      before += linesAt(place);
      const off = Math.abs(before - all / 2);
      if (off < nearest) [nearest, half] = [off, i + 1];
    });
    const { wide, tall } = sizeOf(cell, part);
    const share = sumOf(places.slice(0, half), linesAt) / all;
    const slant = (random() < 0.5 ? -1 : 1) * (0.04 + random() * 0.1);
    const [one, other] = cut(cell, part, wide > tall * 0.9, share, slant);
    setPlaces(one, places.slice(0, half));
    setPlaces(other, places.slice(half));
  };

  if (file.change === "removed" && !file.binary) setDark(WHOLE);
  else if (file.binary || linesOf(file) === 0) setLit(WHOLE, 0, true);
  else setPlaces(WHOLE, placesShown(file, area));

  const pieces = [...lit, ...dark];
  const lead = clamp(small / 22, 1.1, 2.4);
  return {
    index: file.index,
    path: file.path,
    group,
    d: pathOf(thinned(edge)),
    edge,
    area,
    lit,
    dark,
    leads: pieces.length > 1 ? pieces.map((piece) => piece.d).join("") : "",
    lead: {
      within: n1(Math.min(lead, small * 0.2)),
      round: n1(Math.min(lead + 1.5, small * 0.32)),
      edge: n1(Math.min(1.6, small * 0.2)),
    },
    cracks,
    growth,
    marks: marksOf(file, cell(0.5, 0.52), small, random),
  };
}
