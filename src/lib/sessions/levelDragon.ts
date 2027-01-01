import type { Pose, Step } from "./levels";

/**
 * The dragon of each level, as shapes (0.250.0; carried over from the drawing the owner approved on 1 Jan 2027, `docs/what-next.md`): one
 * body in three poses, fire in steps for danger, fog in steps for uncertainty. It draws and colours nothing: a shape says what it is, and
 * LevelDragon.svelte gives that its colour from the theme.
 */
export interface Shape {
  /** What it is, which its colour goes by. */
  is: string;
  d?: string;
  /** A circle or an ellipse: middle and radii. */
  round?: [x: number, y: number, rx: number, ry: number];
  place?: string;
  /** How far along the body, from the tail's 0 to the neck's 1. */
  along?: number;
  /** A line's width where it is its own. */
  width?: number;
}

type Point = [x: number, y: number, thick: number];
/** A part that is set down, sized and turned: a wing, a head. */
type Placing = [x: number, y: number, size: number, turn: number];
type Leg = [
  hipX: number,
  hipY: number,
  kneeX: number,
  kneeY: number,
  pawX: number,
  pawY: number,
  width: number,
  far?: boolean,
];

interface Posed {
  view: string;
  body: readonly Point[];
  /** The part of the body, from the tail on, that lies before the rest. */
  front?: number;
  folded: readonly Placing[];
  legs?: readonly Leg[];
  haunch?: [x: number, y: number, rx: number, ry: number];
  head: Placing;
  eye: "open" | "shut";
  mouth?: [x: number, y: number, turn: number];
  curled?: boolean;
  sleeps?: boolean;
  scrolls?: readonly [x: number, y: number, turn: number][];
}

const CURL: readonly Point[] = [
  [330, 224, 3],
  [274, 230, 8],
  [200, 230, 13],
  [122, 222, 18],
  [88, 192, 23],
  [108, 160, 31],
  [164, 146, 39],
  [226, 154, 39],
  [274, 174, 30],
  [302, 192, 22],
];
const LYING = {
  view: "-24 0 480 270",
  body: CURL,
  front: 0.36,
  folded: [[222, 146, 0.95, -4]] as Placing[],
  curled: true,
};

export const POSES: Record<Pose, Posed> = {
  asleep: { ...LYING, head: [312, 202, 0.95, 6], eye: "shut", sleeps: true },
  oneEye: { ...LYING, head: [312, 197, 0.98, 0], eye: "open" },
  sitting: {
    view: "-40 -26 527 296",
    body: [
      [42, 214, 3],
      [86, 234, 7],
      [140, 232, 12],
      [184, 212, 24],
      [204, 176, 33],
      [220, 134, 29],
      [230, 98, 21],
      [244, 70, 17],
    ],
    legs: [
      [232, 158, 252, 190, 250, 228, 15, true],
      [182, 216, 206, 214, 200, 230, 17],
      [214, 160, 232, 194, 226, 230, 17],
    ],
    haunch: [180, 206, 34, 28],
    folded: [[214, 124, 0.86, -28]],
    head: [262, 62, 1.02, 0],
    eye: "open",
    mouth: [342, 66, 6],
    scrolls: [
      [282, 214, 0],
      [300, 200, -8],
      [322, 214, 4],
    ],
  },
};

/** How long the fire is, and how many banks of fog, at each step. */
export const FIRE: Record<Step, number> = {
  0: 0,
  1: 26,
  2: 62,
  3: 104,
  4: 150,
};
export const FOGS: Record<Step, number> = { 0: 0, 1: 2, 2: 4, 3: 7, 4: 11 };

const n1 = (value: number) => value.toFixed(1);
const tenth = (value: number) => Math.round(value * 10) / 10;
const at = ([x, y]: readonly [number, number]) => `${n1(x)} ${n1(y)}`;
const placed = ([x, y, size, turn]: Placing) =>
  `translate(${x} ${y}) rotate(${turn}) scale(${size})`;

