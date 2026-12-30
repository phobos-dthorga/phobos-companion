import { mix, type Point } from "../../shell/drawing";
import {
  bodyOf,
  creatureOf,
  edgeOf,
  scalesOf,
  stripOf,
  type Creature,
  type Scales,
  type Stop,
} from "./hoardBody";
import {
  between,
  bowed,
  bowedThrough,
  curved,
  traced,
  type Bend,
} from "./hoardPen";

/**
 * The dragon round the hoard (0.239.0): lying along the cave with a wing folded over its back while the picture is open, and stretched
 * out behind the piles while it is folded away. Geometry only.
 */
export type Head = { x: number; y: number; scale: number };
export type Fin = { x: number; y: number; scale: number; turn: number };

export type Limb = {
  shape: string;
  scales: Scales;
  warm: string;
  /** Its two edges: the shadow where it folds in, and the light along its front. */
  back: string;
  front: string;
  toes: { claw: string; x: number; y: number; r: number }[];
  /** It grows out of the body between these two places. */
  root: Point;
  knee: Point;
};

export type Wing = {
  skin: string;
  /** The folds between the fingers, the first the most in shadow. */
  folds: string[];
  fingers: string[];
  arm: string;
  claw: string;
  veins: string;
  hem: string;
  /** How far each finger's shadow falls, softest first. */
  shadows: number[];
};

export type LyingDragon = {
  creature: Creature;
  fin: Fin;
  head: Head;
  wing: Wing;
  rear: Limb;
  fore: Limb;
  /** About 1 on the stage it was drawn for: a line's width follows it. */
  unit: number;
  /** Below its chin, and how far left that reaches: a gem there stays under it. */
  chin: { from: number; y: number };
};

/** How far apart, in its own pixels, the edge of the head's drawing is from its middle. */
const SNOUT = 104;
const NAPE = 102;

/** A curved outline as places close enough together to ask what lies inside it. */
function outlined(start: Point, bends: readonly Bend[]): Point[] {
  const places: Point[] = [start];
  let from = start;
  for (const [aside, end] of bends) {
    for (let step = 1; step <= 8; step++) {
      const share = step / 8;
      places.push(
        between(between(from, aside, share), between(aside, end, share), share),
      );
    }
    from = end;
  }
  return places;
}

function inside(outline: readonly Point[], [x, y]: Point): boolean {
  let within = false;
  outline.forEach(([ax, ay], i) => {
    const [bx, by] = outline[(i + 1) % outline.length]!;
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay))
      within = !within;
  });
  return within;
}

