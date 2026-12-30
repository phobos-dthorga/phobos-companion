import type { ChangeModel } from "../change";
import {
  at,
  limb,
  mix,
  pathOf,
  scattered,
  type Point,
} from "../../shell/drawing";
import { armOf, flankOf, type Arm, type Flank } from "./wingBody";
import {
  brightestOf,
  glassOf,
  layMarks,
  levelOf,
  type Strip,
} from "./wingGlass";
import {
  frameOf,
  layOut,
  membraneOf,
  type LaidOut,
  type Membrane,
  type SpanPlace,
  type Tip,
} from "./wingMembrane";
import { placeNames, type NameAsked, type PlacedName } from "./wingNames";
import {
  add,
  band,
  between,
  claw,
  creases,
  far,
  left,
  less,
  shares,
  swell,
  toward,
  type Claw,
} from "./wingShapes";

/**
 * A change as a dragon's stained-glass wing spread open (0.239.0; from the owner's pick of a mock-up, 30 Dec 2026): a folder is the
 * skin between two finger bones, a file a strip of it from the wrist to the edge, a place changed a pane of glass in the strip, and the
 * lines removed the broken part of their pane. Only sums, so it is tested without a screen; `Wing.svelte` draws it.
 */

export type OpenStrip = Strip & {
  hit: string;
  /** The light it throws past the wing's edge, further and stronger where more was added; null where nothing was. */
  light: { d: string; from: Point; to: Point; strength: number } | null;
};

/** The skin of one group, behind its glass. */
export type Skin = {
  group: number;
  tone: number;
  d: string;
  /** From the wrist to the edge. */
  long: number;
  /** How far it turns as the wing opens, in degrees. */
  turn: number;
};

export type Finger = {
  rib: boolean;
  shape: string;
  /** The line down its middle, where it creases the glass. */
  middle: string;
  shine: string;
  shade: string;
  creases: string;
  claw: Claw | null;
  turn: number;
};

export type OpenWing = {
  width: number;
  height: number;
  scale: number;
  letter: number;
  wrist: Point;
  strips: OpenStrip[];
  skins: Skin[];
  fingers: Finger[];
  names: PlacedName[];
  arm: Arm;
  flank: Flank;
  /** The sun behind the wing: in the middle of all that was added. */
  sun: { x: number; y: number; r: number };
  stars: { x: number; y: number; r: number; faint: number }[];
};

/** Every bone starts from here as the wing opens, folded back along the arm. */
const CLOSED = Math.PI * 0.62;

export function openWing(
  model: ChangeModel,
  groupNames: readonly string[],
  width: number,
  height: number,
): OpenWing {
  const frame = frameOf(width, height);
  const { scale, wrist, letter } = frame;
  const skin = membraneOf(frame);
  const laid = layOut(model, skin);
  const strips = stripsOf(model, skin, laid);
  layMarks(strips, false);
  const arm = armOf(skin, laid);
  const flank = flankOf(skin, arm.armpit);

  const bones = laid.tips
    .filter((tip) => tip.kind !== "body")
    .map((tip) => {
      const { to } = skin.line(tip.s);
      const angle = Math.atan2(to[1] - wrist[1], to[0] - wrist[0]);
      return { tip, turn: Math.round((CLOSED - angle) * 57.3) };
    });
  const turnNear = (s: number) =>
    bones.reduce((near, one) =>
      Math.abs(one.tip.s - s) < Math.abs(near.tip.s - s) ? one : near,
    ).turn;

  const { lit, x, y } = strips.reduce(
    (sum, { tone, file: { additions } }) => {
      const [px, py] = skin.point(tone, 0.72);
      return {
        lit: sum.lit + additions,
        x: sum.x + px * additions,
        y: sum.y + py * additions,
      };
    },
    { lit: 0, x: 0, y: 0 },
  );
  const roll = scattered(model.files.map((file) => file.path).join());
  return {
    width,
    height,
    scale,
    letter,
    wrist,
    strips,
    skins: laid.spans.map((span) => skinOf(span, skin, laid, turnNear)),
    fingers: bones.map(({ tip, turn }) => fingerOf(tip, turn, skin)),
    names: namesOf(model, groupNames, skin, laid, flank),
    arm,
    flank,
    sun: {
      x: lit > 0 ? x / lit : width * 0.6,
      y: lit > 0 ? y / lit : height * 0.5,
      r: Math.min(width * 0.42, height * 0.95),
    },
    stars: Array.from({ length: Math.round((width * height) / 9000) }, () => ({
      x: roll() * width,
      y: roll() * height * 0.9,
      r: 0.4 + roll() * 1.1,
      faint: 0.12 + roll() * 0.5,
    })),
  };
}

