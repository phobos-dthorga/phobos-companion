import {
  at,
  clamp,
  mix,
  n1,
  pathOf,
  scattered,
  smooth,
  type Point,
} from "../shell/drawing";
import { drawEgg, EGG_SHAPE, type Egg } from "./clutchEgg";
import type { Look } from "./clutchLooks";
import { blade, motherOf, type Mother } from "./clutchMother";

/**
 * A page of versions as a clutch of eggs in a cavern (0.241.0): each version an egg, larger with more entries, newest first; the
 * next page's and the last page's as nests further back at the sides. Where everything stands, with no screen.
 */
export type ClutchVersion = {
  version: string;
  /** What the words under it say, so the picture leaves room for them. */
  name: string;
  facts: string;
  /** Its entries' sections, in order. */
  sections: readonly string[];
  /** Tests that still wait on it. */
  waiting: number;
  /** Entries not yet in a version. */
  hatching: boolean;
};

export type Box = { x: number; y: number; width: number; height: number };

export type Lying = {
  version: ClutchVersion;
  egg: Egg;
  /** The egg's own corner, and how it leans, about its foot. */
  x: number;
  y: number;
  lean: number;
};

export type Laid = Lying & {
  /** What a person presses: the egg with its words. */
  press: Box;
  /** Where its words begin, inside what is pressed. */
  words: number;
  lantern: { x: number; y: number; scale: number } | null;
};

export type FarNest = {
  press: Box;
  words: number;
  eggs: Lying[];
  rock: string;
  lip: string;
  straw: string;
  dark: string;
};

export type Straw = { deep: string; mid: string; bright: string };

export type Clutch = {
  width: number;
  height: number;
  /** How large the versions' own numbers are, in the page's own unit of text. */
  nameRem: number;
  /** How much of the top is scenery only, which a plain version leaves out. */
  above: number;
  floor: number;
  front: number;
  unit: number;
  eggs: Laid[];
  newer: FarNest | null;
  older: FarNest | null;
  mother: Mother;
  middle: number;
  /** Half the nest's own width. */
  half: number;
  bed: Straw;
  rims: Straw[];
  /** Wisps of the mother's own mane that line the nest. */
  tufts: { d: string; kind: "far" | "gold" | "leaf" }[];
  roofs: string[];
  teeth: string;
  ground: string;
  groundLip: string;
  crystals: { faces: [string, string, string]; x: number; y: number }[];
  motes: { x: number; y: number; r: number; faint: number }[];
};

export type ClutchWish = {
  versions: readonly ClutchVersion[];
  /** The versions one page on and one page back; empty where there is no such page. */
  older: readonly ClutchVersion[];
  newer: readonly ClutchVersion[];
  looks: ReadonlyMap<string, Look>;
  width: number;
  /** How large the person's text is, 1 for the usual. */
  letters?: number;
};

