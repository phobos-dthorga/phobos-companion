import { bringerOf, whole, type Stretch, type Turn } from "./presentation";

/**
 * Where every part of the dragon lies (0.236.0; SC50 to SC52, from the owner's mock-up of 30 Dec 2026): worked out here from the
 * finished runs, the one running and those waiting, so it is tested without a screen, and drawn by `Dragon.svelte`. The body lies along
 * a curve from the tail (0) to the neck (1); each run is a stretch of it as long as its share of the minutes.
 */
type Point = [number, number];

/** A stretch of the body as drawn. */
export interface Drawn {
  run: Stretch;
  /** Its outline in short pieces, each with the colour of its place along the body; one dashed gap for a run that failed. */
  pieces: { d: string; along: number }[];
  gap: string | null;
  belly: string;
  shine: string;
  /** The line where it meets the one before; none at the tail. */
  seam: string | null;
  plates: { d: string; fifth: boolean }[];
  scales: string[];
  /** Where its time of day is written under it; null where there is no room. */
  timeAt: number | null;
}

export interface Lantern {
  turn: Turn;
  /** What it says: its number among those that can go, or null for one that cannot yet. */
  number: number | null;
  first: boolean;
  x: number;
  y: number;
  /** The cord it hangs from meets it here. */
  cord: number;
  scale: number;
}

export interface Scene {
  width: number;
  height: number;
  narrow: boolean;
  stars: { x: number; y: number; r: number; faint: number }[];
  hills: [string, string];
  body: Drawn[];
  /** The whole body in one piece, when no run has made any of it: asleep. */
  bare: string | null;
  neck: { back: string; belly: string };
  fin: Point;
  wings: { far: string; near: string };
  legs: { behind: string[]; front: string[] };
  head: { x: number; y: number; scale: number };
  fire: {
    glow: { x: number; y: number; r: number };
    outer: string;
    inner: string;
  } | null;
  sleep: { x: number; y: number }[];
  cord: string | null;
  lanterns: Lantern[];
  /** Dotted lines from one that waits for another to the one it waits for. */
  waits: string[];
  /** How many wait beyond the lanterns drawn, and where that is said. */
  more: { count: number; x: number; y: number } | null;
}

/** Below this width the lanterns hang under the dragon instead of ahead of it. */
const NARROW = 720;
const SMALLEST = 320;
/** The stretches end here: the neck takes the rest. */
const BODY_END = 0.93;
/** A stretch narrower than this share says no time of day. */
const ROOM_FOR_TIME = 0.09;
const COLOUR_PIECES = 26;
/** Room for one time of day, such as 12:45 pm, and a space after it. */
const TIME_WIDTH = 66;

const at1 = (n: number) => n.toFixed(1);
const point = ([x, y]: Point) => `${at1(x)} ${at1(y)}`;

/** The body's curve and thickness for one width. */
function body(width: number, narrow: boolean) {
  const from = width * 0.03;
  const to = width * (narrow ? 0.66 : 0.56);
  const base = narrow ? 150 : 172;
  const wave = narrow ? 17 : 26;
  const mid = (u: number): Point => [
    from + (to - from) * u,
    base +
      Math.sin(u * 7.6 + 0.5) * wave * (1 - 0.25 * u) -
      u * 30 +
      (1 - u) * 26,
  ];
  const thick = (u: number) =>
    3 +
    Math.pow(Math.max(0, u), 0.82) *
      (narrow ? 20 : 29) *
      (u > 0.86 ? 1 - (u - 0.86) * 1.9 : 1);
  /** A place on the body: along it, and from its back (-1) to its belly (1). */
  const at = (u: number, side: number): Point => {
    const [ax, ay] = mid(u - 0.004);
    const [bx, by] = mid(u + 0.004);
    const long = Math.hypot(bx - ax, by - ay);
    const [x, y] = mid(u);
    const k = thick(u) * side;
    return [x - ((by - ay) / long) * k, y + ((bx - ax) / long) * k];
  };
  const strip = (a: number, b: number, top: number, bottom: number) => {
    const steps = Math.max(2, Math.ceil((b - a) * 90));
    const along = Array.from(
      { length: steps + 1 },
      (_, i) => a + ((b - a) * i) / steps,
    );
    return `M${[
      ...along.map((u) => point(at(u, top))),
      ...along.reverse().map((u) => point(at(u, bottom))),
    ].join("L")}Z`;
  };
  return { mid, thick, at, strip };
}

