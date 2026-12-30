import {
  at,
  clamp,
  n1,
  pathOf,
  scattered,
  TAU,
  type Point,
} from "../../shell/drawing";
import type { ChangeModel } from "../change";
import type { Free, Stage } from "./rose";
import type { Name } from "./roseNames";
import { boxCracks } from "./rosePanes";
import type { Rose } from "./rosePetals";
import { round, sumOf } from "./roseShapes";

/**
 * The hall the rose stands in (0.239.0): a stone wall, a floor that takes the colour of all the glass, and where the wall has room a
 * tall window at each side, with a light for each folder named on that side. The lights of one window share its height by the square
 * roots of their folders' lines, and a light's dark foot is the share of them taken away.
 */

const SIDES = ["left", "right"] as const;
type Side = (typeof SIDES)[number];

/** One piece of plain glass: how light it is, and how far its hue is turned. */
type Quarry = { d: string; light: string; turn: number };

type Light = {
  group: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** How tall its lit part is; the rest is dark. */
  lit: number;
  /** A folder with no lines to count, of pictures or of files only moved, has clear glass, as its panes in the rose have. */
  clear: boolean;
  glass: Quarry[];
  cracks: string;
  /** The line from the folder's name, and where it ends. */
  lead: string;
  end: Point;
  /** The light it throws down across the hall. */
  fall: string;
};

export type Lancet = {
  side: Side;
  left: number;
  right: number;
  lights: Light[];
  /** Unlit scales in its pointed head, so that the lights below are the whole of the reading. */
  head: { d: string; light: string }[];
  headClip: string;
  /** The mouldings of its frame, from the outermost in. */
  stones: [string, string, string, string];
  sill: string;
  bars: string;
};

type Shaft = {
  bars: { x: number; width: number }[];
  top: number;
  base: number;
  caps: string;
  side: Side;
};

export type Hall = {
  ground: number;
  courses: string;
  glints: string;
  tiles: string;
  ribs: string;
  shafts: Shaft[];
  lancets: Lancet[];
};

/** A pointed arch over straight sides, `inset` inside its own edge. */
function arch(
  {
    left,
    right,
    spring,
    sill,
  }: { left: number; right: number; spring: number; sill: number },
  inset: number,
): string {
  const wide = right - left;
  const radius = wide - inset;
  const rise = Math.sqrt(Math.max(1, radius ** 2 - wide ** 2 / 4));
  const curve = `A${n1(radius)} ${n1(radius)} 0 0 1 `;
  return (
    `M${at([left + inset, sill - inset])}V${n1(spring)}` +
    `${curve}${at([(left + right) / 2, spring - rise])}` +
    `${curve}${at([right - inset, spring])}V${n1(sill - inset)}Z`
  );
}

/** Lozenges of glass over a box, a little past its edges; they are cut to the box when drawn. */
function lozenges(
  x: number,
  y: number,
  width: number,
  height: number,
  size: number,
  random: () => number,
): Quarry[] {
  const across = Math.max(2, Math.round(width / size));
  const wide = width / across;
  const tall = wide * 1.5;
  const found: Quarry[] = [];
  for (let row = 0; row * tall * 0.5 < height + tall / 2; row++)
    for (let i = 0; i <= across; i++) {
      const cx = x + (i + (row % 2 === 1 ? 0 : 0.5)) * wide;
      const cy = y + row * tall * 0.5;
      if (cx - wide / 2 > x + width - 1) continue;
      found.push({
        d: `M${at([cx, cy - tall / 2])}L${at([cx + wide / 2, cy])}L${at([cx, cy + tall / 2])}L${at([cx - wide / 2, cy])}Z`,
        light: (0.6 + (random() - 0.5) * 0.22).toFixed(3),
        turn: Math.round((random() - 0.5) * 30),
      });
    }
  return found;
}