/** A smooth way through the points, from the tail's 0 to the neck's 1. */
function wayThrough(points: readonly Point[]): (along: number) => Point {
  const last = points.length - 1;
  const point = (i: number) => points[Math.max(0, Math.min(last, i))]!;
  return (along) => {
    const whole = Math.max(0, Math.min(0.9999, along)) * last;
    const i = Math.floor(whole);
    const s = whole - i;
    const [a, b, c, d] = [point(i - 1), point(i), point(i + 1), point(i + 2)];
    const one = (k: 0 | 1 | 2) =>
      0.5 *
      (2 * b[k] +
        (c[k] - a[k]) * s +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * s * s +
        (3 * b[k] - a[k] - 3 * c[k] + d[k]) * s * s * s);
    return [one(0), one(1), one(2)];
  };
}

function bodyShapes(points: readonly Point[], from: number, to: number) {
  const middle = wayThrough(points);
  /** A point beside the middle: -1 is the back, 1 the belly. */
  const beside = (along: number, side: number): [number, number] => {
    const [ax, ay] = middle(along - 0.004);
    const [bx, by] = middle(along + 0.004);
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const [x, y, thick] = middle(along);
    return [
      x - ((by - ay) / long) * thick * side,
      y + ((bx - ax) / long) * thick * side,
    ];
  };
  const strip = (a: number, b: number, one: number, two: number) => {
    const steps = Math.max(2, Math.ceil((b - a) * 80));
    const along = Array.from(
      { length: steps + 1 },
      (_, i) => a + ((b - a) * i) / steps,
    );
    const edge = [
      ...along.map((u) => beside(u, one)),
      ...along.reverse().map((u) => beside(u, two)),
    ];
    return `M${edge.map(at).join("L")}Z`;
  };
  const shapes: Shape[] = [];
  const plates = Math.round((to - from) * 34);
  for (let i = 0; i < plates; i++) {
    const u = from + ((to - from) * (i + 0.5)) / plates;
    const [mx, my, thick] = middle(u);
    const [cx, cy] = beside(u - 0.012, -1);
    const long = Math.hypot(cx - mx, cy - my) || 1;
    const high = thick * 0.6 + 4;
    const tip: [number, number] = [
      cx + ((cx - mx) / long) * high,
      cy + ((cy - my) / long) * high,
    ];
    shapes.push({
      is: i % 5 === 4 ? "plate fifth" : "plate",
      d: `M${at(beside(u - 0.014, -0.9))}L${at(tip)}L${at(beside(u + 0.014, -0.9))}Z`,
    });
  }
  const pieces = Math.round((to - from) * 60);
  for (let i = 0; i < pieces; i++) {
    const a = from + ((to - from) * i) / pieces;
    const b = from + ((to - from) * (i + 1)) / pieces;
    shapes.push({
      is: "body",
      along: (a + b) / 2,
      d: strip(a, Math.min(1, b + 0.004), -1, 1),
    });
  }
  shapes.push(
    { is: "belly", d: strip(from, to, 0.42, 1) },
    { is: "shine", d: strip(from, to, -1, -0.6) },
  );
  for (let u = from + 0.03; u < to - 0.02; u += 0.024)
    for (const side of [-0.45, -0.05]) {
      const [x, y] = beside(u + (side > -0.3 ? 0.012 : 0), side);
      const size = middle(u)[2] * 0.24;
      shapes.push({
        is: "scale",
        d: `M${at([x - size, y - size * 0.4])}Q${at([x, y + size * 1.3])} ${at([x + size, y - size * 0.4])}`,
      });
    }
  return shapes;
}

