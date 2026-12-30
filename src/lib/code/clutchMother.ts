import {
  at,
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
 * The mother asleep round her clutch (0.241.0): her back an arch behind the eggs, her tail round the front of the nest, her head laid
 * on her own shoulders. Geometry only: it takes the ground the eggs lie on, and gives paths in the order they are drawn.
 */
type Stop = readonly [x: number, y: number, half: number];

/** A body along places with a thickness: `at(share, side)` is a place on it, evenly along its length, from one side (-1) to the other. */
export function ribbon(stops: readonly Stop[]) {
  const line = through(stops, 14);
  const last = line.length - 1;
  const far = [0];
  for (let i = 1; i <= last; i++)
    far.push(
      far[i - 1]! +
        Math.hypot(
          line[i]![0] - line[i - 1]![0],
          line[i]![1] - line[i - 1]![1],
        ),
    );
  const long = far[last] || 1;
  const find = (share: number): [number, number] => {
    const wanted = clamp(share, 0, 1) * long;
    let low = 0;
    let high = last;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (far[mid]! <= wanted) low = mid;
      else high = mid;
    }
    return [low, (wanted - far[low]!) / (far[high]! - far[low]! || 1)];
  };
  const thick = (share: number) => {
    const [i, part] = find(share);
    return mix(line[i]![2], line[Math.min(last, i + 1)]![2], part);
  };
  const place = (share: number, side: number): Point => {
    const [i, part] = find(share);
    const a = line[i]!;
    const b = line[Math.min(last, i + 1)]!;
    const before = line[Math.max(0, i - 1)]!;
    const after = line[Math.min(last, i + 2)]!;
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const size = Math.hypot(dx, dy) || 1;
    const out = mix(a[2], b[2], part) * side;
    return [
      mix(a[0], b[0], part) - (dy / size) * out,
      mix(a[1], b[1], part) + (dx / size) * out,
    ];
  };
  const edge = (from: number, to: number, side: number): Point[] => {
    const steps = Math.max(3, Math.ceil(((to - from) * long) / 9));
    return Array.from({ length: steps + 1 }, (_, i) =>
      place(mix(from, to, i / steps), side),
    );
  };
  /** The part of it from one share to another along, and from one side to another across. */
  const strip = (from: number, to: number, one: number, other: number) =>
    pathOf([...edge(from, to, one), ...edge(from, to, other).reverse()]);
  return { long, thick, place, edge, strip };
}
type Ribbon = ReturnType<typeof ribbon>;

/** A tuft of fur rooted at two places, its tip bent. */
function tuft(a: Point, b: Point, tip: Point, bend: Point): string {
  const by = (from: Point, share: number, much: number): Point => [
    mix(from[0], tip[0], share) + bend[0] * much,
    mix(from[1], tip[1], share) + bend[1] * much,
  ];
  return `M${at(a)}Q${at(by(a, 0.55, 0.5))} ${at(tip)}Q${at(by(b, 0.5, 1))} ${at(b)}Z`;
}

export type Fur = { far: string; near: string; gold: string; leaf: string };

/** Fur along one side of a body, three rows deep, with streaks of the other colours in it. */
function furOf(
  body: Ribbon,
  [from, to]: [number, number],
  side: 1 | -1,
  long: (share: number) => number,
  words: string,
): Fur {
  const random = scattered(words);
  const found = { far: "", near: "", gold: "", leaf: "" };
  for (const [row, spacing, tall] of [
    [0, 6.5, 1],
    [1, 5, 0.76],
    [2, 5, 0.46],
  ] as const) {
    const count = Math.max(
      4,
      Math.round(((to - from) * body.long) / (spacing * long(1) * 0.05 + 4)),
    );
    for (let i = 0; i < count; i++) {
      const share = mix(from, to, (i + random() * 0.6) / count);
      const high =
        long((share - from) / (to - from)) * tall * mix(0.7, 1.3, random());
      const half = body.thick(share) || 1;
      const root = (2.4 + random() * 2.4 + high * 0.09) / body.long;
      const lean = (high * mix(0.5, 1.1, random())) / body.long;
      const out = body.place(share, side);
      const beyond = body.place(share, side * (1 + (high * 0.4) / half));
      const d = tuft(
        body.place(share - root, side * 0.92),
        body.place(share + root, side * 0.92),
        body.place(Math.max(0, share - lean), side * (1 + high / half)),
        [beyond[0] - out[0], beyond[1] - out[1]],
      );
      const luck = random();
      if (luck < 0.09) found.gold += d;
      else if (luck < 0.17) found.leaf += d;
      else found[row ? "near" : "far"] += d;
    }
  }
  return found;
}

