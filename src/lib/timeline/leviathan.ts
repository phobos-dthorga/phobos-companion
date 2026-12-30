import {
  clamp,
  limb,
  mix,
  n1,
  pathOf,
  scattered,
  through,
  type Point,
} from "../shell/drawing";

/**
 * The sea dragon in the chart's margin (0.242.0): a neck, a back and a tail out of the water, each worked out along its own middle with
 * its scales, its belly's plates and what grows along its back. Only scenery, always the same; `SeaArt.svelte` draws it and its head.
 */
type Along = [x: number, y: number, half: number];

export interface Part {
  body: string;
  belly: string;
  plates: string;
  scales: string;
  rim: string;
  shade: string;
}
export interface Tuft {
  d: string;
  /** Which of the mane's colours: most are the first. */
  hue: 0 | 1 | 2 | 3;
}
/** A wing half opened: skin in panels between its fingers, each finger, the arm, and the claw where they meet. */
export interface Wing {
  panels: string[];
  /** The shade each finger throws on the skin behind it, lost at both its ends. */
  folds: string;
  veins: string;
  fingers: string;
  arm: string;
  claw: string;
}
export interface Leviathan {
  width: number;
  height: number;
  /** The water it rises from. */
  water: number;
  neck: Part;
  back: Part;
  tail: Part;
  mane: { behind: Tuft[]; front: Tuft[] };
  wing: Wing;
  fins: string;
  head: { x: number; y: number };
}

/** The points of a part, each with the way it runs and the way across. */
function framed(course: readonly Along[]) {
  const last = course.length - 1;
  return course.map(([x, y, half], i) => {
    const [ax, ay] = course[Math.max(0, i - 1)]!;
    const [bx, by] = course[Math.min(last, i + 1)]!;
    const long = Math.hypot(bx - ax, by - ay) || 1;
    return {
      x,
      y,
      half,
      along: [(bx - ax) / long, (by - ay) / long] as Point,
      across: [-(by - ay) / long, (bx - ax) / long] as Point,
    };
  });
}
type Frame = ReturnType<typeof framed>[number];

const off = (one: Frame, share: number, more = 0): Point => [
  one.x + one.across[0] * (one.half * share + more),
  one.y + one.across[1] * (one.half * share + more),
];

/** `belly` is the side its plates lie on: 1 or -1 across the way it runs. */
function part(points: readonly Along[], belly: 1 | -1, scale: number): Part {
  const frames = framed(through(points, 14));
  const edge = (share: number) => frames.map((one) => off(one, share));
  const band = (from: number, to: number) =>
    pathOf([...edge(from), ...edge(to).reverse()]);
  let length = 0;
  const reach = frames.map((one, i) => {
    if (i > 0)
      length += Math.hypot(one.x - frames[i - 1]!.x, one.y - frames[i - 1]!.y);
    return length;
  });
  const frameAt = (want: number) =>
    frames[
      Math.max(
        0,
        reach.findIndex((one) => one >= want),
      )
    ]!;
  let scales = "";
  let plates = "";
  for (let k = 0, s = 3; s < length; k++, s += scale * 0.86) {
    const one = frameAt(s);
    const [tx, ty] = one.along;
    const [nx, ny] = one.across;
    const rows = Math.max(3, Math.round((one.half * 1.35) / scale));
    for (let j = 0; j <= rows; j++) {
      const share =
        -belly * mix(-0.34, 1.02, (j + (k % 2 ? 0.5 : 0)) / (rows + 0.4));
      if (Math.abs(share) > 0.97) continue;
      const [x, y] = off(one, share);
      const w = scale * 0.55 * (1 - Math.abs(share) * 0.25);
      scales += `M${n1(x - nx * w)} ${n1(y - ny * w)}Q${n1(x - tx * scale * 1.05)} ${n1(y - ty * scale * 1.05)} ${n1(x + nx * w)} ${n1(y + ny * w)}`;
    }
    if (k % 2 === 0) {
      const a = off(one, belly * 0.4);
      const b = off(one, belly * 0.99);
      plates += `M${n1(a[0])} ${n1(a[1])}Q${n1((a[0] + b[0]) / 2 - tx * 4)} ${n1((a[1] + b[1]) / 2 - ty * 4)} ${n1(b[0])} ${n1(b[1])}`;
    }
  }
  return {
    body: band(-1, 1),
    belly: band(belly * 0.42, belly * 0.99),
    plates,
    scales,
    rim: pathOf(edge(-belly * 0.9), false),
    shade: band(belly * 0.12, belly * 0.5),
  };
}

