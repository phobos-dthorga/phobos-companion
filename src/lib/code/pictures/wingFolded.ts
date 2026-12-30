import type { ChangeModel, FilePart } from "../change";
import {
  at,
  clamp,
  limb,
  mix,
  pathOf,
  smooth,
  type Point,
} from "../../shell/drawing";
import {
  brightestOf,
  glassOf,
  layMarks,
  levelOf,
  orderOf,
  weightOf,
  type Place,
  type Strip,
} from "./wingGlass";
import {
  band,
  between,
  claw,
  shares,
  swell,
  toward,
  unit,
  type Claw,
} from "./wingShapes";

/**
 * The same wing closed (0.239.0): a strip over the code shown, its arm along the top and the glass hanging from it, every file still
 * where it was in the order from the body to the tip. The file whose code is shown slides out of the run, wide enough to see; the wing
 * parts to let it, so its neighbours can still be pressed.
 */

export type FoldedStrip = Strip & {
  hit: string;
  /** Its two sides under the arm. */
  from: number;
  to: number;
  /** How much was added beside the file with most, 0 to 1: how strongly it glows. */
  share: number;
};

export type FoldedWing = {
  width: number;
  height: number;
  /** The arm's two ends. */
  start: number;
  end: number;
  brightest: number;
  strips: FoldedStrip[];
  skins: { group: number; d: string }[];
  fingers: { shape: string; shine: string; shade: string; claw: Claw }[];
  arm: {
    shape: string;
    shine: string;
    shade: string;
    scales: string;
    tip: Claw;
  };
};

/** The strip out of the run, with the claw that points at it. */
export type RaisedStrip = Strip & {
  hit: string;
  pointer: Claw;
  /** Its place in the run, which says its shade. */
  run: number;
};

/** Room between two groups, where a bone hangs. */
const GAP = 7;
/** How far a strip leans toward the tip by its foot. */
const LEAN = 13;
/** The strip of the file shown is at least this wide, however few its lines. */
const SEEN = 26;

/** The arm's line, a little arched and falling toward the tip; and half how thick it is there, with a knob at its end. */
function armAlong(start: number, end: number) {
  const along = (x: number) => clamp((x - start) / (end - start), 0, 1);
  return {
    along,
    top: (x: number) =>
      mix(19, 27, along(x) * along(x)) -
      5 * Math.sin(Math.PI * Math.min(1, along(x) * 1.4)),
    /** It comes down out of the picture's left side, so its line begins a little outside. */
    from: -12,
    to: end + 4,
    half: (share: number) =>
      mix(9.2, 3.6, smooth(0, 0.8, share)) + 2 * swell(share, 1, 0.012),
  };
}

/** The wing closed; `chosen` is the path of the file whose code is shown. */
export function foldedWing(
  model: ChangeModel,
  width: number,
  height: number,
  chosen: string | null,
): FoldedWing {
  const { files } = model;
  const start = width < 700 ? 18 : 34;
  const end = width - 44;
  const order = orderOf(model);
  const heaviness = files.reduce((sum, file) => sum + weightOf(file), 0);
  const free = end - start - GAP * (order.length + 1) - LEAN - 1;
  const shown = files.find((file) => file.path === chosen);
  const own = shown ? (free * weightOf(shown)) / heaviness : 0;
  /** What the others give up, each its share, where the file shown would be too thin to see. */
  const given = shown && own < SEEN ? (free - SEEN) / (free - own) : 1;
  const wideOf = (file: FilePart) =>
    given < 1 && file === shown
      ? SEEN
      : (given * free * weightOf(file)) / heaviness;
  const { along, top } = armAlong(start, end);
  /** How long the glass hangs from the arm, shorter at both ends. */
  const deep = (x: number) =>
    mix(60, 47, Math.pow(along(x), 1.7)) -
    14 * Math.pow(1 - smooth(0, 0.05, along(x)), 2);

  let laid = start + GAP;
  const spans = order.map((one) => {
    const from = laid;
    const strips = one.files.map((index) => {
      const file = files[index]!;
      const left = laid;
      laid += wideOf(file);
      return { file, from: left, to: laid };
    });
    const span = { group: one.group, from, to: laid, strips };
    laid += GAP;
    return span;
  });

  /** Points between two sides, the foot cut back in a scallop across the whole span. */
  const placeIn =
    (span: { from: number; to: number }, from: number, to: number): Place =>
    (across, down) => {
      const x = mix(from, to, across);
      const over = clamp((x - span.from) / (span.to - span.from || 1), 0, 1);
      const cut =
        Math.min(9, (span.to - span.from) * 0.16) * Math.sin(Math.PI * over);
      return [x + LEAN * down * down, top(x) + 2 + down * (deep(x) - cut)];
    };

  const brightest = brightestOf(files);
  const mostAdded = files.reduce(
    (most, file) => Math.max(most, file.additions),
    1,
  );
  const strips = spans.flatMap((span) =>
    span.strips.map(({ file, from, to }): FoldedStrip => {
      const middle = (from + to) / 2;
      const place = placeIn(span, from, to);
      const glass = glassOf(file, place, deep(middle), 1.6, brightest);
      return {
        ...glass,
        file,
        group: span.group,
        from,
        to,
        tone: along(middle),
        share: levelOf(file.additions, mostAdded),
        marks: [],
        hit: pathOf(glass.outline),
      };
    }),
  );
  layMarks(strips, true);

  return {
    width,
    height,
    start,
    end,
    brightest,
    strips,
    skins: spans.map((span) => {
      const place = placeIn(span, span.from - GAP / 2, span.to + GAP / 2);
      const down = shares(6);
      const across = shares(Math.max(4, Math.round((span.to - span.from) / 8)));
      return {
        group: span.group,
        d: pathOf([
          ...down.map((share) => place(0, share)),
          ...across.slice(1).map((share) => place(share, 1)),
          ...down.slice(1).map((share) => place(1, 1 - share)),
        ]),
      };
    }),
    fingers: spans.map((span) => {
      const x = span.to + GAP / 2;
      const points = shares(12).map((down): Point => [
        x + LEAN * down * down,
        top(x) + down * (deep(x) + 3),
      ]);
      const half = (down: number) =>
        mix(3.4, 1.3, down) + 1.3 * swell(down, 0.45, 0.07);
      const foot = points.at(-1)!;
      return {
        shape: pathOf(limb(points, half)),
        shine: band(points, half, 0.62, 0.1),
        shade: band(points, half, -0.2, -1),
        claw: claw(foot, toward(points.at(-2)!, foot), 9, 2.1, -0.3),
      };
    }),
    arm: foldedArm(start, end),
  };
}

