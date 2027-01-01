import { n1 } from "../shell/drawing";
import { isKnownKind } from "./presentation";

/**
 * Every kind of fact as a small picture (0.242.0), as the chart, a day's own water, the lists and the key draw it: about its own middle,
 * sixteen from middle to edge. Each has a shape of its own, so no meaning rests on colour alone, and the words beside it say what it
 * is. What each piece is made of is a word here and a role of the theme on the page: `ink` is the kind's own colour.
 */
export type Made = "ink" | "pale" | "gold" | "wood" | "night" | "beam";
export interface Shape {
  as: Made;
  d: string;
  /** Drawn as a line this thick rather than filled. */
  line?: number;
}

const HULL =
  "M-12 5.5L12.5 4.5C11 10 7.5 12.5 3.5 12.5H-5C-9 12.5 -11 9.5 -12 5.5Z";
const boat = (sails: Made, flag: Made): Shape[] => [
  { as: "wood", d: HULL },
  { as: "gold", d: "M-11.4 7.6L12 6.7", line: 1.2 },
  { as: "wood", d: "M-0.4 5V-15", line: 1.6 },
  {
    as: sails,
    d: "M1.2 -13C8.5 -10.5 12.8 -3.5 12 3H1.2C3.4 -2 3.4 -8 1.2 -13Z",
  },
  {
    as: "pale",
    d: "M-1.8 -11C-7.5 -7 -10.6 -2 -11 3.4H-1.8C-0.6 -1.4 -0.6 -6.4 -1.8 -11Z",
  },
  {
    as: "night",
    d: "M3.4 -5.6C6.6 -5 9.4 -4.4 11 -4M3.4 -0.8L12 -0.4",
    line: 0.9,
  },
  { as: flag, d: "M-0.4 -15.6L7 -14L-0.4 -12.2Z" },
];
/** The same boat turned about, for one that sails back up its river. */
const turned = (shapes: Shape[]): Shape[] =>
  shapes.map((shape) => ({
    ...shape,
    d: shape.d.replace(
      /([MLHVCSQ])([^A-Za-z]*)/g,
      (_, letter: string, rest: string) =>
        letter === "V"
          ? letter + rest
          : letter +
            rest
              .trim()
              .split(/[ ,]+/)
              .map((one, i) =>
                letter === "H" || i % 2 === 0 ? String(-Number(one)) : one,
              )
              .join(" "),
    ),
  }));

