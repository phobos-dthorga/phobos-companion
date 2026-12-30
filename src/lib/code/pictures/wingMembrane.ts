import type { ChangeModel } from "../change";
import { clamp, mix, smooth, through, type Point } from "../../shell/drawing";
import { orderOf, weightOf, type Place } from "./wingGlass";
import {
  add,
  between,
  far,
  left,
  less,
  runningTotals,
  shares,
  stepAt,
  toward,
  totalAt,
} from "./wingShapes";

/**
 * The open wing's skin (0.239.0): where its bones and its edge run for a stage of this size, and where along the edge each file's strip
 * lies so that its glass is as large as its lines are many. A place on the wing is two numbers: `s`, from the body (0) to the leading
 * edge (1), and `u`, from the wrist (0) to the edge (1).
 */

export type Frame = {
  width: number;
  height: number;
  /** How large the dragon is drawn: 1 on a stage of about 1500 by 555. */
  scale: number;
  /** The size of a name's letters. */
  letter: number;
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  hip: Point;
  /** The wing's edge, from the hip to its leading tip, before the glass is cut back between the bones. */
  edge: Point[];
  /** The leading bone stays below this. */
  top: number;
  /** Where the picture's totals stand, in the top left corner. */
  totals: { width: number; height: number };
};

/** Narrower than this, the totals are one line along the top and the dragon is drawn smaller. */
const NARROW = 500;

export function frameOf(width: number, height: number): Frame {
  if (width < NARROW) {
    const scale = clamp(Math.min(width / 900, height / 640), 0.3, 0.6);
    return {
      width,
      height,
      scale,
      letter: 13,
      shoulder: [width * 0.045, height * 0.66],
      elbow: [width * 0.15, height * 0.5],
      wrist: [width * 0.235, Math.max(74, height * 0.25)],
      hip: [width * 0.09, height * 0.76],
      edge: through<Point>(
        [
          [width * 0.09, height * 0.76],
          [width * 0.26, height * 0.77],
          [width * 0.45, height * 0.81],
          [width * 0.64, height * 0.82],
          [width * 0.81, height * 0.77],
          [width * 0.92, height * 0.62],
          [width - 16, height * 0.42],
        ],
        40,
      ),
      top: 52,
      totals: { width, height: 40 },
    };
  }
  const roomy = smooth(NARROW, 1000, width);
  const scale = clamp(
    Math.min(width / 1500, height / 555),
    mix(0.5, 0.72, roomy),
    1.5,
  );
  /** On a low stage the dragon crouches further down and out, so its back stays clear of the totals above it. */
  const crouch = 1 - smooth(330, 470, height);
  const foot = height - mix(100, 72, crouch);
  const low = (x: number) =>
    mix(
      foot,
      height - 46 - 14 * scale,
      smooth(540, Math.max(760, width * 0.6), x),
    );
  const hip: Point = [
    Math.max(mix(154, 140, roomy), width * 0.105) + crouch * 40 * roomy,
    Math.min(height * mix(0.82, 0.86, crouch), foot),
  ];
  return {
    width,
    height,
    scale,
    letter: clamp(Math.round(15 * scale), 13, 19),
    shoulder: [
      Math.max(mix(98, 48, roomy), width * 0.062) + crouch * 34 * roomy,
      height * mix(0.69, 0.93, crouch),
    ],
    elbow: [
      Math.max(mix(192, 214, roomy), width * 0.172) + crouch * 14 * roomy,
      height * mix(0.55, 0.64, crouch),
    ],
    wrist: [
      Math.max(mix(250, 290, roomy), width * 0.292),
      Math.max(62, height * 0.135, width < 900 ? 92 : 0),
    ],
    hip,
    edge: through<Point>(
      [
        hip,
        [width * 0.27, low(width * 0.27)],
        [width * 0.45, low(width * 0.45)],
        [width * 0.63, low(width * 0.63)],
        [width * 0.8, height * 0.86],
        [width * 0.92, height * 0.665],
        [width - Math.max(46, 36 * scale), height * 0.44],
      ],
      40,
    ),
    // A window no wider than this may have its totals in one line, as a narrow one does.
    top: width < 900 ? 52 : 20 * scale,
    totals: { width: 180, height: 238 },
  };
}

/** A line of the skin from the wrist to the edge: a bow through `bend`. */
export type SkinLine = { to: Point; bend: Point; long: number };