function foldedArm(start: number, end: number): FoldedWing["arm"] {
  const { top, half, from: outside, to: tip } = armAlong(start, end);
  const points = shares(60).map((share): Point => {
    const x = mix(outside, tip, share);
    const bend = Math.pow(Math.max(0, start + 26 - x), 2) * 0.0052;
    return [x, top(clamp(x, start, end)) + bend];
  });
  let scales = "";
  for (let x = 2, row = 0; x < end - 6; row++) {
    const share = (x - outside) / (tip - outside);
    const step = Math.min(59, Math.floor(share * 60));
    const [, y] = between(points[step]!, points[step + 1]!, share * 60 - step);
    const size = half(share);
    const inside = (across: number) => clamp(across, -size * 0.9, size * 0.9);
    for (let i = row % 2 ? -0.5 : 0; i < 2; i++) {
      const from = inside(size * (i - 1));
      const to = inside(size * i);
      if (to > from)
        scales += `M${at([x, y + from])}Q${at([x - size * 1.05, y + (from + to) / 2])} ${at([x, y + to])}`;
    }
    x += size * 0.95;
  }
  return {
    shape: pathOf(limb(points, half)),
    shine: band(points, half, 0.66, 0.3),
    shade: band(points, half, -0.3, -1),
    scales,
    tip: claw([end + 3, top(end)], unit([1, 0.16]), 26, 4.4, -0.34),
  };
}

/**
 * The strip of the file shown, out of the run and longer than its neighbours. A narrow one comes out over the arm too, so it is found at
 * a glance; a wide one is found anyway, and would hide the arm.
 */
export function raisedStrip(
  { start, end, brightest, strips }: FoldedWing,
  path: string | null,
): RaisedStrip | null {
  const run = strips.findIndex((strip) => strip.file.path === path);
  const mine = strips[run];
  if (!mine) return null;
  const { file, group, tone, from, to } = mine;
  const arm = armAlong(start, end);
  const under = smooth(80, 200, to - from);
  const head = (x: number) => {
    const share = (x - arm.from) / (arm.to - arm.from);
    return mix(13, arm.top(x) + arm.half(share) + 1.5, under);
  };
  const place: Place = (across, down) => {
    const x = mix(from, to, across);
    const foot = 85 - 3 * Math.sin(Math.PI * across);
    return [x + LEAN * down * down, mix(head(x), foot, down)];
  };
  const glass = glassOf(file, place, 72, 2.2, brightest);
  const middle = (from + to) / 2;
  const raised: RaisedStrip = {
    ...glass,
    file,
    group,
    tone,
    marks: [],
    hit: pathOf(glass.outline),
    run,
    pointer: claw([middle, head(middle) - 12], [0, 1], 11, 6, 0),
  };
  layMarks([raised], true);
  return raised;
}