function drawnRun(
  run: Stretch,
  shape: ReturnType<typeof body>,
  narrow: boolean,
): Drawn {
  const a = run.from * BODY_END;
  const b = run.to * BODY_END;
  const long = b - a;
  const { at, strip, thick, mid } = shape;
  const minutes = whole(run.minutes);
  const count = Math.max(1, Math.ceil(long * COLOUR_PIECES));
  const scales: string[] = [];
  if (run.passed)
    for (let u = a + 0.008; u < b - 0.006; u += narrow ? 0.032 : 0.02)
      for (const side of [-0.42, -0.02]) {
        const [x, y] = at(u + (side > -0.3 ? 0.009 : 0), side);
        const z = thick(u) * 0.24;
        scales.push(
          `M${at1(x - z)} ${at1(y - z * 0.4)}Q${at1(x)} ${at1(y + z * 1.3)} ${at1(x + z)} ${at1(y - z * 0.4)}`,
        );
      }
  return {
    run,
    pieces: run.passed
      ? Array.from({ length: count }, (_, i) => {
          const p = a + (long * i) / count;
          const q = a + (long * (i + 1)) / count;
          return {
            d: strip(p, Math.min(1, q + 0.003), -1, 1),
            along: (p + q) / 2,
          };
        })
      : [],
    gap: run.passed
      ? null
      : strip(
          a + Math.min(0.003, long / 4),
          b - Math.min(0.003, long / 4),
          -0.8,
          0.8,
        ),
    belly: strip(a, b, 0.45, 1),
    shine: strip(a, b, -1, -0.55),
    seam: a > 0 ? `M${point(at(a, -1))}L${point(at(a, 1))}` : null,
    // One plate a minute, so a run can be counted; none on a gap.
    plates: run.passed
      ? Array.from({ length: minutes }, (_, i) => {
          const u = a + (long * (i + 0.5)) / minutes;
          const reach = (long / minutes) * 0.62;
          const tall = thick(u) * 0.62 + 4;
          const [x, y] = at(u, -1);
          return {
            d: `M${point(at(Math.max(0, u - reach), -0.92))}L${at1(x - tall * 0.62)} ${at1(y - tall)}L${point(at(Math.min(1, u + reach), -0.92))}Z`,
            fifth: i % 5 === 4,
          };
        })
      : [],
    scales,
    timeAt: !narrow && long >= ROOM_FOR_TIME ? mid((a + b) / 2)[0] : null,
  };
}

/** The times under the body, without those that would touch the one before. */
function spaced(body: Drawn[]): Drawn[] {
  let last = -Infinity;
  return body.map((one) => {
    if (one.timeAt === null || one.timeAt - last < TIME_WIDTH)
      return { ...one, timeAt: null };
    last = one.timeAt;
    return one;
  });
}

function lanternsOf(
  turns: readonly Turn[],
  width: number,
  narrow: boolean,
): Pick<Scene, "cord" | "lanterns" | "waits" | "more"> {
  const shown = turns.slice(0, narrow ? 5 : 6);
  if (shown.length === 0)
    return { cord: null, lanterns: [], waits: [], more: null };
  const [from, to, top] = narrow
    ? [width * 0.08, width * 0.92, 250]
    : [width * 0.745, width * 0.965, 44];
  const [start, end, sag] = [from - (narrow ? 20 : 26), to + 30, top + 41];
  const cordAt = (x: number) => {
    const u = (x - start) / (end - start);
    return (
      (1 - u) ** 2 * (top - 6) + 2 * u * (1 - u) * sag + u ** 2 * (top - 8)
    );
  };
  let number = 0;
  const lanterns = shown.map((turn, i): Lantern => {
    const u = shown.length > 1 ? i / (shown.length - 1) : 0.5;
    const x = from + (to - from) * u;
    const cord = cordAt(x);
    const y =
      top + Math.sin(u * Math.PI) * 22 + (narrow || i % 2 === 0 ? 0 : 52);
    const mine = turn.waiting.stuck ? null : ++number;
    return {
      turn,
      number: mine,
      first: mine === 1,
      x,
      y: Math.max(y, cord),
      cord,
      scale: narrow ? 1 : 1.12,
    };
  });
  const waiting = turns.map((turn) => turn.waiting);
  const waits = lanterns.flatMap((one) =>
    one.turn.waiting.after.flatMap((wanted) => {
      const for_ = lanterns.find(
        (other) =>
          other !== one && other.turn.waiting === bringerOf(wanted, waiting),
      );
      return for_
        ? [
            `M${at1(for_.x)} ${at1(for_.y + 52)}Q${at1((for_.x + one.x) / 2)} ${at1(Math.max(for_.y, one.y) + 92)} ${at1(one.x)} ${at1(one.y + 52)}`,
          ]
        : [];
    }),
  );
  const beyond = turns.length - shown.length;
  return {
    cord: `M${at1(start)} ${top - 6}Q${at1((start + end) / 2)} ${sag} ${at1(end)} ${top - 8}`,
    lanterns,
    waits,
    more:
      beyond > 0
        ? { count: beyond, x: to, y: top + (narrow ? 118 : 172) }
        : null,
  };
}

