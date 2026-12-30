import { makeLayeredNoise } from "../atlas/noise";
import {
  at,
  clamp,
  mix,
  n1,
  scattered,
  seedOf,
  smooth,
  TAU,
  type Point,
} from "../shell/drawing";
import type { Lane, LaneCell } from "./presentation";

/**
 * Where everything on the Timeline's chart lies (0.242.0), worked out here with no screen, so it is tested; `Chart.svelte` only draws.
 * Time runs from left to right. Each product is a river in a row of its own: it springs up on the day its changelog began, is as wide
 * on a day as much happened to it that day, and comes out in the sea, which is now. One that merged into another joins it where it
 * did, one that ended alone sinks into the sand. The rows are ordered so that no river crosses another.
 */
export interface Stop {
  day: string;
  cell: LaneCell;
  /** The middle of its mark, on the water. */
  x: number;
  y: number;
}

export type Fate = "sea" | "joins" | "sand";

export interface River {
  lane: Lane;
  /** Its row: the name and every day's button are as tall as it. */
  top: number;
  height: number;
  /** Where it stands among the rivers, 0 to 1, which its colour comes from. */
  place: number;
  fate: Fate;
  from: number;
  to: number;
  stops: Stop[];
  /** Points along its middle, each with half its width there. */
  course: Reach[];
  /** The water, its deeper middle, the lines its current draws, and its far bank, as paths. */
  water: string;
  deep: string;
  current: string;
  bank: string;
}

export type Reach = [x: number, y: number, half: number];

export interface Chart {
  width: number;
  height: number;
  /** How wide a day is, and where the first one starts. */
  day: number;
  left: number;
  names: number;
  /** The column of names is too narrow for more than the names. */
  plain: boolean;
  /** The sky's foot, the top of the first row, and the last row's foot. */
  horizon: number;
  top: number;
  foot: number;
  /** Where the land ends, and how far each height of the coast stands from it. */
  shore: number;
  coast: Point[];
  /** Months, each with how wide it is, and days along the top. */
  months: { day: string; x: number; width: number }[];
  /** `skipped` is how many days before it nothing happened on, and so are left out. */
  days: { day: string; x: number; skipped: number }[];
  rivers: River[];
  /** The same rivers in the order to draw their water: one that joins another before it, so the greater river runs over its end. */
  waters: River[];
  /** The screenshots' road along the bottom, when any were taken. */
  road: {
    top: number;
    height: number;
    line: string;
    stops: { day: string; count: number; x: number; y: number }[];
  } | null;
  /** The row's height and the width of the sea say how much of the scenery there is room for. */
  narrow: boolean;
}

/** A day's button is never narrower or lower than a control. */
export const LEAST = 44;
/** Half the width of a river on a day nothing happened: narrow, and never lost. */
export const QUIET = 2.8;
const WIDEST = 34;
const NARROW = 760;
const DAY_MS = 86_400_000;
/** How far a river's water is seen in the sea before it is lost in it. */
export const MOUTH = 58;

/** How the width grows with what happened: a root, so four times as much is twice as wide. A small history is drawn larger. */
export function halfFor(count: number, most: number): number {
  if (count <= 0) return QUIET;
  const each = clamp((WIDEST - QUIET) / Math.sqrt(Math.max(1, most)), 0, 3.4);
  return QUIET + each * Math.sqrt(count);
}

/**
 * The rows, from the top: the most recently active first, as before, each with those that merged into it beside it, half above and half
 * below, the earliest nearest. So one joining later goes round the end of one that already joined, never through it.
 */
export function ordered(all: readonly Lane[]): Lane[] {
  const byName = new Map(all.map((lane) => [lane.name, lane]));
  const next = (lane: Lane) =>
    lane.mergedInto && lane.mergedInto !== lane.name
      ? byName.get(lane.mergedInto)
      : undefined;
  /** The river it meets: past one that had itself joined another by then, whose water it is from there on. */
  function into(lane: Lane): Lane | undefined {
    const seen = new Set([lane]);
    let found = next(lane);
    while (found && !seen.has(found)) {
      seen.add(found);
      const on = next(found);
      if (!on || found.latest >= lane.latest) break;
      found = on;
    }
    return found;
  }
  const found: Lane[] = [];
  const placed = new Set<Lane>();
  function place(lane: Lane): Lane[] {
    placed.add(lane);
    const others = all
      .filter((one) => into(one) === lane && !placed.has(one))
      .sort((a, b) => (a.latest < b.latest ? -1 : a.latest > b.latest ? 1 : 0));
    const above: Lane[][] = [];
    const below: Lane[][] = [];
    others.forEach((one, i) => {
      if (placed.has(one)) return;
      (i % 2 === 0 ? above : below).push(place(one));
    });
    return [...above.reverse().flat(), lane, ...below.flat()];
  }
  for (const lane of all)
    if (!placed.has(lane) && !into(lane)) found.push(...place(lane));
  // Two that name each other have no last one: each still gets its row.
  for (const lane of all) if (!placed.has(lane)) found.push(...place(lane));
  return found;
}