export type Hide = {
  whole: string;
  /** Stretches of the tail with how far along it each is, 0 at the tip and 1 where her own colour begins. */
  tail: { d: string; along: number }[];
  scales: string;
  /** Some scales catch the light, and some lie in shadow. */
  bright: string;
  deep: string;
  belly: string;
  plates: string;
  back: string;
  shine: string;
};

/** The hide of a stretch of body: its scales in rows across it, larger where it is thicker. */
function hideOf(
  body: Ribbon,
  [from, to]: [number, number],
  tailTo: number,
  words: string,
  belly: 1 | -1 = 1,
): Hide {
  const random = scattered(words);
  let [scales, bright, deep, plates] = ["", "", "", ""];
  let row = 0;
  for (let share = from + 0.004; share < to; row++) {
    const half = body.thick(share);
    const size = clamp(half * 0.2, 3.4, 13);
    const across = Math.max(2, Math.round((half * 1.45) / (size * 1.5)));
    for (let k = 0; k < across; k++) {
      const side = (-0.9 + ((k + (row % 2) * 0.5) * 1.45) / across) * belly;
      const wide = (0.72 / across) * belly;
      const step = (size * 1.05) / body.long;
      const [a, b, tip] = [
        body.place(share, side - wide),
        body.place(share, side + wide),
        body.place(share - step, side),
      ];
      const [c, d] = [
        body.place(share - step * 0.8, side - wide * 0.7),
        body.place(share - step * 0.8, side + wide * 0.7),
      ];
      const lip = `M${at(a)}Q${at(c)} ${at(tip)}Q${at(d)} ${at(b)}`;
      scales += lip;
      const luck = random();
      if (luck < 0.24) bright += `${lip}Z`;
      else if (luck > 0.78) deep += `${lip}Z`;
    }
    share += (size * 0.92) / body.long;
  }
  for (let share = Math.max(from, 0.06); share < to;) {
    const half = body.thick(share);
    plates += pathOf(
      [
        body.place(share, 0.55 * belly),
        body.place(share + (half * 0.1) / body.long, 0.99 * belly),
      ],
      false,
    );
    share += clamp(half * 0.24, 5, 18) / body.long;
  }
  const pieces = 56;
  const tail =
    tailTo > from
      ? Array.from({ length: pieces }, (_, i) => {
          const one = mix(from, Math.min(to, tailTo), i / pieces);
          const other = mix(from, Math.min(to, tailTo), (i + 1) / pieces);
          return {
            d: body.strip(one, Math.min(to, other + 0.004), -1, 1),
            along: clamp((one + other) / 2 / tailTo, 0, 1),
          };
        })
      : [];
  return {
    whole: body.strip(from, to, -1, 1),
    tail,
    scales,
    bright,
    deep,
    belly: body.strip(from, to, 0.52 * belly, belly),
    plates,
    back: body.strip(from, to, -belly, -0.62 * belly),
    shine: body.strip(from, to, -0.5 * belly, -0.2 * belly),
  };
}

export type Paw = { hide: Hide; toes: string[]; claws: string };

function pawOf(stops: readonly Stop[], way: 1 | -1): Paw {
  const [x, y, h] = stops.at(-1)!;
  const by = (across: number, down: number): Point => [
    x + way * across * h,
    y + down * h,
  ];
  /** From the far toe to the near one: each a knuckle and a round tip, with its claw curved down from under it. */
  const tips = [0, 1, 2].map((i): Point => [1.75 - i * 0.5, 0.26 + i * 0.3]);
  return {
    hide: hideOf(ribbon(stops), [0, 1], 0, "paw"),
    toes: tips.map(([across, down], i) =>
      pathOf(
        limb(
          through(
            [
              by(-0.4, -0.3 + i * 0.24),
              by(across * 0.5, down - 0.42),
              by(across, down),
            ],
            6,
          ),
          (share) =>
            h *
            0.42 *
            (share < 0.62
              ? mix(0.8, 1, share / 0.62)
              : Math.sqrt(1 - Math.pow((share - 0.62) / 0.385, 2))),
        ),
      ),
    ),
    claws: tips
      .map(
        ([a, d]) =>
          `M${at(by(a - 0.2, d - 0.3))}Q${at(by(a + 0.7, d - 0.3))} ${at(by(a + 0.95, d + 0.44))}Q${at(by(a + 0.35, d + 0.2))} ${at(by(a - 0.2, d + 0.28))}Z`,
      )
      .join(""),
  };
}