export type Membrane = {
  frame: Frame;
  /** The point of the uncut edge at `s`. */
  rim: (s: number) => Point;
  line: (s: number) => SkinLine;
  point: (s: number, u: number, line?: SkinLine) => Point;
};

export function membraneOf(frame: Frame): Membrane {
  const { edge, wrist } = frame;
  const run = runningTotals(edge.length - 1, (i) =>
    far(edge[i]!, edge[i - 1]!),
  );
  const reach = run.at(-1)!;
  const rim = (s: number): Point => {
    const step = stepAt(run, clamp(s, 0, 1) * reach);
    const i = Math.min(edge.length - 2, Math.floor(step));
    return between(edge[i]!, edge[i + 1]!, step - i);
  };
  let arch = 1;
  /** How far a line bows to its leading side, as a share of its length: along the arm at the body, and far out at the leading edge. */
  const bow = (s: number) =>
    s < 0.3
      ? mix(0.07, 0.05, smooth(0, 0.3, s))
      : mix(0.05, 0.112, smooth(0.3, 1, s)) * mix(1, arch, smooth(0.3, 1, s));
  const line = (s: number): SkinLine => {
    const to = rim(s);
    const long = far(wrist, to);
    const middle = between(wrist, to, 0.46);
    return {
      to,
      long,
      bend: add(middle, left(toward(wrist, to)), bow(s) * 2 * long),
    };
  };
  const point = (s: number, u: number, { to, bend } = line(s)): Point => {
    const [a, b, c] = [(1 - u) * (1 - u), 2 * (1 - u) * u, u * u];
    return [
      a * wrist[0] + b * bend[0] + c * to[0],
      a * wrist[1] + b * bend[1] + c * to[1],
    ];
  };
  /** On a very wide stage the leading bone is drawn flatter, so its arch stays in the picture. */
  const highest = () => Math.min(...shares(20).map((u) => point(1, u)[1]));
  while (arch > -0.4 && highest() < frame.top) arch -= 0.04;
  return { frame, rim, line, point };
}

/** Where one file's strip lies along the wing's edge. */
export type StripPlace = {
  file: number;
  group: number;
  from: number;
  to: number;
};
export type SpanPlace = {
  group: number;
  from: number;
  to: number;
  wide: number;
};
/** A point of the wing's edge: where a bone ends, or a thinner rib. */
export type Tip = { s: number; kind: "body" | "bone" | "rib" | "lead" };

export type LaidOut = {
  strips: StripPlace[];
  spans: SpanPlace[];
  tips: Tip[];
  /** How far down a line of the skin its glass begins and ends: the edge is cut back in a scallop between two tips. */
  begins: (line: SkinLine) => number;
  ends: (s: number) => number;
  /** The points between two places along the edge, across and along by area. */
  placeIn: (from: number, to: number) => Place;
};

const SLICES = 400;
const PARTS = 12;

/** The area of a narrow four-sided piece of skin. */
const areaOf = (a: Point, b: Point, c: Point, d: Point): number =>
  Math.abs((c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0])) / 2;

/**
 * Where the strips lie. The eye takes in both a strip's area and its width, and strips are twice as long at the leading edge, so a
 * strip is measured mostly by its area and partly by its width: by area alone, a one-line file out there would be a thread too thin to
 * press. The scallops take some glass away and lie where the groups end, so it is worked out three times over, each time nearer.
 */