/** One lock of the mane: from its root, bent as it falls, to a fine tip. */
function lock(
  [x, y]: Point,
  turn: number,
  long: number,
  wide: number,
  bend: number,
): string {
  const at = (far: number, out: number): string => {
    const lean = turn + bend * (far / long);
    return `${n1(x + Math.cos(lean) * far - Math.sin(lean) * out)} ${n1(y + Math.sin(lean) * far + Math.cos(lean) * out)}`;
  };
  return `M${at(0, -wide * 0.4)}C${at(long * 0.3, -wide)} ${at(long * 0.7, -wide * 0.7)} ${at(long, 0)}C${at(long * 0.66, wide * 0.2)} ${at(long * 0.34, wide * 0.8)} ${at(0, wide * 0.5)}Z`;
}

const WATER = 330;
const NECK: Along[] = [
  [212, 350, 41],
  [226, 300, 38],
  [226, 246, 33],
  [200, 198, 28],
  [168, 158, 25],
  [150, 118, 23],
  [148, 78, 22],
];

/** The wing on its back, raised behind the neck: a shoulder, an elbow, a wrist, and four fingers with skin between them. */
function wing(): Wing {
  const next = scattered("wing");
  const shoulder: Point = [234, 286];
  const elbow: Point = [282, 206];
  const wrist: Point = [250, 72];
  const root: Point = [252, 322];
  const tips: Point[] = [
    [352, -6],
    [369, 78],
    [370, 166],
    [346, 244],
  ];
  const bends: Point[] = [
    [306, 8],
    [326, 54],
    [330, 112],
    [310, 160],
  ];
  const curve = (from: Point, bend: Point, to: Point, steps = 14): Point[] =>
    Array.from({ length: steps + 1 }, (_, i): Point => {
      const s = i / steps;
      return [
        mix(mix(from[0], bend[0], s), mix(bend[0], to[0], s), s),
        mix(mix(from[1], bend[1], s), mix(bend[1], to[1], s), s),
      ];
    });
  const fingers = tips.map((tip, i) => curve(wrist, bends[i]!, tip));
  const inner = curve(wrist, elbow, root);
  const edges = [...fingers, inner];
  const panels = fingers.map((finger, i) => {
    const other = edges[i + 1]!;
    const a = finger[finger.length - 1]!;
    const b = other[other.length - 1]!;
    const middle: Point = [mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.5)];
    // The free edge hangs in towards the wrist between two fingers.
    const hang: Point = [
      mix(middle[0], wrist[0], 0.3),
      mix(middle[1], wrist[1], 0.3),
    ];
    return pathOf([
      ...finger,
      ...curve(a, hang, b).slice(1),
      ...other.slice().reverse(),
    ]);
  });
  const folds = fingers
    .map((finger, i) => {
      const other = edges[i + 1]!;
      return pathOf([
        ...finger,
        ...finger
          .map((one, k): Point => {
            const along = k / (finger.length - 1);
            const share = along * (1 - along) * 0.95;
            const beside = other[k]!;
            return [
              mix(one[0], beside[0], share),
              mix(one[1], beside[1], share),
            ];
          })
          .reverse(),
      ]);
    })
    .join("");
  let veins = "";
  fingers.forEach((finger, i) => {
    const other = edges[i + 1]!;
    for (let k = 4; k < finger.length - 3; k += 2) {
      const from = finger[k]!;
      const to = other[Math.min(other.length - 1, k + 1)]!;
      // Shorter towards the free edge, so none runs out over it.
      const far = (0.4 + next() * 0.3) * (1 - (k / finger.length) * 0.75);
      const bend = 6 + next() * 9;
      const end: Point = [mix(from[0], to[0], far), mix(from[1], to[1], far)];
      veins += `M${n1(from[0])} ${n1(from[1])}Q${n1((from[0] + end[0]) / 2 - bend * 0.5)} ${n1((from[1] + end[1]) / 2 - bend)} ${n1(end[0])} ${n1(end[1])}`;
    }
  });
  return {
    panels,
    folds,
    veins,
    fingers: fingers
      .map((finger) => pathOf(limb(finger, (s) => 3.6 - s * 2.9)))
      .join(""),
    // Thick at the shoulder, thinner to the wrist, with a little knot at the elbow.
    arm: pathOf(
      limb(
        through([shoulder, [262, 252], elbow, [278, 142], wrist] as Point[], 8),
        (s) => 13.5 - s * 8 + 2.6 * Math.exp(-(((s - 0.48) / 0.07) ** 2)),
      ),
    ),
    claw: "M243 76C238 62 240 46 252 34C250 48 254 58 259 68C258 77 249 82 243 76Z",
  };
}