function stripsOf(
  { files }: ChangeModel,
  skin: Membrane,
  laid: LaidOut,
): OpenStrip[] {
  const { scale } = skin.frame;
  const brightest = brightestOf(files);
  const mostAdded = files.reduce(
    (most, file) => Math.max(most, file.additions),
    1,
  );
  return laid.strips.map(({ file: index, group, from, to }) => {
    const file = files[index]!;
    const tone = (from + to) / 2;
    const line = skin.line(tone);
    const place = laid.placeIn(from, to);
    const glass = glassOf(
      file,
      place,
      line.long * (laid.ends(tone) - laid.begins(line)),
      2.1 * scale,
      brightest,
    );
    return {
      ...glass,
      file,
      group,
      tone,
      marks: [],
      hit: pathOf(glass.outline),
      light:
        file.additions > 0
          ? lightOf(skin, laid, from, to, levelOf(file.additions, mostAdded))
          : null,
    };
  });
}

function lightOf(
  skin: Membrane,
  laid: LaidOut,
  from: number,
  to: number,
  level: number,
): OpenStrip["light"] {
  const { scale } = skin.frame;
  const long = (46 + 190 * level) * scale;
  const wide = far(
    skin.point(from, laid.ends(from)),
    skin.point(to, laid.ends(to)),
  );
  const steps = Math.max(2, Math.ceil(wide / (26 * scale)));
  const near: Point[] = [];
  const out: Point[] = [];
  for (const share of shares(steps)) {
    const s = mix(from, to, share);
    const end = laid.ends(s);
    const line = skin.line(s);
    const start = skin.point(s, end - 0.02, line);
    const way = toward(
      skin.point(s, end - 0.06, line),
      skin.point(s, end, line),
    );
    near.push(start);
    out.push(add(start, way, long));
  }
  return {
    d: pathOf([...near, ...[...out].reverse()]),
    from: between(near[0]!, near.at(-1)!, 0.5),
    to: between(out[0]!, out.at(-1)!, 0.5),
    strength: 0.2 + 0.48 * Math.pow(level, 1.6),
  };
}

function skinOf(
  { group, from, to, wide }: SpanPlace,
  skin: Membrane,
  laid: LaidOut,
  turnNear: (s: number) => number,
): Skin {
  const place = laid.placeIn(from, to);
  const tone = (from + to) / 2;
  const along = shares(18);
  const edge = shares(Math.max(12, Math.round(wide / 6)));
  return {
    group,
    tone,
    d: pathOf([
      ...along.map((share) => place(0, share)),
      ...edge.slice(1).map((share) => place(share, 1)),
      ...along.slice(1).map((share) => place(1, 1 - share)),
      ...shares(4)
        .slice(1, -1)
        .map((share) => place(1 - share, 0)),
    ]),
    long: skin.line(tone).long,
    turn: turnNear(tone),
  };
}

/** Where a finger has its two knuckles, and the creases round each. */
const KNUCKLES = [0.36, 0.69];
const ROUND_KNUCKLES = [0.335, 0.36, 0.385, 0.67, 0.69, 0.71];
/** A bone is drawn in short steps near its knuckles, where its width changes, and long ones between them. */
const ALONG_BONE = [
  ...shares(18),
  ...KNUCKLES.flatMap((knuckle) =>
    [-3, -2, -1, 0, 1, 2, 3].map((step) => knuckle + step * 0.016),
  ),
].sort((a, b) => a - b);