const KINDS: Record<string, Shape[]> = {
  // A small sailing boat, with the wind behind it.
  installed: boat("ink", "gold"),
  // A boat with its bow upstream, and the way it turned.
  "went-back": [
    ...turned(boat("ink", "pale")),
    { as: "pale", d: "M14.5 13.6H5M7.6 11.2L4.6 13.6L7.6 16", line: 1.5 },
  ],
  // A lighthouse, lit.
  "version-released": [
    { as: "beam", d: "M3 -9.4L16 -14.5V-3.5ZM-3 -9.4L-16 -14.5V-3.5Z" },
    { as: "night", d: "M-12 14.5C-9 9.5 9 9.5 12 14.5Z" },
    { as: "pale", d: "M-5 12L-3.2 -6H3.2L5 12Z" },
    {
      as: "ink",
      d: "M-4.6 8L-4.1 3H4.1L4.6 8ZM-3.8 -0.4L-3.4 -4.2H3.4L3.8 -0.4Z",
    },
    { as: "gold", d: "M-3 -12.4H3V-6.8H-3Z" },
    { as: "ink", d: "M-4.4 -12L0 -16L4.4 -12ZM-4.6 -7H4.6V-5.4H-4.6Z" },
  ],
  // A wave with its crest curling over, and a glint on it.
  "version-written": [
    {
      as: "ink",
      d: "M-15 10C-11.5 3 -7 -8 3 -9.5C10 -10.4 14.4 -6 13.6 -1.6C13 2 8.4 2.8 7 0C6.2 -1.8 7.4 -3.4 9 -3C8 -6 3 -5.4 1.4 -0.4C0 4.4 4 8.6 15.5 10Z",
    },
    {
      as: "pale",
      d: "M-11.4 8.4C-7.6 0.6 -3.4 -6.4 4 -7.4M-6.6 9.4C-4.8 4.6 -3 0.8 -0.6 -1.6M-15 13H-7C-5.6 11.6 -3.4 11.6 -2 13H5C6.4 11.6 8.6 11.6 10 13H15",
      line: 1.4,
    },
    {
      as: "pale",
      d: "M-9 -14.6C-8.6 -11.4 -8 -10.8 -4.8 -10.4C-8 -10 -8.6 -9.4 -9 -6.2C-9.4 -9.4 -10 -10 -13.2 -10.4C-10 -10.8 -9.4 -11.4 -9 -14.6Z",
    },
  ],
  // A spring rising between stones.
  "product-started": [
    {
      as: "pale",
      d: "M0 9V-10M-1 9C-1 -5 -9 -7 -10.4 2M1 9C1 -5 9 -7 10.4 2M-0.6 9C-0.6 -8 -5 -12 -7 -6M0.6 9C0.6 -8 5 -12 7 -6",
      line: 1.7,
    },
    {
      as: "ink",
      d: "M0 -15.6C1.8 -12.6 2 -10.8 0 -10.4C-2 -10.8 -1.8 -12.6 0 -15.6ZM-12 3.6C-10.6 6 -10.6 7.4 -12 7.8C-13.4 7.4 -13.4 6 -12 3.6ZM12 3.6C13.4 6 13.4 7.4 12 7.8C10.6 7.4 10.6 6 12 3.6Z",
    },
    {
      as: "wood",
      d: "M-13 14C-12.6 8.6 -4.6 7.6 -3.4 14ZM3.4 14C4.6 7.6 12.6 8.6 13 14ZM-4 14.4C-3 10.4 3 10.4 4 14.4Z",
    },
  ],
  // Water turning in on itself: this river ends.
  "product-ended": [
    {
      as: "ink",
      d: "M14 -1C14 8 6 12.6 -3 11.6C-12 10.6 -15.4 3 -13 -3C-10.6 -9 -2 -11 4 -9",
      line: 2.6,
    },
    {
      as: "pale",
      d: "M9 -5C12 0 8.6 7.4 0 7.4C-7.4 7.4 -10 2.4 -8.4 -1.6C-6.6 -5.4 0 -6.4 3.6 -4C6.6 -1.6 5 3.4 0.4 3.6C-3.6 3.6 -4.6 0.6 -3 -0.8C-2 -1.6 -0.4 -1.2 0 -0.2",
      line: 2.1,
    },
  ],
  // A post with two boards, one each way.
  "product-renamed": [
    { as: "wood", d: "M-1.6 -15H1.6V15H-1.6Z" },
    { as: "pale", d: "M-4 -12.5H9.5L13.6 -8.2L9.5 -4H-4Z" },
    { as: "ink", d: "M4 -2H-9.5L-13.6 2.2L-9.5 6.5H4Z" },
    { as: "night", d: "M-1 -8.2H8M1 2.2H-8", line: 1.2 },
  ],
  // A wreck, its mast broken.
  "version-removed": [
    { as: "wood", d: "M-12.4 11.6L-9 -1.4L-5.6 1.4L11 5L9.6 11.6Z" },
    { as: "pale", d: "M-1 3L3 -8L9 -12.6", line: 1.8 },
    { as: "ink", d: "M2.6 -7.4L12 -5L9.4 0L6.6 -1L5.4 2L1.4 -0.6Z" },
    {
      as: "night",
      d: "M-8 3.6L8.6 7.6M-3.4 6.6L-1 11.4M4 8.4L5.6 11.4",
      line: 1.2,
    },
    {
      as: "pale",
      d: "M-15 13C-12.4 11.4 -10 11.4 -7.5 13S-2.5 14.6 0 13S5 11.4 7.5 13S12.4 14.6 15 13",
      line: 1.5,
    },
  ],
  // A bare rock where something was.
  "entries-removed": [
    { as: "wood", d: "M-12 9.6L-8.6 -0.4L-3 -6.6L4 -5L10 2L12.4 9.6Z" },
    { as: "ink", d: "M-3 -6.6L4 -5L10 2L4 1.4L-1 -1Z" },
    { as: "night", d: "M-1 -1L-3.4 9M4 1.4L5.6 9", line: 1.1 },
    {
      as: "pale",
      d: "M-15 12C-12.4 10.4 -10 10.4 -7.5 12S-2.5 13.6 0 12S5 10.4 7.5 12S12.4 13.6 15 12",
      line: 1.6,
    },
  ],
  // A quill.
  "entries-reworded": [
    {
      as: "ink",
      d: "M13 -14.6C2 -14 -7.6 -6 -8.6 5.6L-5.4 6C5.6 5 13.4 -4 13 -14.6Z",
    },
    { as: "pale", d: "M10.6 -12.4C2 -8 -5.6 0.6 -11.6 14.6", line: 1.7 },
    { as: "night", d: "M8.6 -4.6L3.6 -6.4M5 0L0 -2M0.6 3.6L-3.4 2", line: 1.1 },
  ],
  // A water lily.
  "entries-added": [
    {
      as: "wood",
      d: "M-14.6 9.4C-14 5 -6 4 0 4S14 5 14.6 9.4C13 13 6 14 0 14S-13 13 -14.6 9.4Z",
    },
    {
      as: "pale",
      d: "M-11 5C-14 0 -13.6 -3 -13 -5C-8 -4 -4.6 0 -3 7ZM11 5C14 0 13.6 -3 13 -5C8 -4 4.6 0 3 7Z",
    },
    {
      as: "ink",
      d: "M-6 7C-10 0 -8.6 -6 -7 -9C-2 -6 0 0 0 8ZM6 7C10 0 8.6 -6 7 -9C2 -6 0 0 0 8Z",
    },
    { as: "pale", d: "M0 8.6C-5 2 -4 -7 0 -12.4C4 -7 5 2 0 8.6Z" },
    { as: "gold", d: "M-2 6.6C-2.6 3 -1 0 0 -1.4C1 0 2.6 3 2 6.6Z" },
  ],
  // A flag flying.
  "setting-added": [
    { as: "wood", d: "M-8.6 -15H-6.4V14H-8.6Z" },
    {
      as: "ink",
      d: "M-6.4 -14C-1 -17.4 4 -10 13.6 -13L10 -7.6L13.6 -2C4 0.6 -1 -6 -6.4 -3Z",
    },
    { as: "pale", d: "M-5 -8.6C-0.6 -11.4 4 -5 10.6 -7.4", line: 1.4 },
    { as: "gold", d: "M-7.5 -17.4A1.8 1.8 0 1 1 -7.6 -17.4Z" },
    { as: "pale", d: "M-13.4 14C-11 12 -4 12 -1.6 14Z" },
  ],
  // The same pole with its flag struck.
  "setting-removed": [
    { as: "wood", d: "M-8.6 -15H-6.4V14H-8.6Z" },
    { as: "ink", d: "M-6 -1C-3 0 -1 3 -1.6 7L1.6 14H-5.8Z" },
    {
      as: "pale",
      d: "M-3 -13H1M4.6 -13H8.6M12 -12V-8M12 -5H8M4.4 -5H0.4",
      line: 1.4,
    },
    { as: "pale", d: "M-13.4 14C-11 12 -4 12 -1.6 14Z" },
  ],
  // A ship's wheel, put over.
  "setting-default": [
    {
      as: "wood",
      d: "M0 -15V15M-15 0H15M-10.6 -10.6L10.6 10.6M10.6 -10.6L-10.6 10.6",
      line: 2.4,
    },
    { as: "ink", d: "M0 -9.4A9.4 9.4 0 1 1 -0.1 -9.4Z", line: 3 },
    { as: "pale", d: "M0 -3.6A3.6 3.6 0 1 1 -0.1 -3.6Z" },
  ],
  // A chest.
  "backed-up": [
    {
      as: "wood",
      d: "M-12.5 -1C-12.5 -11 12.5 -11 12.5 -1ZM-12.5 0.6H12.5V11.6H-12.5Z",
    },
    { as: "ink", d: "M-8.6 -7V11.6M8.6 -7V11.6M-12.5 -0.2H12.5", line: 2.2 },
    { as: "gold", d: "M-2.6 -2.6H2.6V4H-2.6Z" },
  ],
  // An anchor: held fast elsewhere too.
  "safe-copies": [
    {
      as: "ink",
      d: "M0 -8V12M-6.4 -5H6.4M-12 3.4C-11 10 -6 12.6 0 12.6S11 10 12 3.4",
      line: 2.8,
    },
    { as: "ink", d: "M0 -8.6A3.2 3.2 0 1 1 0.1 -8.6Z", line: 2.2 },
    {
      as: "pale",
      d: "M-14.6 5.6L-12.4 -0.4L-8.6 4.8ZM14.6 5.6L12.4 -0.4L8.6 4.8Z",
    },
  ],
  // A barrel.
  "backups-packed": [
    {
      as: "wood",
      d: "M-7.6 -12.6H7.6C11.4 -5 11.4 5 7.6 12.6H-7.6C-11.4 5 -11.4 -5 -7.6 -12.6Z",
    },
    {
      as: "ink",
      d: "M-9.4 -7.4H9.4M-10.2 -2.6H10.2M-10.2 3.4H10.2M-9.4 8.2H9.4",
      line: 1.9,
    },
    { as: "gold", d: "M0 -1.4A1.9 1.9 0 1 1 -0.1 -1.4Z" },
  ],
  // Two crates, one of them only its outline.
  "duplicates-removed": [
    {
      as: "pale",
      d: "M-1 -12.4H2.4M5.4 -12.4H9M12.6 -11V-7.6M12.6 -4.4V-1M-2.6 -10V-6",
      line: 1.7,
    },
    { as: "wood", d: "M-12.6 -3.4H6V12.6H-12.6Z" },
    { as: "ink", d: "M-12.6 -3.4H6V12.6H-12.6ZM-12.6 -3.4L6 12.6", line: 1.9 },
  ],
  // An anvil and a hammer.
  built: [
    {
      as: "ink",
      d: "M-14 -2H13C12 2.6 8.4 4.4 4 4.8V8.4H9V12.6H-8V8.4H-3V4.8C-8.6 4.4 -12.6 2.4 -14 -2Z",
    },
    { as: "wood", d: "M-1.4 -5.4L9 -15.4L11 -13.4L0.8 -3.4Z" },
    { as: "pale", d: "M4 -16.6L13.4 -7.6L9.6 -5.6L2 -13Z" },
  ],
  // A tile of a pattern.
  encoded: [
    { as: "wood", d: "M0 -14L14 0L0 14L-14 0Z" },
    {
      as: "ink",
      d: "M0 -11.4L5.6 -5.8L0 -0.2L-5.6 -5.8ZM0 0.2L5.6 5.8L0 11.4L-5.6 5.8Z",
    },
    {
      as: "pale",
      d: "M-5.8 -5.4L-0.4 0L-5.8 5.4L-11.2 0ZM5.8 -5.4L11.2 0L5.8 5.4L0.4 0Z",
    },
  ],
  // A scroll with its list.
  "mod-list-change": [
    { as: "pale", d: "M-8 -12H8.6V8.6H-8Z" },
    { as: "ink", d: "M-10.6 -14.4H11.4V-10H-10.6ZM-11.4 7.4H10.6V12.4H-11.4Z" },
    { as: "night", d: "M-4.6 -6.4H5.4M-4.6 -2.4H5.4M-4.6 1.6H2", line: 1.5 },
  ],
  // An hourglass.
  "perf-recorded": [
    {
      as: "pale",
      d: "M-7 -11H7C7 -4.4 2.4 -2 1.4 0C2.4 2 7 4.4 7 11H-7C-7 4.4 -2.4 2 -1.4 0C-2.4 -2 -7 -4.4 -7 -11Z",
    },
    {
      as: "gold",
      d: "M-5 -6H5C4 -3.4 1.6 -2 0 -0.4C-1.6 -2 -4 -3.4 -5 -6ZM-6 10.6C-5 6 -2 4.4 0 4.4S5 6 6 10.6Z",
    },
    { as: "ink", d: "M-10 -14.4H10V-10.6H-10ZM-10 10.6H10V14.4H-10Z" },
  ],
  // An eye that watches.
  "memory-watched": [
    { as: "pale", d: "M-15 0C-8 -10.6 8 -10.6 15 0C8 10.6 -8 10.6 -15 0Z" },
    { as: "ink", d: "M0 -7A7 7 0 1 1 -0.1 -7Z" },
    { as: "night", d: "M0 -6.4C2.6 -2 2.6 2 0 6.4C-2.6 2 -2.6 -2 0 -6.4Z" },
  ],
  // A mast split by lightning.
  crashed: [
    { as: "wood", d: "M-13 14L-9.4 6.4H9.4L13 14Z" },
    {
      as: "wood",
      d: "M-6.4 7L-4.6 -9.4L-2 -6.6L-3 7ZM6.6 7L8 -3.4L4.6 -1L3.4 7Z",
    },
    {
      as: "ink",
      d: "M5.4 -16L-5 -1.4H0.4L-3.6 12L8 -5.4H2L9.6 -16Z",
    },
    {
      as: "pale",
      d: "M-12 -6L-8.6 -4.4M11.6 -9L14.6 -11M11 2.4L14.4 3.6",
      line: 1.5,
    },
  ],
  // A kind this page has no words for: a message in a bottle.
  other: [
    { as: "wood", d: "M8.4 -12.4L12.4 -8.4L9.8 -5.8L5.8 -9.8Z" },
    {
      as: "ink",
      d: "M5.4 -9.4L9.4 -5.4C8 -1 6.4 5 1 10C-4 14.4 -9.6 13 -12 10.4S-14.4 4 -10 -1C-5 -6.4 1 -8 5.4 -9.4Z",
    },
    { as: "pale", d: "M1.6 -4.6L4.6 -1.6L-5.4 8.4L-8.4 5.4Z" },
    { as: "night", d: "M-0.6 -1L-4.8 3.2", line: 1.2 },
  ],
  // Pictures taken: a hill under the moon, in a frame.
  shots: [
    { as: "wood", d: "M-14 -11.5H14V11.5H-14Z" },
    { as: "night", d: "M-11.4 -9H11.4V9H-11.4Z" },
    { as: "ink", d: "M-11.4 9V5L-5 -2.4L0 3L4 -0.4L11.4 6V9Z" },
    { as: "pale", d: "M6 -6.6A2.4 2.4 0 1 1 5.9 -6.6Z" },
  ],
};

