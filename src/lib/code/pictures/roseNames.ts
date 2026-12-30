import { at, clamp, n1, type Point } from "../../shell/drawing";
import type { Free } from "./rose";
import type { Run } from "./rosePetals";
import { oneTurn, round, sumOf } from "./roseShapes";

/**
 * Where the folders' names stand (0.239.0): in a column at each side of the rose, in the order of their petals, each with a line to
 * the dragon's back beside them; or, where there is no room at both sides, in one column at the right as a key. No name lies over
 * another, over the rose or over the page's own totals.
 */
export type Name = {
  group: number;
  side: "left" | "right";
  words: string[];
  facts: string[];
  size: number;
  factSize: number;
  anchor: "start" | "end";
  x: number;
  /** Where each line of words and of facts is written. */
  wordsAt: number[];
  factsAt: number[];
  box: { left: number; right: number; top: number; bottom: number };
  /** Half way down its first line: where its lines meet it. */
  middle: number;
  /** The line to its petals, and the dot at the end of it; none in a key. */
  lead: { d: string; dot: Point } | null;
  /** In a key, a piece of its folder's glass before the name. */
  gem: string | null;
};

export type Words = {
  names: readonly string[];
  facts: readonly string[];
};

/** The room the names have: round the rose, inside the picture and clear of the totals at its top left. */
export type NameRoom = {
  width: number;
  height: number;
  centre: Point;
  /** How far the dragon round the rose reaches. */
  reach: number;
  free: Free;
  /** How large the person has words drawn, 1 as the program comes. */
  letters: number;
};

const nameSize = (height: number, letters: number): number =>
  clamp(height / 33, 14.5, 21) * letters;
export const namePad = (width: number): number => clamp(width * 0.028, 22, 60);

/** The facts' own size, the least they shrink to, and from one line of them to the next. */
const FACT_SIZE = 13;
const FACT_LEAST = 11.5;
const FACT_LINE = 15;
const LINE = 1.22;
const TOP = 14;