function legShapes([hx, hy, kx, ky, px, py, width, far]: Leg): Shape[] {
  const is = far ? "leg behind" : "leg";
  const toe = (share: number) =>
    `M${n1(px + width * share)} ${n1(py + width * 0.45)}l3 -5l3 5z`;
  return [
    { is: `${is} line`, width, d: `M${hx} ${hy}Q${kx} ${ky} ${px} ${py}` },
    {
      is,
      d: `M${n1(px - width * 0.6)} ${n1(py + width * 0.45)}q${n1(width * 0.1)} ${n1(-width * 0.8)} ${n1(width * 0.7)} ${n1(-width * 0.8)}q${n1(width * 0.9)} 0 ${n1(width * 1.1)} ${n1(width * 0.8)}z`,
    },
    { is: "claw", d: toe(0.35) + toe(0.8) },
  ];
}

const FOLDED: readonly Shape[] = [
  {
    is: "wing",
    d: "M0 0C-8 -22 -26 -36 -50 -38C-84 -34 -118 -10 -142 26C-120 14 -104 14 -94 20C-82 8 -66 8 -58 16C-44 6 -20 8 0 0Z",
  },
  {
    is: "bones",
    d: "M0 0C-8 -22 -26 -36 -50 -38C-84 -34 -118 -10 -142 26M-50 -38C-72 -20 -86 0 -94 20M-50 -38C-54 -20 -58 0 -58 16",
  },
  { is: "claw", d: "M-50 -38L-42 -50L-56 -44Z" },
];

/** A head's own looks, which the small surprises use too (`src/lib/play/Head.svelte`). */
export type HeadEye = "open" | "shut" | "happy";
export type HeadMouth = "shut" | "open" | "smile" | "shout";

const EYES: Record<HeadEye, readonly Shape[]> = {
  open: [
    { is: "dark", d: "M8 -15Q22 -30 38 -14Q22 -3 8 -15Z" },
    { is: "iris", round: [23, -15, 7, 7] },
    { is: "dark", round: [24, -15, 1.6, 6.4] },
    { is: "glint", round: [20.5, -18, 1.5, 1.5] },
    { is: "brow", d: "M6 -18Q22 -34 40 -17" },
  ],
  shut: [
    { is: "brow", d: "M10 -16Q23 -7 37 -15" },
    { is: "brow fine", d: "M15 -12l-2 5M24 -10v5M32 -12l3 4" },
  ],
  happy: [{ is: "brow", d: "M9 -9Q23 -27 37 -10" }],
};

/** What lies behind the skull, and what is drawn over it. */
const MOUTHS: Record<
  HeadMouth,
  { behind: readonly Shape[]; over: readonly Shape[] }
> = {
  shut: {
    behind: [],
    over: [
      { is: "brow fine", d: "M42 9Q58 10 76 4" },
      { is: "teeth", d: "M58 8L60 13L62.5 8Z" },
    ],
  },
  open: {
    behind: [
      { is: "jaw", d: "M34 11C46 13 58 19 68 22C60 29 40 28 24 19Z" },
      { is: "mouth", d: "M36 12L64 21L60 14Z" },
    ],
    over: [{ is: "teeth", d: "M62 8L64.5 14L67 8ZM52 9L54 14L56.5 8.5Z" }],
  },
  smile: {
    behind: [{ is: "jaw", d: "M30 9C46 12 62 11 73 6C66 20 42 25 24 18Z" }],
    over: [
      { is: "brow fine", d: "M34 -1Q40 12 56 10Q70 9 78 1" },
      { is: "teeth", d: "M60 10L62.5 15L65 9Z" },
    ],
  },
  shout: {
    behind: [
      { is: "jaw", d: "M26 10C38 18 52 32 62 41C50 45 30 36 16 19Z" },
      { is: "mouth", d: "M30 9L59 38C66 28 70 18 72 8Z" },
      { is: "belly", d: "M36 20C44 22 52 28 57 35C48 34 40 28 36 20Z" },
    ],
    over: [
      {
        is: "teeth",
        d: "M66 8L69 15L71.5 7.5ZM56 9L58.5 15L61 8.5ZM46 9.5L48.5 14.5L51 9Z",
      },
    ],
  },
};