/** The tall windows: at full height where they stand clear of the totals, below them otherwise, and none where the names need the wall. */
function layLancets(
  names: readonly Name[],
  model: ChangeModel,
  ground: number,
  { width, height }: Stage,
  free: Free,
): Lancet[] {
  const own = (side: Side) => names.filter((name) => name.side === side);
  const open = Math.min(
    width * 0.36,
    ...own("left").map((name) => name.box.left),
    ...own("right").map((name) => width - name.box.right),
  );
  const near = open - 34;
  const sill = Math.min(ground - 12, height - 74);
  const beside = near - free.right - 2;
  const full = beside > 78;
  const wide = full
    ? Math.min(190, beside, height * 0.3)
    : Math.min(near - 26, 170, (sill - free.bottom - 10) * 0.52);
  if (wide < (full ? 70 : 96)) return [];
  const top = full ? Math.max(26, free.top + 14) : free.bottom + 14;
  const inFrom = full
    ? free.right + 2 + (beside - wide) * 0.55
    : 24 + (near - 24 - wide) * 0.5;

  const linesOf = (group: number) => {
    const files = model.groups[group]!.files.map((i) => model.files[i]!);
    const added = sumOf(files, (file) => file.additions);
    const removed = sumOf(files, (file) => file.deletions);
    return { added, removed, all: added + removed };
  };

  return SIDES.map((side) => {
    const away = side === "left" ? -1 : 1;
    const left = side === "left" ? inFrom : width - inFrom - wide;
    const right = left + wide;
    const spring = top + wide * 0.866;
    const shape = { left, right, spring, sill };
    const inset = Math.max(6, wide * 0.075);
    const glassWide = wide - 2 * inset;
    const random = scattered(`a tall window at the ${side}`);

    const list = own(side).sort((a, b) => a.box.top - b.box.top);
    const bar = 4;
    const room = Math.max(1, sill - inset - spring - bar * (list.length - 1));
    const least = Math.min(15, (room / Math.max(1, list.length)) * 0.7);
    const size = (name: Name) =>
      Math.sqrt(Math.max(1, linesOf(name.group).all));
    const all = sumOf(list, size);
    let y = spring;
    const lights = list.map((name): Light => {
      const x = left + inset;
      const start = y;
      const tall = least + ((room - least * list.length) * size(name)) / all;
      const lines = linesOf(name.group);
      const dark =
        lines.removed > 0
          ? clamp(
              (tall * lines.removed) / lines.all,
              Math.min(3, tall / 2),
              tall - (lines.added > 0 ? Math.min(4, tall / 3) : 0),
            )
          : 0;
      const lit = tall - dark;
      y += tall + bar;
      const from =
        (side === "left" ? name.box.left : name.box.right) + away * 10;
      const wall = side === "left" ? right + 13 : left - 13;
      const middle = start + tall / 2;
      const half = (from + wall) / 2;
      const down = ground + (height - ground) * 0.5 - middle;
      const over = -away * down * 0.9;
      return {
        group: name.group,
        x,
        y: start,
        width: glassWide,
        height: tall,
        lit,
        clear: lines.all === 0,
        glass:
          lit > 0
            ? lozenges(x, start, glassWide, lit, wide > 100 ? 24 : 18, random)
            : [],
        cracks:
          dark > 3 ? boxCracks(x, start + lit, glassWide, dark, random) : "",
        lead: `M${at([from, name.middle])}C${at([half, name.middle])} ${at([half, middle])} ${at([wall, middle])}`,
        end: [wall, middle],
        fall: pathOf([
          [x, start],
          [x + glassWide, start],
          [x + glassWide + over, start + down],
          [x + glassWide + over, start + lit + down],
          [x + over, start + lit + down],
          [x, start + lit],
        ]),
      };
    });

    const head: Lancet["head"] = [];
    const across = wide > 120 ? 5 : 4;
    const scaleWide = glassWide / across;
    const scaleTall = scaleWide * 0.92;
    const until = lights.length > 0 ? spring : sill;
    for (
      let row = 0, down = top - scaleTall * 0.4;
      down < until;
      row++, down += scaleTall * 0.62
    )
      for (let i = -1; i <= across; i++) {
        const x = left + inset + (i + (row % 2 === 1 ? 0.5 : 0)) * scaleWide;
        const [end, belly] = [x + scaleWide, down + scaleTall * 0.7];
        head.push({
          light: (0.2 + random() * 0.13).toFixed(3),
          d: `M${at([x, down])}Q${at([x, belly])} ${at([x + scaleWide / 2, down + scaleTall])}Q${at([end, belly])} ${at([end, down])}Z`,
        });
      }

    return {
      side,
      left,
      right,
      lights,
      // The lowest first, so each hangs over the one below it.
      head: head.reverse(),
      headClip: arch(
        { ...shape, sill: lights.length > 0 ? spring + inset - 3 : sill },
        inset,
      ),
      stones: [
        arch(shape, -11),
        arch(shape, -7.5),
        arch(shape, -4),
        arch(shape, 1),
      ],
      sill: `M${at([left - 17, sill])}H${n1(right + 17)}l-5 9H${n1(left - 12)}Z`,
      bars: [
        ...lights
          .slice(1)
          .map(
            (light) =>
              `M${at([light.x - 2, light.y - 2])}h${n1(light.width + 4)}`,
          ),
        ...(lights.length > 0
          ? [`M${at([left + inset - 2, spring - 1])}H${n1(right - inset + 2)}`]
          : []),
      ].join(""),
    };
  });
}