/** How deep an egg lies in the straw, in the picture's own unit. */
const SUNK = 13;
/** Narrower than this, the eggs stand in rows of three. */
export const TWO_ROWS_BELOW = 620;
/** Narrower than this, the nests further back are left to the page buttons beneath. */
export const SIDES_FROM = 760;
/** How wide a letter is for its size, near enough to leave room by: a little more than the display face's own. */
function letterWide(letter: string): number {
  if (/[.,:;'|!ijl ]/.test(letter)) return 0.31;
  if (/[A-Z@%&mw]/.test(letter)) return 0.84;
  // Chinese, Japanese and Korean letters, and small pictures, are about as wide as they are tall.
  if (
    /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]|\p{Extended_Pictographic}/u.test(
      letter,
    )
  )
    return 1.05;
  return /[0-9]/.test(letter) ? 0.63 : 0.54;
}

const wordWide = (word: string): number =>
  [...word].reduce((sum, one) => sum + letterWide(one), 0);

/** Where a line may break: a browser breaks one after a hyphen too. */
const BREAKS = /\s+|(?<=-)/;
/** How large a version's number may be, largest first. */
const NAME_SIZES = [24, 20, 17, 15];

/** How many lines words of this size take in this much room: a word goes whole to the next line where it can. */
export function linesOf(words: string, size: number, room: number): number {
  const gap = letterWide(" ") * size;
  let [lines, at] = [1, 0];
  for (const word of words.split(BREAKS)) {
    const wide = wordWide(word) * size;
    if (at > 0 && at + gap + wide > room) [lines, at] = [lines + 1, 0];
    // A word longer than a line is broken over as many as it needs.
    const over = Math.max(0, Math.ceil(wide / Math.max(20, room)) - 1);
    lines += over;
    at += (at > 0 ? gap : 0) + (over > 0 ? wide - over * room : wide);
  }
  return lines;
}

/** How large an egg is for its entries: gently, so one with a single entry is still an egg. */
export const sizeOf = (entries: number): number =>
  0.78 + 0.22 * smooth(0, 13, entries);

function strawOf(
  words: string,
  [from, to]: [number, number],
  count: number,
  level: (x: number) => number,
  deep: number,
  unit: number,
): Straw {
  const random = scattered(words);
  const found: Straw = { deep: "", mid: "", bright: "" };
  for (let i = 0; i < count; i++) {
    const x = mix(from, to, random());
    const long = mix(44, 128, random()) * unit;
    const down = random();
    const y = level(x) + down * deep;
    const tilt = (random() - 0.5) * 26 * unit;
    const bend = (random() - 0.5) * 18 * unit;
    const one = blade(
      [
        [x - long / 2, y - tilt / 2],
        [x, y + bend],
        [x + long / 2, y + tilt / 2],
      ],
      mix(0.9, 2.1, random()) * unit,
    );
    const luck = random() + down * 0.35;
    found[luck < 0.42 ? "bright" : luck < 0.86 ? "mid" : "deep"] += one;
  }
  return found;
}

function roofOf(
  words: string,
  width: number,
  deep: number,
  clear: (x: number) => number,
): string {
  const random = scattered(words);
  let x = -20;
  let d = `M-20 -5L-20 ${n1(deep * 0.6)}`;
  while (x < width + 20) {
    const wide = 24 + random() * 86;
    const lip = deep * (0.3 + random() * 0.4);
    const long = Math.min(
      deep * (0.4 + random() * random() * 2.6),
      Math.max(6, clear(x + wide / 2) - lip),
    );
    d += `Q${n1(x + wide * 0.42)} ${n1(lip)} ${n1(x + wide * 0.5)} ${n1(lip + long)}Q${n1(x + wide * 0.58)} ${n1(lip)} ${n1(x + wide)} ${n1(deep * (0.35 + random() * 0.45))}`;
    x += wide;
  }
  return `${d}L${n1(x)} -5Z`;
}

function crystalsOf(
  words: string,
  [from, to]: [number, number],
  floor: number,
  unit: number,
  /** How tall they may be, of 100. */
  high: number,
): Clutch["crystals"] {
  const random = scattered(words);
  const room = to - from;
  if (room < 26 || high < 34) return [];
  const count = Math.min(9, Math.round(room / (24 * unit)) + 2);
  const most = unit * high;
  return Array.from({ length: count }, (_, i) => {
    const share = (i + 0.5) / count;
    const x = mix(from + 10, to - 10, share);
    const tall =
      most * (0.26 + 0.74 * Math.sin(Math.PI * share) * mix(0.5, 1, random()));
    const wide = tall * mix(0.13, 0.19, random());
    const lean = (share - 0.5) * tall * 0.7 + (random() - 0.5) * 8;
    const y = floor + random() * 12 * unit;
    const top = (part: number, high: number): Point => [
      x + lean * high + part * wide,
      y - tall * high,
    ];
    return {
      x: x + lean * 0.5,
      y: y - tall * 0.5,
      faces: [
        pathOf([
          [x - wide, y],
          [x - wide * 0.2, y],
          top(-0.2, 0.8),
          top(0.1, 1),
          top(-1, 0.76),
        ]),
        pathOf([
          [x - wide * 0.2, y],
          [x + wide, y],
          top(1, 0.7),
          top(0.1, 1),
          top(-0.2, 0.8),
        ]),
        pathOf([top(-1, 0.76), top(0.1, 1), top(-0.2, 0.8)]),
      ],
    };
  });
}

function farNest(
  versions: readonly ClutchVersion[],
  side: "newer" | "older",
  box: { x: number; width: number; floor: number },
  looks: ClutchWish["looks"],
  letters: number,
  unit: number,
): FarNest | null {
  if (versions.length === 0) return null;
  const { x, width, floor } = box;
  const middle = x + width / 2;
  // A small heap: as many in front as make each row behind one fewer.
  let front = 1;
  while ((front * (front + 1)) / 2 < versions.length) front++;
  const rowOf = (i: number) => {
    let row = 0;
    let first = 0;
    while (i >= first + front - row) first += front - row++;
    return {
      row,
      place: i - first,
      count: Math.min(front - row, versions.length - first),
    };
  };
  const most = Math.min(
    (width - 12) / ((front - 1) * 0.92 + 1.06) / EGG_SHAPE,
    width * 0.5,
  );
  const eggs = versions.map((version, i): Lying => {
    const { row, place, count } = rowOf(i);
    const at = place - (count - 1) / 2;
    const egg = drawEgg({
      version: version.version,
      sections: version.sections,
      looks,
      height: most * sizeOf(version.sections.length),
      hatching: version.hatching,
      rows: 6,
      sunk: row === 0 ? 8 : 0,
    });
    return {
      version,
      egg,
      x: middle + at * most * EGG_SHAPE * 0.92 - egg.width / 2,
      y: floor + 3 - row * most * 0.44 - egg.height,
      lean: at * 3,
    };
  });
  // The ones behind are drawn first.
  eggs.sort((a, b) => a.y + a.egg.height - (b.y + b.egg.height));
  const random = scattered(side);
  const rough = (y: number, much: number, from: number, to: number) =>
    Array.from({ length: 9 }, (_, i): Point => [
      mix(from, to, i / 8),
      y + (random() - 0.5) * much,
    ]);
  // A ledge of the cavern's own wall: it reaches from the nest to the edge of the picture, and back down to it.
  const wall = side === "newer" ? x - 6 : x + width + 6;
  const over = side === "newer" ? x + width - 2 : x + 2;
  const lip = rough(floor + 4, 7, wall, over);
  const under = (share: number, down: number): Point => [
    mix(over, wall, share),
    floor + down * letters,
  ];
  const straw = strawOf(
    side,
    [x + width * 0.14, x + width * 0.86],
    Math.round(width / 3.4),
    () => floor - 4,
    9 * unit + 4,
    Math.max(0.42, width / 330),
  );
  const top = Math.max(0, Math.min(...eggs.map((one) => one.y)) - 10);
  const words = floor + 20 - top;
  return {
    press: { x, y: top, width, height: words + 74 * letters },
    words,
    eggs,
    rock: pathOf([
      ...lip,
      under(0.03, 30),
      under(0.1, 62),
      under(0.24, 88),
      under(0.42, 104),
      under(0.55, 128),
      under(0.74, 142),
      under(0.86, 172),
      under(1, 190),
    ]),
    lip: pathOf(lip, false),
    straw: straw.bright + straw.mid,
    dark: straw.deep,
  };
}

/** Where everything stands, for this much width. */
export function drawClutch({
  versions,
  older,
  newer,
  looks,
  width: asked,
  letters = 1,
}: ClutchWish): Clutch {
  const width = Math.max(320, asked);
  // Larger words need as much more room.
  const inRow = width < TWO_ROWS_BELOW * letters ? 3 : 6;
  const hasSides =
    width >= SIDES_FROM * letters && (older.length > 0 || newer.length > 0);
  const side = hasSides ? clamp(width * 0.11, 92, 216) : 0;
  const pad = width < 1000 ? 6 : 14;
  const most = Math.max(1, Math.min(inRow, versions.length));
  const cap = clamp(110 + width * 0.105, 140, 300);
  /** Beside the eggs there is room for the mother's own back and neck. */
  const beside = side > 0 ? clamp(width * 0.05, 36, 88) : 0;
  const slot = Math.min(
    (width - 2 * (side + pad + beside)) / most,
    cap * EGG_SHAPE * (most < 3 ? 1.5 : 1.16),
  );
  const tallest = Math.min(cap, (slot * 0.93) / EGG_SHAPE);
  const floor = Math.max(tallest / 0.575, width < TWO_ROWS_BELOW ? 236 : 292);
  const unit = floor / 400;

  // As large as keeps a number in one piece: a version broken over two lines reads as two.
  const longest = (size: number) =>
    Math.max(
      0,
      ...versions.flatMap((one) =>
        one.name.split(BREAKS).map((word) => wordWide(word) * size * letters),
      ),
    );
  const nameSize =
    letters *
    (NAME_SIZES.find(
      (size) => size <= slot / letters / 5.6 && longest(size) <= slot - 8,
    ) ?? NAME_SIZES.at(-1)!);
  const rows = Math.max(1, Math.ceil(versions.length / inRow));
  /** How much room the words of each row take under it. */
  const wordsTall = Array.from({ length: rows }, (_, row) =>
    Math.max(
      40,
      ...versions
        .slice(row * inRow, (row + 1) * inRow)
        .map(
          (one) =>
            linesOf(one.name, nameSize, slot - 6) * nameSize * 1.2 +
            linesOf(one.facts, 13 * letters, slot - 6) * 13 * letters * 1.4 +
            6,
        ),
    ),
  );
  const rim = Math.max(26, 44 * unit);
  const rowStep = rim * 0.6 + wordsTall[0]! + tallest * 1.02 + 6;
  const front = floor + (rows - 1) * rowStep;
  const height = Math.ceil(front + rim + wordsTall[rows - 1]! + 14);
  const middle = width / 2;
  const half = (most * slot) / 2;

  /** The nest is a bowl: its middle is nearest, and lowest. */
  const dip = (x: number) =>
    9 * unit * (1 - Math.pow(clamp((x - middle) / (half || 1), -1, 1), 2));

  const eggs = versions.map((version, i): Laid => {
    const row = Math.floor(i / inRow);
    const here = Math.min(inRow, versions.length - row * inRow);
    const x = middle + (i - row * inRow - (here - 1) / 2) * slot;
    const isFront = row === rows - 1;
    const ground = floor + row * rowStep + dip(x);
    const egg = drawEgg({
      version: version.version,
      sections: version.sections,
      looks,
      height: tallest * sizeOf(version.sections.length),
      hatching: version.hatching,
      sunk: SUNK * unit,
    });
    const random = scattered(`${version.version} lean`);
    const y = ground - egg.height;
    const top = floor + row * rowStep - tallest;
    const words = floor + row * rowStep + (isFront ? rim : rim * 0.6) - top;
    const scale = clamp(slot / 170, 0.85, 1.35);
    return {
      version,
      egg,
      x: x - egg.width / 2,
      y,
      lean: (random() - 0.5) * 7,
      press: {
        x: x - slot / 2,
        y: top,
        width: slot,
        height: words + wordsTall[row]!,
      },
      words,
      lantern:
        version.waiting > 0
          ? {
              x: clamp(
                x + egg.width * 0.3,
                x - slot / 2,
                x + slot / 2 - 40 * scale,
              ),
              y: ground - 40 * scale,
              scale,
            }
          : null,
    };
  });

  const reach = Math.min(
    width / 2 - (hasSides ? side + 0.085 * floor : -0.02 * floor),
    Math.max(half + 0.17 * floor, 0.98 * floor),
  );
  const [left, right] = [middle - reach, middle + reach];
  const last = eggs.at(-1);
  const mother = motherOf({
    left,
    right,
    floor,
    front,
    end: width - side,
    clear: width - side - (last ? last.x + last.egg.width : 0),
  });

  const nestHalf = Math.min(half + 12 * unit, middle - 2);
  const rims = Array.from({ length: rows }, (_, row) =>
    strawOf(
      `rim ${row}`,
      [middle - nestHalf + 16 * unit, middle + nestHalf - 16 * unit],
      Math.round((nestHalf * 2) / (row === rows - 1 ? 2.2 * unit + 1.2 : 3)),
      (x) => floor + row * rowStep + dip(x) - 5 * unit,
      (row === rows - 1 ? 19 : 8) * unit,
      Math.max(0.5, unit),
    ),
  );
  const random = scattered("clutch");
  const tufts = Array.from({ length: Math.round(nestHalf / 22) }, (_, i) => {
    const x = mix(middle - nestHalf * 0.94, middle + nestHalf * 0.94, random());
    const y = front + dip(x) + (random() * 12 - 2) * unit;
    const way = random() < 0.5 ? -1 : 1;
    const long = mix(16, 32, random()) * unit;
    const hairs = Array.from({ length: 5 }, (_, k) => {
      const reach = long * mix(0.6, 1.1, random());
      const up = mix(0.25, 1, k / 4);
      return blade(
        [
          [x, y],
          [x + way * reach * 0.45, y - reach * 0.5 * up],
          [x + way * reach, y - reach * up * 0.62],
        ],
        1.7 * unit,
      );
    });
    return {
      kind:
        i % 5 === 1
          ? ("gold" as const)
          : i % 5 === 3
            ? ("leaf" as const)
            : ("far" as const),
      d: hairs.join(""),
    };
  });

  const farAt = floor * (width > 1500 ? 0.66 : 0.7);
  const farBox = (x: number) => ({ x, width: side, floor: farAt });
  const newerNest = hasSides
    ? farNest(newer, "newer", farBox(4), looks, letters, unit)
    : null;
  const olderNest = hasSides
    ? farNest(older, "older", farBox(width - side - 4), looks, letters, unit)
    : null;
  const isOver = (x: number) =>
    hasSides && (x < side + 10 || x > width - side - 10)
      ? farAt - side * 0.95
      : x > left && x < right
        ? floor * 0.1
        : floor * 0.6;
  const groundAt = front + 16 * unit;
  const edge = Array.from(
    { length: Math.ceil(width / 46) + 1 },
    (_, i): Point => [
      (i * width) / Math.ceil(width / 46),
      groundAt + (random() - 0.5) * 9 * unit,
    ],
  );
  /** Under a nest further back they stay below its words. */
  const crystalsHigh = (nest: boolean) =>
    hasSides && nest
      ? clamp((groundAt - farAt - 24 - 66 * letters) / unit, 0, 100)
      : 100;
  const spikes = scattered("teeth");
  let teeth = "";
  for (const [from, to] of [
    [0, left + 6],
    [right - 6, width],
  ] as const)
    for (let x = from - 10; x < to;) {
      const wide = mix(18, 52, spikes()) * unit + 6;
      const tall = mix(26, 118, spikes() * spikes()) * unit;
      teeth += `M${n1(x)} ${n1(groundAt + 8)}Q${n1(x + wide * 0.44)} ${n1(groundAt - 4)} ${n1(x + wide * 0.5)} ${n1(groundAt - tall)}Q${n1(x + wide * 0.58)} ${n1(groundAt - 4)} ${n1(x + wide)} ${n1(groundAt + 8)}Z`;
      x += wide * 0.8;
    }

  return {
    width,
    height,
    nameRem: nameSize / letters / 16,
    above: Math.max(
      0,
      Math.min(
        floor - tallest - 14,
        ...[newerNest, olderNest].map((nest) => nest?.press.y ?? Infinity),
      ),
    ),
    floor,
    front,
    unit,
    eggs,
    newer: newerNest,
    older: olderNest,
    mother,
    middle,
    half: nestHalf,
    bed: strawOf(
      "bed",
      [middle - nestHalf + 12 * unit, middle + nestHalf - 12 * unit],
      Math.round((nestHalf * 2) / 7),
      (x) => floor + dip(x) - 24 * unit,
      20 * unit,
      unit,
    ),
    rims,
    tufts,
    roofs: [
      roofOf("far roof", width, floor * 0.17, (x) => isOver(x) * 1.3),
      roofOf("near roof", width, floor * 0.08, isOver),
    ],
    teeth,
    ground: pathOf([...edge, [width, height + 2], [0, height + 2]]),
    groundLip: pathOf(edge, false),
    crystals: [
      ...crystalsOf(
        "left",
        [4, Math.min(left - 4, 190 * unit)],
        groundAt,
        unit,
        crystalsHigh(newer.length > 0),
      ),
      ...crystalsOf(
        "right",
        [Math.max(right + 4, width - 190 * unit), width - 4],
        groundAt,
        unit,
        crystalsHigh(older.length > 0),
      ),
    ],
    motes: Array.from({ length: Math.round(width / 40) }, () => ({
      x: random() * width,
      y: mix(0.04, 0.9, random()) * floor,
      r: 0.6 + random() * random() * 1.9,
      faint: 0.2 + random() * 0.6,
    })),
  };
}
