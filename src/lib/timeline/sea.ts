import {
  clamp,
  limb,
  n1,
  pathOf,
  scattered,
  TAU,
  through,
  type Point,
} from "../shell/drawing";
import { drawLeviathan } from "./leviathan";
import type { Chart } from "./rivers";

/**
 * Where the moon, the sea dragon, the compass and the rest stand on the sea beside the chart's coast (0.242.0). However narrow or low
 * the sea is, each is whole and none lies over another: what there is no room for is left out. Tested with no screen.
 */
export interface Box {
  x: number;
  y: number;
  scale: number;
}
export interface Sea {
  left: number;
  width: number;
  height: number;
  moon: { x: number; y: number; r: number };
  /** Moonlight on the water, wider the nearer it lies. */
  light: string;
  dragon: Box;
  compass: { x: number; y: number; r: number };
  island: Box | null;
  whale: Box | null;
}

export const DRAGON = drawLeviathan();
/** How much room the island and the whale take at their own size. */
export const ISLAND = { width: 210, height: 118 };
export const WHALE = { width: 190, height: 104 };

export function furnish(chart: Chart): Sea {
  const spread = chart.width - chart.shore;
  const { horizon } = chart;
  const foot = chart.height - 16;
  const clear = Math.min(26, spread * 0.16);
  const inner = spread - clear - 12;
  const deep = foot - horizon;
  const top = Math.max(
    horizon + Math.min(30, deep * 0.03),
    // On a narrow sea it lies right under the word at the scale's end, so clear of it.
    chart.narrow ? chart.top - 4 : 0,
  );
  // One product or two make a low sea: the compass then lies beside the dragon, so neither is a speck in the middle of it.
  const low = deep < inner * 1.1;
  const r = low
    ? clamp(Math.min(inner * 0.17, deep * 0.32), 20, 118)
    : clamp(Math.min(inner * 0.36, deep * 0.17), 20, 118);
  const scale = clamp(
    low
      ? Math.min(
          (inner - r * 2 - 20) / DRAGON.width,
          (foot - top) / DRAGON.height,
        )
      : Math.min(inner / DRAGON.width, (deep - r * 2 - 44) / DRAGON.height),
    0.12,
    1.3,
  );
  const dragon = {
    x: low ? clear + 4 : clear + (inner - DRAGON.width * scale) * 0.55,
    y: top,
    scale,
  };
  let y = low ? foot - r * 2 - 14 : dragon.y + DRAGON.height * scale + 14;
  const compass = {
    x: low ? clear + inner - r - 4 : clear + clamp(inner * 0.56, r, inner - r),
    y: y + r + 2,
    r,
  };
  y = compass.y + r + 24;
  const size = (box: { width: number }) => Math.min(1.35, inner / box.width);
  const tall = (box: { width: number; height: number }) =>
    box.height * size(box);
  const wanted = [ISLAND, WHALE];
  const fits = wanted.filter(
    (_, i) =>
      y + wanted.slice(0, i + 1).reduce((sum, box) => sum + tall(box) + 26, 0) <
      foot,
  );
  // What is left over is shared out between them, so a high chart has no bare water at its foot.
  const spare =
    (foot - y - fits.reduce((sum, box) => sum + tall(box), 0)) /
    (fits.length + 1);
  const put = (box: { width: number; height: number }, share: number) => {
    if (!fits.includes(box)) return null;
    y += Math.min(spare, 130);
    const at = {
      x: clear + (inner - box.width * size(box)) * share,
      y,
      scale: size(box),
    };
    y += tall(box);
    return at;
  };
  const island = put(ISLAND, 0.8);
  const whale = put(WHALE, 0.15);

  const moon = {
    x: clamp(spread * 0.7, 26, spread - 40),
    y: horizon * 0.46,
    r: Math.min(34, horizon * 0.34),
  };
  const steady = scattered("moonlight");
  const reach = Math.min(deep * 0.62, 460);
  let light = "";
  for (let down = 5; down < reach; down += 4 + down * 0.028) {
    const share = down / reach;
    const wide = moon.r * (0.5 + share * 1.5);
    const pieces = 1 + Math.floor(steady() * 3);
    for (let i = 0; i < pieces; i++) {
      const long = (8 + steady() * wide * 0.8) * (1 - share * 0.35);
      const x = moon.x + (steady() - 0.5) * wide * 1.6 - long / 2;
      light += `M${n1(x)} ${n1(horizon + down)}q${n1(long / 2)} ${n1(-1 - share * 3)} ${n1(long)} 0`;
    }
  }
  return {
    left: chart.shore,
    width: spread,
    height: chart.height,
    moon,
    light,
    dragon,
    compass,
    island,
    whale,
  };
}