export function layOut(model: ChangeModel, skin: Membrane): LaidOut {
  const { scale } = skin.frame;
  const order = orderOf(model);
  const heaviness = model.files.reduce((sum, file) => sum + weightOf(file), 0);

  const lines = shares(SLICES).map((s) => skin.line(s));
  const grid = lines.map((line, i) =>
    shares(PARTS).map((u) => skin.point(i / SLICES, u, line)),
  );
  const areas = lines
    .slice(1)
    .map((_, i) =>
      runningTotals(PARTS, (part) =>
        areaOf(
          grid[i]![part - 1]!,
          grid[i + 1]![part - 1]!,
          grid[i + 1]![part]!,
          grid[i]![part]!,
        ),
      ),
    );
  /** How wide the skin is seen from its wrist: its edge, as far as it runs across the lines. */
  const widths = runningTotals(SLICES, (i) => {
    const s = (i - 0.5) / SLICES;
    const along = toward(skin.point(s, 0.93), skin.point(s, 1));
    const step = less(lines[i]!.to, lines[i - 1]!.to);
    return Math.abs(along[0] * step[1] - along[1] * step[0]);
  });
  const allWide = widths.at(-1)!;

  const begins = (line: SkinLine) => (52 * scale) / line.long;
  let tips: Tip[] = [
    { s: 0, kind: "body" },
    { s: 1, kind: "lead" },
  ];
  let notches: { from: number; to: number; deep: number }[] = [];
  const cutNotches = () =>
    tips.slice(1).map((tip, i) => {
      const from = tips[i]!.s;
      const long = skin.line((from + tip.s) / 2).long;
      const wide = far(skin.rim(from), skin.rim(tip.s));
      return {
        from,
        to: tip.s,
        deep: Math.min(wide * 0.3, long * 0.15, 86 * scale) / long,
      };
    });
  const ends = (s: number) => {
    const notch = notches.find((one) => s <= one.to) ?? notches.at(-1)!;
    const across = clamp((s - notch.from) / (notch.to - notch.from || 1), 0, 1);
    return 1 - notch.deep * Math.pow(Math.sin(Math.PI * across), 0.85);
  };

  let strips: StripPlace[] = [];
  let spans: SpanPlace[] = [];
  for (let pass = 0; pass < 3; pass++) {
    const glass = runningTotals(SLICES, (i) => {
      const s = (i - 0.5) / SLICES;
      const upTo = (u: number) => totalAt(areas[i - 1]!, u * PARTS);
      const area =
        upTo(notches.length > 0 ? ends(s) : 1) - upTo(begins(lines[i]!));
      return (
        Math.pow(Math.max(1e-3, area), 0.65) *
        Math.pow(widths[i]! - widths[i - 1]!, 0.35)
      );
    });
    const all = glass.at(-1)!;
    const reach = (amount: number) => stepAt(glass, amount) / SLICES;
    const gap = (all * 7 * scale) / allWide;
    const free = all - gap * (order.length + 0.5);
    let laid = gap / 2;
    strips = [];
    spans = [];
    order.forEach(({ group, files }, place) => {
      const start = laid;
      for (const file of files) {
        const share = (free * weightOf(model.files[file]!)) / heaviness;
        strips.push({
          file,
          group,
          from: reach(laid),
          to: reach(laid + share),
        });
        laid += share;
      }
      const from = place === 0 ? 0 : reach(start - gap / 2);
      const to = place === order.length - 1 ? 1 : reach(laid + gap / 2);
      const wide =
        totalAt(widths, to * SLICES) - totalAt(widths, from * SLICES);
      spans.push({ group, from, to, wide });
      laid += gap;
    });
    tips = tipsOf(spans, strips, allWide);
    notches = cutNotches();
  }

  const placeIn = (from: number, to: number): Place => {
    const kept = new Map<
      number,
      { line: SkinLine; begin: number; end: number }
    >();
    return (across, along) => {
      const s = mix(from, to, across);
      let here = kept.get(s);
      if (!here) {
        const line = skin.line(s);
        here = { line, begin: begins(line), end: ends(s) };
        kept.set(s, here);
      }
      // The skin widens from the wrist, so equal areas lie at the roots of equal steps.
      const [a, b] = [here.begin * here.begin, here.end * here.end];
      return skin.point(s, Math.sqrt(mix(a, b, along)), here.line);
    };
  };
  return { strips, spans, tips, begins, ends, placeIn };
}

/** A bone at each border between groups; in a very wide group a thinner rib too, only ever between two files. */
function tipsOf(
  spans: readonly SpanPlace[],
  strips: readonly StripPlace[],
  allWide: number,
): Tip[] {
  const CLOSEST = 0.045;
  const tips: Tip[] = [{ s: 0, kind: "body" }];
  for (const { group, from, to, wide } of spans) {
    const ribs = Math.floor(wide / (allWide * 0.27));
    const borders = strips
      .filter((strip) => strip.group === group)
      .slice(1)
      .map((strip) => strip.from)
      .filter((s) => s - from > CLOSEST && to - s > CLOSEST);
    for (let i = 1; i <= ribs; i++) {
      const wanted = mix(from, to, i / (ribs + 1));
      const [near] = borders.sort(
        (a, b) => Math.abs(a - wanted) - Math.abs(b - wanted),
      );
      if (
        near !== undefined &&
        Math.abs(near - wanted) < ((to - from) * 0.6) / (ribs + 1) &&
        near - tips.at(-1)!.s > CLOSEST
      )
        tips.push({ s: near, kind: "rib" });
    }
    tips.push({ s: to, kind: to === 1 ? "lead" : "bone" });
  }
  return tips;
}