/** A smooth path through points: a curve bent at each, straight through the middles between. */
function flowing(points: readonly (readonly number[])[], move = "M"): string {
  if (points.length < 3)
    return points.map((one, i) => `${i ? "L" : move}${at(one)}`).join("");
  let d = `${move}${at(points[0]!)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!;
    const [nx, ny] = points[i + 1]!;
    d += `Q${n1(x!)} ${n1(y!)} ${n1((x! + nx!) / 2)} ${n1((y! + ny!) / 2)}`;
  }
  return `${d}L${at(points[points.length - 1]!)}`;
}

/** A river's middle moved sideways by a share of its half width, square to the way it runs; `rag` is how uneven that side is at each. */
function beside(
  course: readonly Reach[],
  share: number,
  rag?: readonly number[],
): Point[] {
  const last = course.length - 1;
  return course.map(([x, y, half], i) => {
    const [ax, ay] = course[Math.max(0, i - 1)]!;
    const [bx, by] = course[Math.min(last, i + 1)]!;
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const away =
      half * share +
      (rag ? rag[i]! * Math.min(1.7, half * 0.24) * Math.sign(share) : 0);
    return [x - ((by - ay) / long) * away, y + ((bx - ax) / long) * away];
  });
}

/** Banks are worn, not ruled: each side wanders by a pixel or so, too little to be read as a wider day. */
function outline(name: string, course: readonly Reach[], share: number) {
  const next = scattered(`${name} banks ${share}`);
  const rag = () => course.map(() => next() * 2 - 1);
  return `${flowing(beside(course, -share, rag()))}${flowing(beside(course, share, rag()).reverse(), "L")}Z`;
}

/** Moonlight along the far bank, in pieces: one unbroken line would make a pipe of it. */
function lightOn(name: string, course: readonly Reach[]): string {
  const next = scattered(`${name} bank`);
  const line = beside(course, -0.9);
  let d = "";
  for (let i = 1; i < line.length - 3;) {
    const long = 3 + Math.floor(next() * 11);
    d += flowing(line.slice(i, i + long));
    i += long + 1 + Math.floor(next() * 3);
  }
  return d;
}

/** The lines a current draws on wide water, and where it falls steeply: broken, each its own length, and none on narrow, quiet water. */
function currents(name: string, course: readonly Reach[]): string {
  const next = scattered(`${name} current`);
  const steep = course.map(([x, y], i) => {
    const [bx, by] = course[Math.min(course.length - 1, i + 1)]!;
    return Math.abs(by - y) > 1.1 * Math.max(0.1, bx - x);
  });
  let d = "";
  for (const share of [-0.62, -0.22, 0.2, 0.6]) {
    const line = beside(course, share);
    let i = 2 + Math.floor(next() * 6);
    while (i < line.length - 3) {
      const long = 3 + Math.floor(next() * 5);
      const piece = line
        .slice(i, i + long)
        .filter(
          (_, k) =>
            course[i + k]![2] > 5.5 + Math.abs(share) * 5 ||
            (steep[i + k]! && Math.abs(share) < 0.3),
        );
      if (piece.length > 2) d += flowing(piece);
      i += long + 2 + Math.floor(next() * 5);
    }
  }
  return d;
}

export interface Asked {
  lanes: readonly Lane[];
  days: readonly string[];
  /** How many screenshots were taken on each day. */
  shots?: ReadonlyMap<string, number>;
  width: number;
  /** How large the person's text is, against the usual. */
  text?: number;
  /** The words beside a name in its row, such as where it merged, so the row is tall enough for them. */
  note?: (lane: Lane) => string;
}

export function drawChart({
  lanes,
  days,
  shots = new Map(),
  width: asked,
  text = 1,
  note = () => "",
}: Asked): Chart {
  const room = Math.max(320, Math.round(asked));
  const narrow = room < NARROW;
  // Wide enough for the longest word in it, up to more than half of a narrow window: a name cut in the middle of a word is hard to read.
  const word = Math.max(
    0,
    ...lanes.flatMap((lane) =>
      lane.name.split(/\s+/).map((one) => one.length * 8.6 * text + 18),
    ),
  );
  const least = Math.max(LEAST, Math.round(18 + 24 * text));
  const about = Math.round(
    Math.min(
      214 * text,
      Math.max(140, room * 0.36, narrow ? Math.min(word, room * 0.54) : 0),
    ),
  );
  // A whole number of days wide where it can be, so a day that goes under the names goes under them whole.
  const even = [Math.round(about / least), Math.ceil(about / least)]
    .map((days) => days * least)
    .find((one) => one >= Math.min(word, about) && one <= room * 0.54);
  const names = even ?? about;
  const hills = narrow ? 40 : 62;
  const count = Math.max(1, days.length);
  const wanted = clamp(room * 0.24, 116, 460);
  const day = Math.floor(
    clamp(
      (room - names - hills - wanted) / count,
      least,
      count > 10 ? 104 : 150,
    ),
  );
  const left = names + hills;
  const shore = left + day * count + (narrow ? 14 : 26);
  // At its newest end the first whole day in view begins where the names end, so none is half hidden behind them.
  // A narrow window gives up a little sea for it rather than a day.
  const over = shore + (narrow ? 88 : wanted) - room;
  const width =
    over <= 0
      ? room
      : room + hills + Math.max(0, Math.ceil((over - hills) / day)) * day;
  const midOf = (index: number) => left + (index + 0.5) * day;
  const indexOf = new Map(days.map((one, i) => [one, i]));

  // The top: a strip of night sky with the months in it, then the days along the chart's edge.
  const horizon = Math.round((narrow ? 58 : 84) + (text - 1) * 26);
  const top = Math.round(horizon + 14 + 20 * text);

  const rows = ordered(lanes);
  const most = Math.max(
    1,
    ...rows.flatMap((lane) =>
      [...lane.cells.values()].map((cell) => cell.facts.length),
    ),
  );
  const plain = names < 180 * text;
  /** How many lines a name takes in its column: a letter is about so wide, a line breaks between words, a long word anywhere. */
  function linesFor(name: string, said: string): number {
    const across = Math.max(40, names - 18 - (plain ? 0 : 20 * text + 8));
    let lines = 1;
    let used = 0;
    const words = [
      ...name.split(/\s+/).map((word) => (word.length + 1) * 7.9),
      ...(said ? said.split(/\s+/) : []).map((word) => (word.length + 1) * 7),
    ];
    for (const word of words) {
      const long = word * text;
      if (used > 0 && used + long > across) {
        lines += 1;
        used = 0;
      }
      const whole = Math.floor(long / (across + 8 * text));
      lines += whole;
      used += long - whole * across;
    }
    return lines;
  }
  const heights = rows.map((lane) => {
    const widest = Math.max(
      ...[...lane.cells.values()].map((cell) =>
        halfFor(cell.facts.length, most),
      ),
    );
    const lines = linesFor(lane.name, note(lane)) * 19 * text;
    return Math.max(LEAST + 4, 2 * widest + 8, lines + 8);
  });
  const low = heights.reduce((sum, one) => sum + one, 0);
  const spread =
    rows.length > 0 ? Math.max(0, (narrow ? 190 : 330) - low) / rows.length : 0;

  let y = top;
  const rivers = rows.map((lane, i): River => {
    const height = Math.round(heights[i]! + Math.min(spread, 90));
    const river: River = {
      lane,
      top: y,
      height,
      place: rows.length > 1 ? i / (rows.length - 1) : 0.5,
      fate: "sea",
      from: 0,
      to: 0,
      stops: [],
      course: [],
      water: "",
      deep: "",
      current: "",
      bank: "",
    };
    y += height;
    return river;
  });
  const foot = y;
  const taken = days.filter((one) => (shots.get(one) ?? 0) > 0);
  const roadHeight = Math.round(Math.max(LEAST + 12, 20 * text + 26));
  const height = Math.round(
    foot + (taken.length > 0 ? roadHeight + 12 : 0) + 24,
  );

  const byName = new Map(rivers.map((river) => [river.lane.name, river]));
  const pathed = new Set<River>();

  /** Where a river's middle is at a place across, or where the one it joined is, once it has. */
  function heightAt(river: River, x: number, asked = new Set<River>()): number {
    const { course } = river;
    if (course.length === 0) return river.top + river.height / 2;
    if (x > river.to && river.fate === "joins" && !asked.has(river)) {
      asked.add(river);
      const next = byName.get(river.lane.mergedInto!);
      if (next) return heightAt(next, x, asked);
    }
    const step = course[1]![0] - course[0]![0];
    const i = clamp(
      Math.round((x - course[0]![0]) / step),
      0,
      course.length - 1,
    );
    return course[i]![1];
  }

  function run(river: River, asked: ReadonlySet<River>): void {
    if (pathed.has(river)) return;
    const { lane } = river;
    const parent =
      lane.mergedInto && lane.mergedInto !== lane.name
        ? byName.get(lane.mergedInto)
        : undefined;
    const joins = parent && !asked.has(parent) ? parent : undefined;
    // The river it joins is laid first: this one is bent to meet it.
    if (joins) run(joins, new Set([...asked, river]));
    pathed.add(river);

    const cells = [...lane.cells.entries()]
      .map(([on, cell]) => ({ on, cell, index: indexOf.get(on) ?? -1 }))
      .filter((one) => one.index >= 0)
      .sort((a, b) => a.index - b.index);
    if (cells.length === 0) return;
    const first = cells[0]!.index;
    const last = cells[cells.length - 1]!.index;
    river.fate = joins ? "joins" : lane.ended ? "sand" : "sea";

    // How wide it runs on each day, its neighbours taking a little of a great day, so it swells rather than jumps.
    const own = Array.from({ length: count }, () => QUIET);
    for (const one of cells)
      own[one.index] = halfFor(one.cell.facts.length, most);
    const wide = own.map((half, i) =>
      i < first || i > last
        ? QUIET
        : Math.max(
            QUIET,
            half * 0.82 +
              (own[Math.max(first, i - 1)]! + own[Math.min(last, i + 1)]!) *
                0.09,
          ),
    );
    const wideAt = (x: number) => {
      const place = clamp((x - left) / day - 0.5, 0, count - 1);
      const i = Math.floor(place);
      return mix(
        wide[i]!,
        wide[Math.min(count - 1, i + 1)]!,
        smooth(0, 1, place - i),
      );
    };

    const mid = river.top + river.height / 2;
    const next = scattered(lane.name);
    const [a, b, c] = [next() * TAU, next() * TAU, next() * TAU];
    const long = 150 + next() * 60;
    const wander = (x: number) => {
      const free = clamp(river.height / 2 - wideAt(x) - 5, 0, 7);
      return (
        free *
        (Math.sin(x / (long / TAU) + a) * 0.62 +
          Math.sin(x / ((long * 1.9) / TAU) + b) * 0.38)
      );
    };

    river.from = midOf(first) - day / 2 - 12;
    const ended = midOf(last) + day * 0.45;
    let to = shore + MOUTH;
    if (joins) {
      // It joins on the day after its last: the farther it has to come, the steeper it falls, never the later it arrives.
      const far = Math.abs(joins.top + joins.height / 2 - mid);
      to = Math.max(
        ended + day * clamp(0.62 + far / 300, 0.75, 1.4),
        Math.min(joins.from + day, shore),
      );
      to = Math.min(to, shore + MOUTH);
    } else if (lane.ended)
      to = Math.min(ended + Math.max(54, day * 1.1), shore - 8);
    const step = day / (joins ? 8 : 4);
    const steps = Math.max(3, Math.round((to - river.from) / step));
    river.course = Array.from({ length: steps + 1 }, (_, i): Reach => {
      const x = river.from + i * step;
      let half = wideAt(x) * smooth(-0.6, 0.4 * day, x - river.from);
      half = Math.max(half, 1.2);
      let at = mid + wander(x);
      if (joins) {
        const share = smooth(ended, to, x);
        at = mix(at, heightAt(joins, x), share);
        half = mix(half, Math.min(half, 5), share);
      } else if (lane.ended)
        half = mix(half, 0.8, smooth(ended - day * 0.2, to, x));
      else {
        // A mouth opens towards the sea, never into its neighbour's.
        const open = smooth(shore - day * 0.9, shore + 16, x);
        half +=
          open *
          Math.min(9 + half * 0.35, Math.max(3, river.height / 2 - half - 3));
        half *= 1 + 0.05 * Math.sin(x / 19 + c);
      }
      return [x, at, half];
    });
    river.to = river.from + steps * step;
    river.stops = cells.map(({ on, cell, index }) => ({
      day: on,
      cell,
      x: midOf(index),
      y: heightAt(river, midOf(index)),
    }));
    river.water = outline(lane.name, river.course, 1);
    river.deep = outline(lane.name, river.course, 0.6);
    river.bank = lightOn(lane.name, river.course);
    river.current = currents(lane.name, river.course);
  }
  for (const river of rivers) run(river, new Set());

  const months: Chart["months"] = [];
  days.forEach((one, i) => {
    const last = months[months.length - 1];
    if (last && last.day.slice(0, 7) === one.slice(0, 7)) last.width += day;
    else months.push({ day: one, x: left + i * day, width: day });
  });

  // The coast: headlands between the rivers, a bay where each comes out.
  const mouths = rivers
    .filter((river) => river.fate === "sea")
    .map((river) => heightAt(river, shore));
  const rough = makeLayeredNoise(seedOf("coast"), 3);
  const coast: Point[] = [];
  for (let down = horizon; ; down += 9) {
    const here = Math.min(height, down);
    const near = Math.min(99, ...mouths.map((one) => Math.abs(one - here)));
    coast.push([
      shore +
        rough(here / 90, 0.5, 0.5) * 34 +
        rough(here / 23, 4.5, 0.5) * 7 +
        10 -
        20 * Math.exp(-((near / 17) ** 2)),
      here,
    ]);
    if (here >= height) break;
  }

  const roadTop = foot + 8;
  const roadAt = (x: number) =>
    roadTop + roadHeight / 2 + Math.sin(x / 71) * 3 + Math.sin(x / 29) * 1.6;
  return {
    width,
    height,
    day,
    left,
    names,
    plain,
    horizon,
    top,
    foot,
    shore,
    coast,
    months,
    days: days.map((one, i) => ({
      day: one,
      x: midOf(i),
      skipped:
        i > 0
          ? Math.max(
              0,
              Math.round(
                (Date.parse(one) - Date.parse(days[i - 1]!)) / DAY_MS,
              ) - 1,
            )
          : 0,
    })),
    rivers,
    waters: [...pathed].reverse(),
    road:
      taken.length > 0
        ? {
            top: roadTop,
            height: roadHeight,
            line: flowing(
              Array.from(
                { length: Math.ceil((shore - left + 40) / 24) + 1 },
                (_, i): Point => {
                  const x = Math.min(shore, left - 40 + i * 24);
                  return [x, roadAt(x)];
                },
              ),
            ),
            stops: taken.map((one) => {
              const x = midOf(indexOf.get(one)!);
              return { day: one, count: shots.get(one)!, x, y: roadAt(x) };
            }),
          }
        : null,
    narrow,
  };
}

/** A path as the picture's other parts draw it: smooth through its points. */
export { flowing };

/** One day's own water (0.242.0): a river from midnight to midnight, as wide in an hour as much happened in it. */
export interface DayRiver {
  water: string;
  current: string;
  bank: string;
  /** The hours something happened in, each with its strongest kind. */
  marks: { hour: number; x: number; y: number; count: number; kind: string }[];
}

export function drawDay(
  day: string,
  hours: readonly { hour: number; count: number; kind: string }[],
  width: number,
  height: number,
): DayRiver {
  const each = width / 24;
  const wide = Array.from({ length: 24 }, () => 2.2);
  for (const one of hours)
    wide[one.hour] = Math.min(height / 2 - 5, 3 + 2.5 * Math.sqrt(one.count));
  const next = scattered(day);
  const [a, b] = [next() * TAU, next() * TAU];
  const step = Math.max(6, each / 4);
  const last = Math.ceil(width / step);
  const course = Array.from({ length: last + 1 }, (_, i): Reach => {
    const x = Math.min(width, i * step);
    const place = clamp(x / each - 0.5, 0, 23);
    const from = Math.floor(place);
    const half = mix(
      wide[from]!,
      wide[Math.min(23, from + 1)]!,
      smooth(0, 1, place - from),
    );
    const free = clamp(height / 2 - half - 4, 0, 7);
    return [
      x,
      height / 2 +
        free * (Math.sin(x / 47 + a) * 0.6 + Math.sin(x / 83 + b) * 0.4),
      half,
    ];
  });
  return {
    water: outline(day, course, 1),
    current: currents(day, course),
    bank: lightOn(day, course),
    marks: hours.map((one) => {
      const x = (one.hour + 0.5) * each;
      return {
        ...one,
        x,
        y: course[clamp(Math.round(x / step), 0, last)]![1],
      };
    }),
  };
}