export const MARKS: readonly (readonly [string, readonly Shape[]])[] =
  Object.entries(KINDS);

/** The picture a kind is drawn as; one of its own for a kind this page does not know. */
export const markOf = (kind: string): string =>
  isKnownKind(kind) || kind === "shots" ? kind : "other";

type Step = [letter: string, ...numbers: number[]];
const steps = new Map<string, Step[]>();
/** A drawing taken apart, once: which numbers are places across and which are places down depends on the letter before them. */
function stepsOf(d: string): Step[] {
  const known = steps.get(d);
  if (known) return known;
  const found = [...d.matchAll(/([A-Z])([^A-Z]*)/g)].map(
    ([, letter, rest]): Step => [
      letter!,
      ...(rest!.match(/-?[\d.]+/g) ?? []).map(Number),
    ],
  );
  steps.set(d, found);
  return found;
}

/** The same drawing somewhere else and at another size. */
export function moved(d: string, x: number, y: number, size: number): string {
  let out = "";
  for (const [letter, ...numbers] of stepsOf(d)) {
    out += letter;
    numbers.forEach((n, i) => {
      const across =
        letter === "H" ||
        (letter !== "V" && letter !== "A" && i % 2 === 0) ||
        (letter === "A" && i % 7 === 5);
      const down =
        letter === "V" ||
        (letter !== "H" && letter !== "A" && i % 2 === 1) ||
        (letter === "A" && i % 7 === 6);
      const radius = letter === "A" && i % 7 < 2;
      const at = across
        ? x + n * size
        : down
          ? y + n * size
          : radius
            ? n * size
            : n;
      out += `${i > 0 ? " " : ""}${n1(at)}`;
    });
  }
  return out;
}