/** A palm: its trunk, and leaves that hang from its crown, each a blade with a rib. */
function palm(x: number, y: number, high: number, lean: number) {
  const top: Point = [x + lean, y - high];
  const trunk = pathOf(
    limb(
      through([[x, y], [x + lean * 0.3, y - high * 0.5], top] as Point[], 6),
      (s) => 2.1 - s * 0.9,
    ),
  );
  let leaves = "";
  for (const [turn, long] of [
    [-2.95, 17],
    [-2.5, 19],
    [-1.95, 16],
    [-1.2, 16],
    [-0.65, 19],
    [-0.2, 17],
  ] as const) {
    const [dx, dy] = [Math.cos(turn) * long, Math.sin(turn) * long];
    const tip: Point = [top[0] + dx, top[1] + dy * 0.45 + 7];
    const over: Point = [top[0] + dx * 0.55, top[1] + dy * 0.8 - 3];
    const under: Point = [top[0] + dx * 0.6, top[1] + dy * 0.6 + 3.4];
    leaves += `M${n1(top[0])} ${n1(top[1])}Q${n1(over[0])} ${n1(over[1])} ${n1(tip[0])} ${n1(tip[1])}Q${n1(under[0])} ${n1(under[1])} ${n1(top[0])} ${n1(top[1])}Z`;
  }
  return { trunk, leaves };
}
/** The island's palms, the nearer ones larger. */
export const PALMS = [
  palm(36, 98, 25, -7),
  palm(47, 99, 18, 5),
  palm(163, 98, 27, 8),
  palm(174, 99, 19, -3),
];

/** The compass rose about its own middle, one across: its points in halves of light and shade, and the marks round its rim. */
export function rose(): {
  light: string;
  shade: string;
  small: string;
  smallShade: string;
  ticks: string;
} {
  const point = (turn: number, out: number): Point => [
    Math.sin(turn) * out,
    -Math.cos(turn) * out,
  ];
  const half = (
    i: number,
    of: number,
    out: number,
    waist: number,
    side: number,
  ) =>
    pathOf([
      [0, 0],
      point((i / of) * TAU, out),
      point(((i + side * 0.5) / of) * TAU, waist),
    ]);
  const round = (
    of: number,
    out: number,
    waist: number,
    side: number,
    skip = 0,
  ) =>
    Array.from({ length: of }, (_, i) => i)
      .filter((i) => !skip || i % skip !== 0)
      .map((i) => half(i, of, out, waist, side))
      .join("");
  return {
    light: round(4, 100, 20, -1),
    shade: round(4, 100, 20, 1),
    small: round(8, 70, 17, -1, 2) + round(16, 50, 15, -1, 2),
    smallShade: round(8, 70, 17, 1, 2) + round(16, 50, 15, 1, 2),
    ticks: Array.from({ length: 72 }, (_, i) => {
      const [ax, ay] = point((i / 72) * TAU, i % 6 === 0 ? 74 : 78);
      const [bx, by] = point((i / 72) * TAU, 83);
      return `M${n1(ax)} ${n1(ay)}L${n1(bx)} ${n1(by)}`;
    }).join(""),
  };
}

/** The lines old charts draw from the compass to every quarter, for finding a course. */
export function courses(sea: Sea, chart: Chart): string {
  const x = sea.left + sea.compass.x;
  const { y, r } = sea.compass;
  const far = chart.width + chart.height;
  return Array.from({ length: 32 }, (_, i) => {
    const turn = (i / 32) * TAU;
    return `M${n1(x + Math.cos(turn) * r * 0.88)} ${n1(y + Math.sin(turn) * r * 0.88)}L${n1(x + Math.cos(turn) * far)} ${n1(y + Math.sin(turn) * far)}`;
  }).join("");
}