export function headShapes(eye: HeadEye, mouth: HeadMouth): Shape[] {
  const { behind, over } = MOUTHS[mouth];
  return [
    {
      is: "crest",
      d: "M-30 -20C-46 -30 -66 -30 -82 -20C-66 -18 -60 -12 -56 -4C-68 -4 -78 2 -84 12C-66 6 -52 8 -40 14L-4 14L8 -22Z",
    },
    {
      is: "streak",
      d: "M-34 -14C-48 -20 -60 -18 -68 -13C-56 -10 -50 -4 -46 2C-54 4 -58 8 -62 12C-50 8 -40 10 -32 12Z",
    },
    {
      is: "streak green",
      d: "M-26 -8C-38 -12 -46 -8 -52 -4C-42 -2 -38 4 -34 10L-20 12Z",
    },
    {
      is: "horn back",
      d: "M4 -24C-4 -44 -26 -58 -54 -58C-38 -50 -26 -38 -16 -18Z",
    },
    ...behind,
    {
      is: "skull",
      d: "M-34 -13C-22 -30 -2 -36 16 -33C28 -31 36 -24 46 -20C58 -16 74 -15 80 -7C83 0 80 7 72 8C62 9 52 9 42 10C32 20 10 24 -34 17Z",
    },
    { is: "cheek", d: "M-34 6C-10 18 16 18 38 11C32 20 10 24 -34 17Z" },
    {
      is: "brow-light",
      d: "M-8 -31C6 -36 24 -33 34 -25C24 -28 8 -30 -8 -31Z",
    },
    ...over,
    { is: "horn", d: "M14 -27C8 -50 -14 -66 -46 -70C-28 -58 -14 -44 -4 -24Z" },
    {
      is: "rings",
      d: "M8 -36C2 -40 -4 -42 -9 -43M2 -46C-4 -51 -10 -53 -16 -54",
    },
    ...EYES[eye],
    { is: "brow fine", d: "M72 -8Q75 -6 74 -3" },
    { is: "ear", d: "M-20 2C-10 8 -10 -8 -22 -12" },
  ];
}

function flameShapes(long: number, step: number): Shape[] {
  const high = 7 + step * 5;
  return [
    { is: "glow", round: [long * 0.5, 0, long * 0.7 + 16, long * 0.7 + 16] },
    {
      is: "flame",
      d: `M0 0C${n1(long * 0.2)} ${-high} ${n1(long * 0.55)} ${n1(-high * 1.35)} ${long} ${n1(-high * 0.3)}C${n1(long * 0.8)} ${n1(high * 0.1)} ${n1(long * 0.9)} ${n1(high * 0.5)} ${n1(long * 0.72)} ${n1(high * 0.8)}C${n1(long * 0.45)} ${high} ${n1(long * 0.2)} ${n1(high * 0.7)} 0 0Z`,
    },
    {
      is: "flame heart",
      d: `M0 0C${n1(long * 0.2)} ${n1(-high * 0.5)} ${n1(long * 0.4)} ${n1(-high * 0.6)} ${n1(long * 0.62)} ${n1(-high * 0.1)}C${n1(long * 0.4)} ${n1(high * 0.5)} ${n1(long * 0.2)} ${n1(high * 0.4)} 0 0Z`,
    },
  ];
}

/** Along the ground first, then higher and nearer, so more of the dragon is lost with each step. */
const BANKS: readonly [number, number, number][] = [
  [70, 236, 78],
  [330, 238, 84],
  [200, 246, 96],
  [385, 214, 62],
  [20, 208, 60],
  [280, 196, 66],
  [120, 192, 62],
  [372, 168, 66],
  [210, 158, 58],
  [330, 122, 60],
  [48, 150, 56],
];

const scrollShapes: readonly Shape[] = [
  { is: "horn", d: "M3 4h30v13H3z" },
  { is: "horn back", d: "M0 2h5v17H0zM31 2h5v17h-5z" },
  { is: "skull", round: [18, 10.5, 4.6, 4.6] },
];