/** Where her head lies, and how large it is for its own drawing. */
export type Head = { x: number; y: number; scale: number };

export type Mother = {
  /** Her back and flank, behind the eggs. */
  hide: Hide;
  fur: Fur;
  neck: Hide;
  neckFur: Fur;
  wing: {
    skin: string;
    folds: string[];
    bones: string[];
    arm: string;
    veins: string;
    /** Light through the skin, fanned from the wrist. */
    light: string;
    hem: string;
    claw: string;
  };
  haunch: Paw;
  arm: Paw;
  /** Her other foreleg, on the side away from us. */
  farArm: Paw;
  head: Head;
  /** Two wisps of breath over her nose. */
  breath: string[];
  /** Her tail, in front of the eggs. */
  tail: Hide;
  tailFur: Fur;
  fin: { skin: string; rays: string };
};

export type Ground = {
  left: number;
  right: number;
  /** The ground of the first row of eggs. */
  floor: number;
  /** The ground of the last row, where her tail lies. */
  front: number;
  /** How far across her tail's tip may lie. */
  end: number;
  /** The clear floor between the last egg and there: with little, her tail's fin is small and low, so it hides no egg. */
  clear: number;
};

export function motherOf({
  left,
  right,
  floor: F,
  front,
  end,
  clear,
}: Ground): Mother {
  const u = F / 400;
  const fin = clamp(clear / (66 * u), 0.5, 1);
  const span = right - left;
  const x = (share: number) => left + span * share;
  const tipAt = Math.min(right + 0.05 * F, end - 40 * fin * u);
  const stops: Stop[] = [
    [tipAt, front - mix(-22, 62, fin) * u, 2.6 * u],
    [tipAt + 5 * fin * u, front - mix(-26, 34, fin) * u, 4.5 * u],
    [tipAt - 14 * u, front + 4 * u, 7 * u],
    [tipAt - 62 * u, front + 24 * u, 9 * u],
    [mix(x(0.5), tipAt, 0.5), front + 29 * u, 11 * u],
    [x(0.42), front + 30 * u, 13 * u],
    [x(0.22), front + 27 * u, 17 * u],
    [left + 0.12 * F, front + 12 * u, 22 * u],
    [left + 0.02 * F, mix(F * 0.86, front, front > F ? 0.6 : 0), 33 * u],
    [left + 0.035 * F, F * 0.7, 48 * u],
    [left + 0.16 * F, F * 0.52, 66 * u],
    [mix(left + 0.36 * F, x(0.3), 0.5), F * 0.415, 78 * u],
    [x(0.5), F * 0.36, 76 * u],
    [mix(right - 0.62 * F, x(0.68), 0.5), F * 0.385, 72 * u],
    [right - 0.3 * F, F * 0.47, 66 * u],
    [right - 0.25 * F, F * 0.58, 50 * u],
  ];
  const body = ribbon(stops);
  // Where the tail comes round in front of the nest.
  let split = 0.05;
  while (split < 0.6 && body.place(split, 0)[0] > left + 0.1 * F)
    split += 0.004;
  const tailTo = Math.min(0.62, split + (0.5 * F) / body.long);

  // Her shoulder lies over where it begins.
  const neck = ribbon([
    [right - 0.57 * F, F * 0.49, 34 * u],
    [right - 0.47 * F, F * 0.535, 52 * u],
    [right - 0.35 * F, F * 0.575, 60 * u],
    [right - 0.18 * F, F * 0.57, 58 * u],
    [right - 0.075 * F, F * 0.45, 48 * u],
    [right - 0.085 * F, F * 0.32, 40 * u],
    [right - 0.185 * F, F * 0.225, 37 * u],
    [right - 0.31 * F, F * 0.215, 35 * u],
    [right - 0.42 * F, F * 0.25, 34 * u],
  ]);
  const head: Head = { x: right - 0.55 * F, y: F * 0.262, scale: 1.06 * u };

  // Clear of her nose, so the wing grows from her back and not from her mouth.
  const [root, wrist, elbow]: Point[] = [
    [right - 0.9 * F, F * 0.42],
    [right - 0.985 * F, F * 0.085],
    [right - 0.72 * F, F * 0.99],
  ];
  const wide = elbow[0] - left - 0.1 * F;
  const Q = (across: number, down: number): Point => [
    left + 0.1 * F + wide * across,
    F * down,
  ];
  const tips = [Q(0.02, 0.47), Q(0.12, 0.8), Q(0.36, 0.98), Q(0.68, 1.04)];
  const lean = [0.085, 0.075, 0.05, 0.02];
  const start = (p: Point) => `M${at(p)}`;
  const bow = (a: Point, b: Point, much: number) =>
    `Q${n1((a[0] + b[0]) / 2 + (b[1] - a[1]) * much)} ${n1((a[1] + b[1]) / 2 - (b[0] - a[0]) * much)} ${at(b)}`;
  const between = [-0.2, -0.2, -0.2];
  const hem = `${bow(tips[0]!, tips[1]!, between[0]!)}${bow(tips[1]!, tips[2]!, between[1]!)}${bow(tips[2]!, tips[3]!, between[2]!)}${bow(tips[3]!, elbow, -0.18)}`;
  let light = "";
  for (let i = 0; i < 3; i++)
    for (const part of [0.22, 0.42, 0.64, 0.84]) {
      const foot: Point = [
        mix(tips[i]![0], tips[i + 1]![0], part),
        mix(tips[i]![1], tips[i + 1]![1], part),
      ];
      const by = mix(lean[i]!, lean[i + 1]!, part);
      const [dx, dy] = [foot[0] - wrist[0], foot[1] - wrist[1]];
      light += limbPath(
        [
          wrist,
          [wrist[0] + dx * 0.5 - dy * by, wrist[1] + dy * 0.5 + dx * by],
          foot,
        ],
        (part === 0.42 || part === 0.84 ? 8 : 4) * u,
      );
    }
  let veins = "";
  for (let i = 0; i < 3; i++)
    for (const share of [0.3, 0.46, 0.62, 0.78]) {
      const one: Point = [
        mix(wrist[0], tips[i]![0], share),
        mix(wrist[1], tips[i]![1], share),
      ];
      const end = Math.min(0.97, share + 0.12);
      const other: Point = [
        mix(wrist[0], tips[i + 1]![0], end),
        mix(wrist[1], tips[i + 1]![1], end),
      ];
      veins += `${start(one)}Q${n1((one[0] + other[0]) / 2 + 10 * u)} ${n1((one[1] + other[1]) / 2 - 14 * u)} ${at(other)}`;
    }
  const tip = stops[0]!;
  const finAt = (a: number, b: number) =>
    `${n1(tip[0] + (a * 0.98 - b * 0.18) * u * 1.15 * fin)} ${n1(tip[1] + (a * 0.18 + b * 0.98) * u * 1.15 * fin)}`;
  const nose: Point = [head.x - 92 * head.scale, head.y - 16 * head.scale];
  const wisp = (dx: number, high: number) =>
    `M${n1(nose[0] - dx * u)} ${n1(nose[1])}c${n1(-10 * u)} ${n1(-8 * u)} ${n1(4 * u)} ${n1(-high * 0.4 * u)} ${n1(-7 * u)} ${n1(-high * 0.6 * u)}s${n1(2 * u)} ${n1(-high * 0.3 * u)} ${n1(-8 * u)} ${n1(-high * 0.4 * u)}`;

  return {
    hide: hideOf(body, [split, 1], tailTo, "back"),
    fur: furOf(
      body,
      [split + 0.02, 0.86],
      -1,
      (share) => mix(9, 26, share) * u,
      "mane",
    ),
    neck: hideOf(neck, [0.02, 1], 0, "neck", -1),
    neckFur: furOf(neck, [0.3, 1], 1, () => 26 * u, "neck mane"),
    wing: {
      skin: `${start(root)}${bow(root, wrist, 0.14)}${bow(wrist, tips[0]!, -lean[0]!)}${hem}${bow(elbow, root, 0.1)}Z`,
      folds: tips
        .slice(0, 3)
        .map(
          (one, i) =>
            `${start(wrist)}${bow(wrist, one, -lean[i]!)}${bow(one, tips[i + 1]!, between[i]!)}${bow(tips[i + 1]!, wrist, lean[i + 1]!)}Z`,
        ),
      bones: tips.map(
        (one, i) => `${start(wrist)}${bow(wrist, one, -lean[i]!)}`,
      ),
      arm: `${start(root)}${bow(root, wrist, 0.14)}`,
      veins,
      light,
      hem: `${start(tips[0]!)}${hem}`,
      claw: `M${n1(wrist[0] - 8 * u)} ${n1(wrist[1] + 5 * u)}Q${n1(wrist[0] - 7 * u)} ${n1(wrist[1] - 18 * u)} ${n1(wrist[0] + 17 * u)} ${n1(wrist[1] - 31 * u)}Q${n1(wrist[0] + 7 * u)} ${n1(wrist[1] - 12 * u)} ${n1(wrist[0] + 8 * u)} ${n1(wrist[1] + 4 * u)}Z`,
    },
    haunch: pawOf(
      [
        [left + 0.29 * F, F * 0.42, 34 * u],
        [left + 0.23 * F, F * 0.58, 56 * u],
        [left + 0.13 * F, F * 0.76, 46 * u],
        [left + 0.07 * F, F * 0.9, 27 * u],
        [left + 0.09 * F, F * 0.965, 18 * u],
      ],
      1,
    ),
    arm: pawOf(
      [
        [right - 0.665 * F, F * 0.355, 5 * u],
        [right - 0.65 * F, F * 0.38, 27 * u],
        [right - 0.6 * F, F * 0.45, 46 * u],
        [right - 0.5 * F, F * 0.6, 56 * u],
        [right - 0.385 * F, F * 0.78, 38 * u],
        [right - 0.385 * F, F * 0.9, 28 * u],
        [right - 0.5 * F, F * 0.95, 20 * u],
      ],
      -1,
    ),
    farArm: pawOf(
      [
        [right - 0.24 * F, F * 0.55, 44 * u],
        [right - 0.12 * F, F * 0.72, 38 * u],
        [right - 0.08 * F, F * 0.85, 28 * u],
        [right - 0.12 * F, F * 0.93, 21 * u],
        [right - 0.21 * F, F * 0.955, 16 * u],
      ],
      -1,
    ),
    head,
    breath: [wisp(2, 40), wisp(-7, 28)],
    tail: hideOf(body, [0, split + 0.012], tailTo, "tail"),
    tailFur: furOf(
      body,
      [0.1, split],
      1,
      (share) => mix(4, 9, share) * u,
      "tail fur",
    ),
    fin: {
      skin: `M${finAt(-5, 14)}C${finAt(-12, 0)} ${finAt(-21, -10)} ${finAt(-24, -29)}Q${finAt(-14, -23)} ${finAt(-8, -32)}Q${finAt(-3, -42)} ${finAt(2, -49)}Q${finAt(4, -36)} ${finAt(12, -33)}Q${finAt(20, -34)} ${finAt(30, -38)}C${finAt(27, -16)} ${finAt(14, 0)} ${finAt(6, 14)}Z`,
      rays: `M${finAt(-1, 9)}Q${finAt(-12, -8)} ${finAt(-21, -26)}M${finAt(0, 8)}Q${finAt(-1, -20)} ${finAt(2, -45)}M${finAt(2, 9)}Q${finAt(16, -12)} ${finAt(28, -35)}`,
    },
  };
}

/** One long blade of straw, a twig or a streak of light: thick in the middle, a point at each end. */
export const blade = (points: Point[], half: number): string =>
  limbPath(points, half);

function limbPath(points: Point[], half: number): string {
  return pathOf(
    limb(
      through(points, 5),
      (share) => half * Math.sin(Math.PI * mix(0.08, 0.92, share)),
    ),
  );
}