export function drawLeviathan(): Leviathan {
  const next = scattered("mane");
  const frames = framed(through(NECK, 14));
  const behind: Tuft[] = [];
  const front: Tuft[] = [];
  const hueOf = (i: number): Tuft["hue"] =>
    i % 7 === 3 ? 1 : i % 9 === 5 ? 2 : next() > 0.6 ? 3 : 0;
  // Down the back of the neck, longest behind the head.
  const count = 40;
  for (let i = 0; i < count; i++) {
    const share = i / (count - 1);
    const one =
      frames[
        clamp(
          Math.round(mix(12, frames.length - 1, share)),
          0,
          frames.length - 1,
        )
      ]!;
    const back = off(one, 1, -5);
    const long = mix(30, 74, share ** 1.2) * (0.8 + next() * 0.4);
    // It lies along the back, away from the head.
    const turn =
      Math.atan2(-one.along[1], -one.along[0]) - mix(0.62, 1.12, next());
    behind.push({
      d: lock(back, turn - 0.2, long * 1.12, 9, 0.7),
      hue: 3,
    });
    front.push({
      d: lock(back, turn, long, 7, 0.8),
      hue: hueOf(i),
    });
  }
  // A crest of fins along the part of the back that is out of the water.
  const back: Along[] = [
    [262, 356, 22],
    [276, 306, 23],
    [306, 282, 22],
    [336, 306, 20],
    [350, 356, 18],
  ];
  const spine = framed(through(back, 10));
  let fins = "";
  for (let i = 5; i < spine.length - 6; i += 4) {
    const a = off(spine[i]!, -1, -1);
    const b = off(spine[i + 4]!, -1, -1);
    const tip = off(spine[i + 4]!, -1, -15 - Math.sin((i / 40) * Math.PI) * 6);
    fins += `M${n1(a[0])} ${n1(a[1])}Q${n1((a[0] + tip[0]) / 2)} ${n1((a[1] + tip[1]) / 2 - 3)} ${n1(tip[0])} ${n1(tip[1])}Q${n1((b[0] + tip[0]) / 2 - 1)} ${n1((b[1] + tip[1]) / 2)} ${n1(b[0])} ${n1(b[1])}Z`;
  }
  return {
    width: 372,
    height: 372,
    water: WATER,
    neck: part(NECK, -1, 10),
    back: part(back, 1, 9),
    tail: part(
      [
        [98, 356, 15],
        [84, 318, 13],
        [58, 296, 10],
        [40, 268, 7],
        [44, 238, 4.5],
      ],
      -1,
      7.5,
    ),
    mane: { behind, front },
    wing: wing(),
    fins,
    head: { x: 132, y: 66 },
  };
}
