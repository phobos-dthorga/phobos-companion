import { clamp, mix, pathOf, type Point } from "../../shell/drawing";
import { add, far, left, between, shares } from "./wingShapes";

/**
 * Where the folders' names stand beside the open wing (0.239.0): each in the notch of its own span where there is room, else further
 * out with a dotted line to it, never over the glass, another name, or the totals.
 */

export type Box = [left: number, top: number, right: number, bottom: number];

/** Where a name may start from, outward, and what it costs to start there. */
export type Start = { from: Point; outward: Point; price: number };

/** A name to place. */
export type NameAsked = {
  group: number;
  words: string;
  count: number;
  starts: Start[];
  /** How wide its span is, and where it lies along the wing. */
  span: number;
  at: number;
};

export type PlacedName = {
  group: number;
  words: string;
  count: number;
  /** The middle of its line of letters. */
  x: number;
  y: number;
  box: Box;
  /** The dotted line to its span; empty where it stands right beside it. */
  leader: string;
};

type Room = {
  width: number;
  height: number;
  letter: number;
  totals: { width: number; height: number };
  /** What the wing covers, as an outline; the claws beyond it; and the dragon's flank, which a name may cross at a price. */
  outline: readonly Point[];
  claws: readonly Point[];
  flank: readonly Point[];
};

/** A place a name could stand, with what it would cost: further out and further aside are worse. */
type Spot = { cost: number; box: Box; start: Point; to: Point };

/** Nearer than this a name needs no line to its span. */
const BESIDE = 22;
const CELL = 5;
const LEFT_OUT = 600;

/** How wide words are drawn, near enough to keep them apart: letters of most scripts are half as wide as tall, a Chinese one as wide. */
export const wordsWide = (words: string, letter: number): number =>
  [...words].reduce(
    (wide, one) => wide + (one.codePointAt(0)! > 0x2e7f ? 1 : 0.53),
    0,
  ) * letter;

const touches = (one: Box, other: Box, room = 0): boolean =>
  one[0] < other[2] + room &&
  one[2] > other[0] - room &&
  one[1] < other[3] + room &&
  one[3] > other[1] - room;

/** Whether two lines cross. */
function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
  const side = (p: Point, q: Point, r: Point) =>
    (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/** A coarse map of what the wing covers, so whether a place is free is looked up and not worked out each time. */
function coverOf({ width, height, outline, claws }: Room) {
  const columns = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  const covered = new Uint8Array(columns * rows);
  const cover = (column: number, row: number) => {
    if (column >= 0 && row >= 0 && column < columns && row < rows)
      covered[row * columns + column] = 1;
  };
  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) * CELL;
    const cuts: number[] = [];
    outline.forEach((one, i) => {
      const other = outline[(i || outline.length) - 1]!;
      if (one[1] > y !== other[1] > y)
        cuts.push(
          one[0] + ((other[0] - one[0]) * (y - one[1])) / (other[1] - one[1]),
        );
    });
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2)
      for (
        let column = Math.floor(cuts[i]! / CELL);
        column <= cuts[i + 1]! / CELL;
        column++
      )
        cover(column, row);
  }
  for (const [x, y] of [...outline, ...claws])
    cover(Math.floor(x / CELL), Math.floor(y / CELL));
  const coveredAt = (x: number, y: number) =>
    covered[Math.floor(y / CELL) * columns + Math.floor(x / CELL)] === 1;
  return {
    under([x0, y0, x1, y1]: Box): boolean {
      for (let y = y0; y < y1 + CELL; y += CELL)
        for (let x = x0; x < x1 + CELL; x += CELL)
          if (coveredAt(Math.min(x, x1), Math.min(y, y1))) return true;
      return false;
    },
    crossedBy(from: Point, to: Point): boolean {
      const long = far(from, to);
      if (long <= BESIDE) return false;
      for (let along = 9; along <= long; along += CELL)
        if (
          coveredAt(
            mix(from[0], to[0], along / long),
            mix(from[1], to[1], along / long),
          )
        )
          return true;
      return false;
    },
  };
}