const set = (shapes: readonly Shape[], place: string): Shape[] =>
  shapes.map((shape) => ({ ...shape, place }));

export interface Scene {
  view: string;
  stars: { x: number; y: number; r: number; faint: number }[];
  shapes: Shape[];
  /** Each bank of fog: the cloud, and a line of light along it. */
  fog: { cloud: [number, number, number, number]; line: string }[];
}

/** Stars that stand where they stood: counted out, never thrown. */
const STARS = (() => {
  let seed = 9;
  return Array.from({ length: 34 }, (_, i) => {
    seed = (seed * 73 + 41) % 997;
    return {
      x: Math.round(((seed * 7.3) % 480) - 24),
      y: Math.round((seed * 3.1) % 130),
      r: i % 7 ? 0.8 : 1.5,
      faint: 0.25 + (seed % 50) / 100,
    };
  });
})();

export function drawLevel(pose: Pose, fire: Step, fog: Step): Scene {
  const posed = POSES[pose];
  const middle = wayThrough(posed.body);
  const [tailX, tailY] = middle(0);
  const [nextX, nextY] = middle(0.03);
  const turn = (Math.atan2(nextY - tailY, nextX - tailX) * 180) / Math.PI;
  const fin: Shape = {
    is: "fin",
    place: `translate(${tailX} ${tailY}) rotate(${n1(turn)}) scale(.72)`,
    d: "M14 0C-2 -30 -16 -34 -26 -36C-20 -20 -22 -8 -30 4C-18 6 -14 16 -16 30C-2 24 6 12 14 0Z",
  };
  const front = posed.front ?? 0;
  const legs = posed.legs ?? [];
  const long = FIRE[fire];
  const shapes: Shape[] = [
    {
      is: "hill",
      d: "M-2000 270V232H-400Q-200 208 60 226T420 220T800 232H2000V270Z",
    },
    ...(posed.curled
      ? [
          {
            is: "leg behind",
            d: "M110 190Q120 162 200 162T300 196Q290 226 200 226T110 190Z",
          },
          { is: "fold", d: "M120 206Q200 190 292 210" },
        ]
      : []),
    ...legs.filter((leg) => leg[7]).flatMap(legShapes),
    ...(front ? [] : [fin]),
    ...bodyShapes(posed.body, front, 1),
    ...(posed.haunch ? [{ is: "leg", round: posed.haunch }] : []),
    ...legs.filter((leg) => !leg[7]).flatMap(legShapes),
    ...posed.folded.flatMap((wing) => set(FOLDED, placed(wing))),
    ...(front ? [fin, ...bodyShapes(posed.body, 0, front)] : []),
    ...set(
      headShapes(posed.eye, fire > 1 ? "open" : "shut"),
      placed(posed.head),
    ),
    ...(posed.mouth && long > 0
      ? set(
          flameShapes(long, fire),
          `translate(${posed.mouth[0]} ${posed.mouth[1]}) rotate(${posed.mouth[2]})`,
        )
      : []),
    ...(posed.sleeps
      ? [
          {
            is: "sleep",
            d: "M362 150h11l-11 13h11M384 120h15l-15 17h15",
          },
        ]
      : []),
    ...(posed.scrolls ?? []).flatMap(([x, y, r]) =>
      set(scrollShapes, `translate(${x} ${y}) rotate(${r})`),
    ),
  ];
  return {
    view: posed.view,
    stars: STARS,
    shapes,
    fog: BANKS.slice(0, FOGS[fog]).map(([x, y, r]) => {
      const [cx, cy, wide] = [x * 1.12 - 16, y + 4, r * 1.1];
      return {
        cloud: [tenth(cx), tenth(cy), tenth(wide * 1.25), tenth(wide * 0.4)],
        line: `M${n1(cx - wide * 0.8)} ${n1(cy)}q${n1(wide * 0.4)} ${n1(-wide * 0.16)} ${n1(wide * 0.8)} 0t${n1(wide * 0.8)} 0`,
      };
    }),
  };
}