/** The wing folded along its flank: the arm up to the wrist, then the long fingers laid back over the body. */
function wingOf(place: (x: number, y: number) => Point, unit: number) {
  const shoulder = place(0.72, 0.5);
  const wrist = place(0.672, 0.055);
  const elbow = place(0.645, 0.8);
  const tips = [
    place(0.215, 0.47),
    place(0.3, 0.68),
    place(0.405, 0.8),
    place(0.52, 0.85),
  ];
  /** How far each finger bows, and how deep the skin hangs between it and the next. */
  const bows = [0.13, 0.1, 0.06, 0.02];
  const hangs = [0.3, 0.26, 0.26, 0.24];

  const armBend = bowed(shoulder, wrist, 0.12);
  const hem: [Point, number][] = [...tips.slice(1), elbow].map((tip, i) => [
    tip,
    -hangs[i]!,
  ]);
  const outline: Bend[] = [
    armBend,
    bowed(wrist, tips[0]!, -bows[0]!),
    ...bowedThrough(tips[0]!, hem),
    bowed(elbow, shoulder, 0),
  ];
  // The bands that draw the skin together between the fingers, each bowed like the wing's own hem.
  const veins = tips.slice(1).flatMap((tip, i) =>
    [0.4, 0.58, 0.76, 0.9].map((share) => {
      const from = between(wrist, tips[i]!, share);
      const to = between(wrist, tip, Math.min(0.98, share + 0.05));
      const drawn = between(between(from, to, 0.5), wrist, 0.13);
      return curved(from, [[drawn, to]], false);
    }),
  );
  const [x, y] = wrist;
  const wing: Wing = {
    skin: curved(shoulder, outline),
    folds: tips
      .slice(1)
      .map((tip, i) =>
        curved(wrist, [
          bowed(wrist, tips[i]!, -bows[i]!),
          bowed(tips[i]!, tip, -hangs[i]!),
          bowed(tip, wrist, bows[i + 1]!),
        ]),
      ),
    fingers: tips.map((tip, i) =>
      curved(wrist, [bowed(wrist, tip, -bows[i]!)], false),
    ),
    arm: curved(shoulder, [armBend], false),
    claw: curved(
      [x - 7 * unit, y + 4 * unit],
      [
        [
          [x + 2 * unit, y - 20 * unit],
          [x + 24 * unit, y - 22 * unit],
        ],
        [
          [x + 10 * unit, y - 8 * unit],
          [x + 8 * unit, y + 6 * unit],
        ],
      ],
    ),
    veins: veins.join(""),
    hem: curved(tips[0]!, bowedThrough(tips[0]!, hem), false),
    shadows: [16, 11, 6].map((far) => far * unit),
  };
  return { wing, outline: outlined(shoulder, outline) };
}

function limbOf(
  stops: readonly Stop[],
  name: string,
  hidden: (place: Point) => boolean,
): Limb {
  const limb = bodyOf(stops);
  const [x, y, r] = stops.at(-1)!;
  const [root, knee] = [stops[1]!, stops[3]!];
  /** 1 where the foot points right. */
  const way = Math.sign(x - stops[0]![0]);
  return {
    shape: stripOf(limb, 0, 1),
    scales: scalesOf(limb, { rows: 8, sides: [-0.93, 0.93], hidden }, name),
    warm: stripOf(limb, 0.05, 0.985, 0.3, 0.93),
    front: edgeOf(limb, 0.42, 1, -way),
    back: edgeOf(limb, 0.3, 0.97, 0.98 * way),
    root: [root[0], root[1]],
    knee: [knee[0], knee[1]],
    // The furthest first, so each nearer toe lies over the last.
    toes: [2, 1, 0].map((i) => {
      const toe = {
        x: x + way * (0.15 + i * 0.62) * r,
        y: y + r * (0.42 - i * 0.2),
        r: r * 0.6,
      };
      const at = (ahead: number, down: number): Point => [
        toe.x + way * toe.r * ahead,
        toe.y + toe.r * down,
      ];
      const claw = curved(at(0.5, -0.45), [
        [at(2, -0.3), at(2.3, 0.95)],
        [at(1.4, 0.8), at(0.6, 0.6)],
      ]);
      return { ...toe, claw };
    }),
  };
}

/** Its spine, its hind leg and its foreleg, in shares of the stage: across, down to the floor, and half as thick as that is deep. */
const SPINE: Stop[] = [
  [0.044, 0.83, 0.03],
  [0.1, 0.94, 0.045],
  [0.17, 0.9, 0.075],
  [0.25, 0.8, 0.15],
  [0.34, 0.67, 0.26],
  [0.45, 0.61, 0.33],
  [0.57, 0.6, 0.345],
  [0.67, 0.58, 0.31],
  [0.755, 0.47, 0.21],
  [0.83, 0.32, 0.14],
  [0.905, 0.275, 0.12],
  [0.955, 0.41, 0.115],
  [0.935, 0.55, 0.11],
];
const HIND: Stop[] = [
  [0.4, 0.5, 0.01],
  [0.385, 0.53, 0.1],
  [0.352, 0.63, 0.19],
  [0.305, 0.77, 0.17],
  [0.285, 0.88, 0.09],
  [0.25, 0.945, 0.055],
  [0.222, 0.955, 0.045],
];
const FORE: Stop[] = [
  [0.752, 0.34, 0.03],
  [0.75, 0.41, 0.085],
  [0.742, 0.53, 0.122],
  [0.735, 0.66, 0.112],
  [0.744, 0.79, 0.076],
  [0.775, 0.895, 0.056],
  [0.812, 0.945, 0.05],
  [0.842, 0.955, 0.044],
];