/** Every free place for one name, the cheapest first. */
function spotsFor(
  asked: NameAsked,
  room: Room,
  cover: ReturnType<typeof coverOf>,
): Spot[] {
  const { letter, width, height, totals } = room;
  const wide =
    wordsWide(asked.words, letter) +
    (String(asked.count).length * 0.56 + 0.7) * letter;
  const tall = letter * 1.25;
  const spots: Spot[] = [];
  for (const { from, outward, price } of asked.starts) {
    const aside = left(outward);
    /** Far enough out that the name's own box is clear of the glass it starts from. */
    const clear =
      (Math.abs(outward[0]) * wide) / 2 + (Math.abs(outward[1]) * tall) / 2;
    const start = add(from, outward, 5);
    for (let out = 8; out < 250; out += 5)
      for (let over = -240; over <= 240; over += 10) {
        const [x, y] = add(add(from, outward, out + clear), aside, over);
        const box: Box = [
          x - wide / 2,
          y - tall / 2,
          x + wide / 2,
          y + tall / 2,
        ];
        if (box[0] < 14 || box[1] < 8 || box[2] > width - 12) continue;
        if (box[3] > height - 6) continue;
        if (box[0] < totals.width && box[1] < totals.height) continue;
        if (cover.under([box[0] - 4, box[1] - 2, box[2] + 4, box[3] + 2]))
          continue;
        const onFlank = room.flank.some(
          (point) =>
            point[0] > box[0] - 5 &&
            point[1] > box[1] - 6 &&
            point[1] < box[3] + 6,
        );
        const cost = price + out + Math.abs(over) * 0.7 + (onFlank ? 90 : 0);
        const near: Point = [
          clamp(start[0], box[0] + 6, box[2] - 6),
          clamp(start[1], box[1], box[3]),
        ];
        const ways: [Point, number][] = [
          [near, 0],
          [[x, near[1]], 20],
          [[box[2] - 4, near[1]], 45],
          [[box[0] + 4, near[1]], 45],
        ];
        for (const [to, more] of ways)
          if (!cover.crossedBy(start, to))
            spots.push({ cost: cost + more, box, start, to });
      }
  }
  return spots.sort((a, b) => a.cost - b.cost);
}

function clash(one: Spot, other: Spot): boolean {
  const lineOver = (spot: Spot, box: Box) =>
    far(spot.start, spot.to) > BESIDE &&
    shares(12)
      .map((share) => between(spot.start, spot.to, share))
      .some(
        ([x, y]) =>
          x > box[0] - 4 && x < box[2] + 4 && y > box[1] - 2 && y < box[3] + 2,
      );
  const [x0, y0, x1, y1] = one.box;
  return (
    touches([x0 - 10, y0 - 3, x1 + 10, y1 + 3], other.box) ||
    crosses(one.start, one.to, other.start, other.to) ||
    lineOver(one, other.box) ||
    lineOver(other, one.box)
  );
}

type Waiting = { name: NameAsked; spots: Spot[] };
type Laid = [NameAsked, Spot];

/** Lays the names in the order that leaves the fewest out and moves them least; one that finds no room goes first the next time. */
function lay(waiting: readonly Waiting[]): Laid[] {
  const orders = [
    (a: Waiting, b: Waiting) => a.name.span - b.name.span,
    (a: Waiting, b: Waiting) => a.name.at - b.name.at,
    (a: Waiting, b: Waiting) => b.name.at - a.name.at,
  ];
  let best: Laid[] = [];
  let least = Infinity;
  let queue: Waiting[] = [];
  for (let round = 0; round < 40; round++) {
    if (round > orders.length && best.length === waiting.length) break;
    if (round < orders.length) queue = [...waiting].sort(orders[round]);
    const laid: Laid[] = [];
    const out: Waiting[] = [];
    let cost = 0;
    for (const one of queue) {
      const spot = one.spots.find(
        (spot) => !laid.some(([, other]) => clash(spot, other)),
      );
      if (spot) laid.push([one.name, spot]);
      else out.push(one);
      cost += spot ? spot.cost : LEFT_OUT;
    }
    if (cost < least) [best, least] = [laid, cost];
    queue = [...out, ...queue.filter((one) => !out.includes(one))];
  }
  return best;
}

/** A folder's own name, without the folders it is in: what a name with no room for all of it says. */
const shorter = (words: string): string => words.replace(/^.*\/(?=.)/, "…/");

export function placeNames(
  asked: readonly NameAsked[],
  room: Room,
): PlacedName[] {
  const cover = coverOf(room);
  const waits = (name: NameAsked): Waiting => ({
    name,
    spots: spotsFor(name, room, cover),
  });
  const waiting = asked.map(waits);
  let laid = lay(waiting);
  if (laid.length < asked.length) {
    const placed = new Set(laid.map(([name]) => name.group));
    laid = lay(
      waiting.map((one) =>
        placed.has(one.name.group)
          ? one
          : waits({ ...one.name, words: shorter(one.name.words) }),
      ),
    );
  }
  return laid.map(([{ group, words, count }, { box, start, to }]) => ({
    group,
    words,
    count,
    x: (box[0] + box[2]) / 2,
    y: (box[1] + box[3]) / 2 + room.letter * 0.35,
    box,
    leader: far(start, to) > BESIDE ? pathOf([start, to], false) : "",
  }));
}