function fingerOf({ s, kind }: Tip, turn: number, skin: Membrane): Finger {
  const { scale, wrist } = skin.frame;
  const line = skin.line(s);
  const rib = kind === "rib";
  const lead = kind === "lead";
  const stout = lead ? 1.35 : rib ? 0.42 : 1;
  const points = ALONG_BONE.map((u) => skin.point(s, u, line));
  const halfAt = (u: number) =>
    scale *
    stout *
    (mix(7.6, 1.5, Math.pow(u, 0.75)) +
      2.6 * swell(u, KNUCKLES[0]!, 0.028) +
      1.9 * swell(u, KNUCKLES[1]!, 0.022));
  /** The same by the place among the uneven points. */
  const half = (share: number) =>
    halfAt(ALONG_BONE[Math.round(share * (ALONG_BONE.length - 1))]!);
  const folds = lead
    ? [...shares(21).map((share) => 0.05 + share * 0.2625), ...ROUND_KNUCKLES]
    : [0.09, 0.115, 0.14, ...ROUND_KNUCKLES];
  const end = toward(skin.point(s, 0.97, line), line.to);
  const even = shares(100).map((u) => skin.point(s, u, line));
  return {
    rib,
    shape: pathOf(limb(points, half)),
    middle: `M${at(wrist)}Q${at(line.bend)} ${at(line.to)}`,
    shine: band(points, half, 0.62, 0.2),
    shade: band(points, half, -0.15, -1),
    creases: rib ? "" : creases(even, halfAt, folds),
    claw: rib
      ? null
      : claw(
          add(line.to, end, -3 * scale),
          end,
          19 * scale * stout,
          3.4 * scale * Math.sqrt(stout),
          lead ? -0.3 : -0.2,
        ),
    turn,
  };
}

function namesOf(
  { groups }: ChangeModel,
  groupNames: readonly string[],
  skin: Membrane,
  laid: LaidOut,
  flank: Flank,
): PlacedName[] {
  const { width, height, letter, totals, scale } = skin.frame;
  const asked = laid.spans.map(({ group, from, to, wide }): NameAsked => {
    // Under the widest notch of its span; the first of them where they are alike.
    const inside = laid.tips
      .map(({ s }) => s)
      .filter((s) => s > from - 1e-6 && s < to + 1e-6);
    const notches = inside.slice(1).map((end, i) => ({
      middle: (inside[i]! + end) / 2,
      wide: far(skin.rim(inside[i]!), skin.rim(end)),
    }));
    const notch = notches.reduce((most, one) =>
      one.wide > most.wide * 1.02 ? one : most,
    );
    const end = laid.ends(notch.middle);
    const start = skin.point(notch.middle, end);
    const starts = [
      {
        from: start,
        outward: toward(skin.point(notch.middle, end - 0.05), start),
        price: 0,
      },
    ];
    // The outermost folder may be named above the leading bone instead, where there is no room under its edge.
    if (to === 1)
      for (const u of [0.45, 0.6, 0.75])
        starts.push({
          from: skin.point(1, u),
          outward: left(toward(skin.point(1, u - 0.05), skin.point(1, u))),
          price: 120,
        });
    return {
      group,
      words: groupNames[group] ?? "",
      count: groups[group]!.files.length,
      starts,
      span: wide,
      at: notch.middle,
    };
  });
  const outline = [
    ...shares(300).map((s) => skin.point(s, laid.ends(s))),
    ...shares(30).map((share) => skin.point(1, 1 - share)),
    ...shares(30).map((share) => skin.point(0, share)),
  ];
  const claws = laid.tips
    .filter((tip) => tip.kind !== "body")
    .flatMap(({ s }) => {
      const { to } = skin.line(s);
      const way = less(to, skin.point(s, 0.95));
      return shares(3).map((share) =>
        add(to, toward([0, 0], way), share * 21 * scale),
      );
    });
  return placeNames(asked, {
    width,
    height,
    letter,
    totals,
    outline,
    claws,
    flank: flank.points,
  });
}