/** Clustered shafts outside each tall window, or outside the names where there is none, carrying the ribs of the vault. */
function layShafts(
  rose: Rose,
  names: readonly Name[],
  lancets: readonly Lancet[],
  ground: number,
  width: number,
  totalsEnd: number,
): { shafts: Shaft[]; ribs: string } {
  const [cx, cy] = rose.centre;
  const { radius } = rose;
  const thick = radius * 0.062;
  const places = SIDES.map((side) => {
    const away = side === "left" ? -1 : 1;
    const window = lancets.find((lancet) => lancet.side === side);
    if (window) return { side, away, x: window[side] + away * thick * 2.6 };
    const out = names
      .filter((name) => name.side === side)
      .map((name) => Math.abs(name.box[side] - cx) + thick * 2.6);
    return { side, away, x: cx + away * Math.max(radius * 2.15, ...out) };
  });
  const [least, most] =
    lancets.length > 0
      ? [0, width]
      : [totalsEnd + thick * 1.7, width - thick * 2];
  if (places.some(({ x }) => x < least || x > most))
    return { shafts: [], ribs: "" };
  const shafts: Shaft[] = [];
  let ribs = "";
  for (const { side, away, x } of places) {
    const top = Math.max(26, cy - radius * 0.62);
    /* A cap at its head and the same turned over at its foot. */
    const cap = (y: number, down: number) => {
      const slim = thick * 1.2;
      const broad = thick * 1.7;
      const neck = y - down * thick * 0.75;
      const bend = y - down * thick * 0.3;
      return (
        `M${at([x - slim, neck])}H${n1(x + slim)}Q${at([x + slim, bend])} ${at([x + broad, y - down * 3])}` +
        `V${n1(y + down * 2)}H${n1(x - broad)}V${n1(y - down * 3)}Q${at([x - slim, bend])} ${at([x - slim, neck])}Z`
      );
    };
    shafts.push({
      side,
      top,
      base: ground,
      bars: [
        { x: x - thick * 1.15, width: thick * 0.72 },
        { x: x + thick * 0.43, width: thick * 0.72 },
        { x: x - thick * 0.55, width: thick * 1.1 },
      ],
      caps: cap(top, -1) + cap(ground, 1),
    });
    for (const rib of [0, 1, 2]) {
      const bend = x - away * radius * (0.35 + rib * 0.5);
      const end = x - away * radius * (0.9 + rib * 1.1);
      ribs += `M${at([x, top - 6])}C${at([x, top - radius * 0.6])} ${at([bend, -radius * 0.1])} ${at([end, -radius * 0.35])}`;
    }
  }
  return { shafts, ribs };
}