/** How wide words are, near enough, without a page to measure them on. */
export const wordsWide = (words: string, size: number): number =>
  size *
  sumOf([...words], (letter) => {
    if (/[iljt.,/ '|]/.test(letter)) return 0.33;
    if (/[mwMW]/.test(letter)) return 0.84;
    if (/[A-Z+−0-9]/.test(letter)) return 0.64;
    // Letters of scripts written in squares are as wide as they are tall.
    return letter > "\u2e80" ? 1 : 0.515;
  });

/** Words cut to a width: a path loses its beginning, since its end says which folder it is; other words lose their end. */
function cutTo(words: string, size: number, room: number): string {
  if (wordsWide(words, size) <= room) return words;
  const path = words.includes("/");
  let kept = words;
  while (kept.length > 2 && wordsWide(`${kept}…`, size) > room)
    kept = path ? kept.slice(1) : kept.slice(0, -1);
  return path ? `…${kept}` : `${kept.trimEnd()}…`;
}

/**
 * Words on one line, or on two where the second may be used, parted after a slash or a space: where both lines are whole if that can
 * be, or else where the second is.
 */
function wrap(
  words: string,
  size: number,
  room: number,
  lines: number,
): string[] {
  if (lines < 2 || wordsWide(words, size) <= room)
    return [cutTo(words, size, room)];
  const fits = (part: string) => wordsWide(part, size) <= room;
  const parted = [...words.matchAll(/[/ ]/g)]
    .map((found) => [
      words.slice(0, found.index + 1).trimEnd(),
      words.slice(found.index + 1),
    ])
    .filter(([, second]) => second && fits(second));
  const best = parted.filter(([first]) => fits(first!)).at(-1) ?? parted[0];
  return best
    ? [cutTo(best[0]!, size, room), best[1]!]
    : [cutTo(words, size, room)];
}

/** The facts under a name: smaller where that lets them fit, on two lines if they must be, and left out rather than cut. */
function wrapFacts(
  facts: string,
  letters: number,
  room: number,
  lines: number,
) {
  const size = clamp(
    room / wordsWide(facts, 1),
    FACT_LEAST * letters,
    FACT_SIZE * letters,
  );
  const wrapped = lines > 0 ? wrap(facts, size, room, lines) : [];
  const whole = !wrapped.some((line) => line.includes("…"));
  return { size, lines: whole ? wrapped : [] };
}

type Written = {
  run: Run;
  words: string[];
  facts: string[];
  factSize: number;
  tall: number;
};

function write(
  run: Run,
  words: Words,
  size: number,
  letters: number,
  room: number,
  [wordLines, factLines]: readonly [number, number],
): Written {
  const name = wrap(words.names[run.group] ?? "", size, room, wordLines);
  const facts = wrapFacts(
    words.facts[run.group] ?? "",
    letters,
    room,
    factLines,
  );
  return {
    run,
    words: name,
    facts: facts.lines,
    factSize: facts.size,
    tall:
      name.length * size * LINE + facts.lines.length * FACT_LINE * letters + 2,
  };
}

/** How many lines a name and its facts may take: fewer when many share a side. */
const ROOMIEST_FIRST = [
  [2, 2],
  [2, 1],
  [1, 1],
  [1, 0],
] as const;
const GAP = 8;
const GAP_IN_KEY = 4;
/** Room left for a pillar between the names and the totals, by the reach of the rose. */
const PILLAR = 0.24;
/** A name with less room than this is hard to know. */
const LEAST_WIDE = 120;

function place(
  written: Written,
  top: number,
  size: number,
  letters: number,
  side: "left" | "right",
  x: number,
): Name {
  const { run, words, facts, factSize } = written;
  const wide = Math.max(
    ...words.map((line) => wordsWide(line, size)),
    ...facts.map((line) => wordsWide(line, factSize)),
  );
  const wordsAt = words.map((_, i) => top + size * 0.86 + i * size * LINE);
  return {
    group: run.group,
    side,
    words,
    facts,
    size,
    factSize,
    anchor: side === "left" ? "end" : "start",
    x,
    wordsAt,
    factsAt: facts.map(
      (_, i) => wordsAt.at(-1)! + (17 + i * FACT_LINE) * letters,
    ),
    box: {
      left: side === "left" ? x - wide : x,
      right: side === "left" ? x : x + wide,
      top,
      bottom: top + written.tall,
    },
    middle: top + size * LINE * 0.55,
    lead: null,
    gem: null,
  };
}

/** Each as near as may be to the height it asks for, in the same order, none over another. */
function spread(
  wanted: readonly { middle: number; tall: number; least: number }[],
  bottom: number,
): number[] {
  const tops: number[] = [];
  let next = -Infinity;
  for (const { middle, tall, least } of wanted) {
    const top = Math.max(next, least, middle - tall / 2);
    tops.push(top);
    next = top + tall + GAP;
  }
  let floor = bottom;
  for (let i = tops.length - 1; i >= 0; i--) {
    tops[i] = Math.min(tops[i]!, floor - wanted[i]!.tall);
    floor = tops[i]! - GAP;
  }
  return tops;
}

function nameSide(
  side: "left" | "right",
  runs: readonly Run[],
  words: Words,
  room: NameRoom,
): { names: Name[]; cost: number } {
  const { width, height, reach, free, letters } = room;
  const [cx, cy] = room.centre;
  const size = nameSize(height, letters);
  const highest = Math.max(TOP, free.top + 8);
  const x =
    side === "left" ? cx - reach - namePad(width) : cx + reach + namePad(width);
  const bottom = Math.max(
    height * 0.5,
    Math.min(height - 26, cy + reach * 0.858 - 6),
  );
  const open = side === "left" ? x - 26 : width - 18 - x;
  // Where the wall can hold a full window beyond the names, long ones take two lines to leave it that room.
  const beyond = width / 2 - reach - namePad(width) - free.right - 120;
  const pillared = x - free.right - reach * PILLAR;
  const most =
    beyond > 118
      ? Math.min(open, beyond)
      : side === "left" && pillared > LEAST_WIDE * letters
        ? Math.min(open, pillared)
        : open;
  const wantedAt = (run: Run) => cy + Math.sin(run.middle) * reach * 0.96;
  const list = [...runs].sort((a, b) => wantedAt(a) - wantedAt(b));

  /** Names beside the totals have only the room between them and the rose; which they are is known once they are placed. */
  const beside = new Set<Run>();
  const attempt = (lines: readonly [number, number]) => {
    const written = list.map((run) => {
      const own = beside.has(run) ? Math.min(most, x - free.right) : most;
      return write(run, words, size, letters, own, lines);
    });
    const tops = spread(
      written.map((one) => ({
        middle: wantedAt(one.run),
        tall: one.tall,
        least: highest,
      })),
      bottom,
    );
    return written.map((one, i) =>
      place(one, tops[i]!, size, letters, side, x),
    );
  };
  let names: Name[] = [];
  for (const lines of ROOMIEST_FIRST) {
    beside.clear();
    for (let pass = 0; pass <= list.length; pass++) {
      names = attempt(lines);
      const over = names.flatMap((name, i) =>
        name.box.top < free.bottom &&
        name.box.left < free.right &&
        !beside.has(list[i]!)
          ? [list[i]!]
          : [],
      );
      if (over.length === 0) break;
      over.forEach((run) => beside.add(run));
    }
    if (names.every((name) => name.box.top >= highest - 0.5)) break;
  }
  const cost = sumOf(names, (name) => {
    const run = runs.find((one) => one.group === name.group)!;
    const { top, bottom: end, left } = name.box;
    return (
      Math.abs((top + end) / 2 - wantedAt(run)) / 14 +
      (name.words.length - 1) * 1.5 +
      (name.words.some((line) => line.includes("…")) ? 9 : 0) +
      (name.facts.length === 1 ? 0 : 4) +
      (top < highest - 1 ? 60 : 0) +
      (top < free.bottom && left < free.right ? 50 : 0)
    );
  });
  return { names, cost };
}

/** A line from each name to the dragon's back beside its petals, kept clear of the head at the top and of the tail's fin. */
function lead(names: Name[], runs: readonly Run[], room: NameRoom): Name[] {
  const on = round(room.centre);
  const { reach } = room;
  let last = -Infinity;
  return names.map((name) => {
    const right = name.side === "right";
    const away = right ? 1 : -1;
    const run = runs.find((one) => one.group === name.group)!;
    const fromTop = oneTurn(away * (run.middle + Math.PI / 2));
    const turned = Math.max(fromTop, right ? 0.68 : 0.47, last + 0.1);
    last = turned;
    const angle = away * turned - Math.PI / 2;
    const near = right
      ? 0.915 + 0.04 * clamp((turned - 0.7) / 1.4, 0, 1)
      : 0.955;
    const dot = on(angle, reach * near);
    const end: Point = [name.x - away * 9, name.middle];
    const across = Math.abs(end[0] - dot[0]);
    const out = Math.min(30, across * 0.4);
    const bend: Point = [
      dot[0] + Math.cos(angle) * out,
      dot[1] + Math.sin(angle) * out,
    ];
    const level: Point = [end[0] - away * Math.max(12, across * 0.5), end[1]];
    return {
      ...name,
      lead: { d: `M${at(dot)}C${at(bend)} ${at(level)} ${at(end)}`, dot },
    };
  });
}

/** The names at both sides of the rose, and how far they are from what one would wish: the rose is turned to make that small. */
export function nameSides(
  runs: readonly Run[],
  words: Words,
  room: NameRoom,
): { names: Name[]; cost: number } {
  const isLeft = (run: Run) => Math.cos(run.middle) < 0;
  const lefts = runs.filter(isLeft);
  const rights = runs.filter((run) => !isLeft(run));
  const left = nameSide("left", lefts, words, room);
  const right = nameSide("right", rights, words, room);
  return {
    names: [...lead(left.names, runs, room), ...lead(right.names, runs, room)],
    cost: left.cost + right.cost + Math.abs(lefts.length - rights.length) * 2.2,
  };
}

/** All the names in one column, each with a piece of its folder's glass before it. */
export function nameKey(
  runs: readonly Run[],
  words: Words,
  column: { x: number; width: number; top: number; bottom: number },
  height: number,
  letters: number,
): Name[] {
  const size = nameSize(height, letters);
  const { x, width, top, bottom } = column;
  let written: Written[] = [];
  for (const lines of ROOMIEST_FIRST) {
    written = runs.map((run) => write(run, words, size, letters, width, lines));
    const tall = sumOf(written, (one) => one.tall + GAP_IN_KEY) - GAP_IN_KEY;
    if (tall <= bottom - top) break;
  }
  const all = sumOf(written, (one) => one.tall);
  const between = clamp(
    (bottom - top - all) / Math.max(1, written.length),
    0,
    size,
  );
  let next = (top + bottom - all - between * (written.length - 1)) / 2;
  return written.map((one) => {
    const name = place(one, next, size, letters, "right", x);
    next += one.tall + between;
    const [half, tall] = [size * 0.26, size * 0.42];
    const middle = x - size * 0.72;
    const gem = `M${n1(middle)} ${n1(name.middle - tall)}l${n1(half)} ${n1(tall)}l${n1(-half)} ${n1(tall)}l${n1(-half)} ${n1(-tall)}Z`;
    return { ...name, gem };
  });
}