/** The night sky, the same every time: a row of numbers that looks scattered. */
function starsOver(width: number, height: number): Scene["stars"] {
  let seed = 9;
  return Array.from({ length: 46 }, (_, i) => {
    seed = (seed * 73 + 41) % 997;
    return {
      x: Math.round((seed * 7.3) % width),
      y: Math.round((seed * 3.1) % (height * 0.55)),
      r: i % 9 ? 1 : 1.8,
      faint: 0.25 + (seed % 50) / 100,
    };
  });
}

const move = (x: number, y: number, scale: number) =>
  `translate(${at1(x)} ${at1(y)}) scale(${scale})`;

/**
 * The whole picture. `running` is how far the run is, from 0 to 1 of its usual time (null when nobody knows, false when nothing runs);
 * with no run today and nothing running, the dragon is asleep.
 */
export function drawDragon(of: {
  runs: readonly Stretch[];
  running: number | null | false;
  turns: readonly Turn[];
  width: number;
}): Scene {
  const width = Math.max(SMALLEST, of.width || 1000);
  const narrow = width < NARROW;
  const height = narrow ? 390 : 300;
  const shape = body(width, narrow);
  const { mid, at, strip } = shape;
  const [hx, hy] = mid(1);
  const scale = narrow ? 0.86 : 1.22;
  const [sx, sy] = mid(0.8);
  const wing = narrow ? 0.62 : 1;
  const [tx, ty] = mid(0);
  const leg = (u: number) => {
    const [x, y] = at(u, 0.6);
    return move(x, y, narrow ? 0.7 : 1);
  };
  const head = { x: hx + 24 * scale - 12, y: hy - 4, scale };
  const mouth: Point = [head.x + 66 * scale, head.y + 13 * scale];
  // A run whose usual time nobody knows breathes at half: neither just begun nor nearly done.
  const share =
    of.running === false ? 0 : Math.min(1, Math.max(0, of.running ?? 0.5));
  const q = width * (narrow ? 0.2 : 0.115) * (0.35 + 0.65 * share);
  const r = narrow ? 11 : 17;
  const [mx, my] = mouth;
  const curve = (...places: Point[]) =>
    places.map(([x, y]) => point([mx + q * x, my + r * y])).join(" ");
  const asleep = of.runs.length === 0 && of.running === false;
  const lit = of.turns.length > 0;
  return {
    width,
    height,
    narrow,
    stars: starsOver(width, height),
    hills: [
      `M0 ${height}V${height - 34}Q${at1(width * 0.12)} ${height - 72} ${at1(width * 0.27)} ${height - 36}T${at1(width * 0.55)} ${height - 44}T${at1(width * 0.8)} ${height - 38}T${width} ${height - 60}V${height}Z`,
      `M0 ${height}V${height - 16}Q${at1(width * 0.2)} ${height - 42} ${at1(width * 0.42)} ${height - 16}T${width} ${height - 22}V${height}Z`,
    ],
    body: spaced(of.runs.map((run) => drawnRun(run, shape, narrow))),
    bare: of.runs.length === 0 ? strip(0, BODY_END + 0.003, -1, 1) : null,
    neck: { back: strip(0.92, 1, -1, 1), belly: strip(0.92, 1, 0.45, 1) },
    fin: [tx + (narrow ? 20 : 18), ty],
    wings: {
      far: move(sx + 20, sy - 10, 0.82 * wing),
      near: move(sx, sy - 4, wing),
    },
    legs: { behind: [leg(0.52), leg(0.86)], front: [leg(0.45), leg(0.8)] },
    head,
    fire:
      of.running === false
        ? null
        : {
            glow: { x: mx + q * 0.5, y: my, r: q * 0.8 + 22 },
            outer: `M${point(mouth)}C${curve([0.2, -1], [0.55, -1.35], [1, -0.3])}C${curve([0.8, 0.1], [0.9, 0.5], [0.72, 0.8])}C${curve([0.45, 1], [0.2, 0.7], [0, 0])}Z`,
            inner: `M${point(mouth)}C${curve([0.2, -0.5], [0.4, -0.6], [0.62, -0.1])}C${curve([0.4, 0.5], [0.2, 0.4], [0, 0])}Z`,
          },
    sleep: asleep
      ? [0, 1, 2].map((i) => ({
          x: mx + 6 + i * 17,
          y: my - 34 - i * 17,
        }))
      : [],
    ...(lit
      ? lanternsOf(of.turns, width, narrow)
      : { cord: null, lanterns: [], waits: [], more: null }),
  };
}