/** Many marks as few drawings: the chart shows hundreds, and one path for each piece of each kind is far quicker than one a mark. */
export interface Laid {
  kind: string;
  /** Behind them all: each mark's own outline in the dark, so it stands out on any water. */
  round: { d: string; line: number; open: boolean }[];
  pieces: { as: Made; d: string; line: number | null }[];
}

export function laid(
  marks: readonly { kind: string; x: number; y: number }[],
  size: number,
): Laid[] {
  const kinds = new Map<string, { kind: string; x: number; y: number }[]>();
  for (const mark of marks) {
    const name = markOf(mark.kind);
    const known = kinds.get(name);
    if (known) known.push(mark);
    else kinds.set(name, [mark]);
  }
  return [...kinds].map(([kind, all]) => {
    const pieces = KINDS[kind]!.map((shape) => ({
      as: shape.as,
      d: all.map((one) => moved(shape.d, one.x, one.y, size)).join(""),
      line: shape.line ? shape.line * size : null,
    }));
    return {
      kind: all[0]!.kind,
      round: pieces
        .filter((piece) => piece.as !== "beam")
        .map((piece) => ({
          d: piece.d,
          line: (piece.line ?? 0) + 4 * size,
          open: piece.line !== null,
        })),
      pieces,
    };
  });
}