export function layHall(
  rose: Rose,
  names: readonly Name[],
  model: ChangeModel,
  stage: Stage,
  free: Free,
  keyed: boolean,
): Hall {
  const { width, height } = stage;
  const [cx, cy] = rose.centre;
  const { radius } = rose;
  const ground = Math.min(height - 24, cy + radius * 1.03);

  /* Dressed stone in courses, its joints never one over another, and a stone here and there that catches the light. */
  const random = scattered("the stones of the wall");
  const high = radius * 0.17;
  let courses = "";
  let glints = "";
  for (let y = ground - high; y > -high; y -= high) {
    courses += `M0 ${n1(y)}H${width}`;
    for (let x = -random() * high * 2; x < width;) {
      const wide = high * (1.7 + random() * 1.3);
      courses += `M${at([x, y])}v${n1(high)}`;
      if (random() < 0.2)
        glints += `M${at([x + 1, y + 1])}h${n1(wide - 2)}v${n1(high - 2)}h${n1(2 - wide)}Z`;
      x += wide;
    }
  }
  let tiles = "";
  for (let i = -18; i <= 18; i++) {
    const x = i * radius * 0.24;
    tiles += `M${at([cx + x, ground])}L${n1(cx + x * 2.1)} ${n1(height + 4)}`;
  }
  for (let y = ground, i = 0; y < height; i++) {
    tiles += `M0 ${n1(y)}H${width}`;
    y += 6 + i * 6;
  }

  const lancets = keyed ? [] : layLancets(names, model, ground, stage, free);
  const { shafts, ribs } = keyed
    ? { shafts: [], ribs: "" }
    : layShafts(rose, names, lancets, ground, width, free.right);
  return { ground, courses, glints, tiles, ribs, shafts, lancets };
}

/** Beams of light from each petal, together as wide as it is, thrown out into the hall. */
export function layRays(
  rose: Rose,
  width: number,
  height: number,
): { petal: number; strength: string; d: string }[] {
  const place = round(rose.centre);
  const { radius } = rose;
  const far = Math.hypot(width, height);
  return rose.petals.flatMap((one, petal) => {
    const random = scattered(`the light of petal ${petal}`);
    const count = Math.max(1, Math.round((one.angle * radius) / 46));
    const wide = one.angle / count;
    return Array.from({ length: count }, (_, i) => {
      const from = one.middle - one.angle / 2 + wide * (i + random() * 0.12);
      const to = from + wide * (0.72 + random() * 0.34);
      return {
        petal,
        strength: (0.5 + random() * 0.5).toFixed(2),
        d: pathOf([
          place(from, radius * 0.8),
          place(to, radius * 0.8),
          place(to + 0.03, far),
          place(from - 0.03, far),
        ]),
      };
    });
  });
}

/** Dust hanging in the light, none of it over the totals, where a speck reads as a full stop. */
export function layMotes(
  [cx, cy]: Point,
  reach: number,
  { width, height }: Stage,
  free: Free,
): { x: number; y: number; r: number; faint: string }[] {
  const random = scattered("dust in the light");
  return Array.from({ length: 54 }, () => {
    const angle = random() * TAU;
    const out = reach * (1.1 + random() ** 1.3 * 2.2);
    return {
      x: cx + Math.cos(angle) * out * 1.2,
      y: cy + Math.sin(angle) * out * 0.6,
      r: 0.6 + random() * 1.3,
      faint: (0.2 + random() * 0.5).toFixed(2),
    };
  }).filter(
    ({ x, y }) =>
      x > 4 &&
      x < width - 4 &&
      y > free.top + 4 &&
      y < height - 4 &&
      (x > free.right || y > free.bottom),
  );
}