/** The room the dragon lies in. */
export type Lair = {
  left: number;
  right: number;
  top: number;
  floor: number;
  /** As high as its tail's fin may stand. */
  finTop: number;
};

export function lyingDragon(lair: Lair): LyingDragon {
  const { left, top, floor } = lair;
  const [width, deep] = [lair.right - left, floor - top];
  const unit = Math.min(deep / 461, width / 1300);
  const at = (x: number, y: number): Point => [
    left + width * x,
    top + deep * y,
  ];
  // The neck and the head keep clear of the edge, whatever the shape of the stage: past the shoulder, places move towards it.
  const bendAt = (width - deep * 0.12 - 42 * unit) / width;
  const place = ([x, y, half]: Stop): Stop => {
    const past = Math.min(1, Math.max(0, x - 0.72) / 0.18);
    return [...at(x + (bendAt - 0.955) * past, y), deep * half];
  };
  const { wing, outline } = wingOf(at, unit);
  const underWing = (point: Point) => inside(outline, point);
  const spine: Stop[] = [
    [0.03, Math.max(0.62, (lair.finTop - top) / deep), 0.012],
    ...SPINE,
  ];
  const stops = spine.map(place);
  const scale = 1.62 * unit;
  const head = {
    x: lair.right - (NAPE + 10) * scale,
    y: top + deep * 0.555,
    scale,
  };
  return {
    creature: creatureOf(stops, unit, 9, underWing),
    fin: { x: stops[0]![0], y: stops[0]![1], scale: unit, turn: 6 },
    head,
    wing,
    rear: limbOf(HIND.map(place), "rear", underWing),
    fore: limbOf(FORE.map(place), "fore", () => false),
    unit,
    chin: { from: head.x - SNOUT * scale, y: head.y + 38 * scale },
  };
}

export type StretchedDragon = { creature: Creature; fin: Fin; head: Head };

/** The head of a dragon stretched out across a slim strip, and where the hoard before it ends. */
export function stretchedHead(width: number) {
  const scale = Math.min(0.62, Math.max(0.44, width / 2100));
  const end = width - 14 - NAPE * scale;
  const head = { x: end, y: Math.max(47, 86 * scale + 2), scale };
  return { head, hoardTo: end - (SNOUT - 12) * scale };
}

/** The dragon stretched out behind the piles of a slim strip, its head past the last of them. */
export function stretchedDragon(width: number): StretchedDragon {
  const { head, hoardTo } = stretchedHead(width);
  const along = (share: number) => mix(0, hoardTo, share);
  const stops: Stop[] = [
    [20, 40, 1.5],
    [24, 58, 5],
    [Math.max(34, along(0.05)), 66, 9],
    [Math.max(60, along(0.14)), 60, 14],
    [along(0.3), 52, 20],
    [along(0.52), 50, 23],
    [along(0.78), 50, 22],
    [along(0.95), 43, 19],
    [head.x + 26 * head.scale, 36, 17],
    [head.x + 32 * head.scale, 50, 14],
  ];
  return {
    creature: creatureOf(stops, 0.42, 5),
    fin: { x: 20, y: 40, scale: 0.62, turn: 8.6 },
    head,
  };
}

/** The shaft of light a gem in hand stands in, wider towards the floor. */
export const shaftOf = (x: number, half: number, floor: number): string =>
  traced([
    [x - 9, 0],
    [x + 9, 0],
    [x + half, floor],
    [x - half, floor],
  ]);
