import { scattered, type Point } from "../../shell/drawing";
import type { ChangeModel, FilePart } from "../change";
import type { FileKind } from "../types";
import type { Pile } from "./hoardHeap";
import { curved, traced, type Bend } from "./hoardPen";

/**
 * The cave the hoard lies in (0.239.0): a far wall rough as uncut stone, teeth hanging from the roof, a wet floor, and under every pile
 * a hewn stone with its name. The gems are its only lamps, so each part of it takes the colour of the pile that lights it most.
 */
export type GemColour = FileKind | "gone";

export const colourOf = (file: FilePart): GemColour =>
  file.change === "removed" ? "gone" : file.binary ? "other" : file.kind;

/** Where a pile's light comes from, how far it reaches and which stones colour it. */
export type Light = { x: number; y: number; reach: number; colour: GemColour };

export function lightsOf(
  piles: readonly Pile[],
  model: ChangeModel,
  floor: number,
): Light[] {
  return piles.map(({ gems }) => {
    const colours = new Map<GemColour, number>();
    let [mass, x, y] = [0, 0, 0];
    for (const gem of gems) {
      const weight = gem.size * gem.size;
      const colour = colourOf(model.files[gem.file]!);
      colours.set(colour, (colours.get(colour) ?? 0) + weight);
      mass += weight;
      x += gem.x * weight;
      y += gem.y * weight;
    }
    const [colour] = [...colours].sort((a, b) => b[1] - a[1])[0]!;
    return {
      x: x / mass,
      y: y / mass,
      reach: floor * 0.2 + Math.sqrt(mass) * 1.75,
      colour,
    };
  });
}

/** The faces of the far wall that one colour lights as brightly: `tone` 1 is the faintest shown. */
export type WallFaces = { colour: GemColour; tone: number; d: string };
const WALL_TONES = 6;

export function wallOf(
  width: number,
  floor: number,
  lights: readonly Light[],
): WallFaces[] {
  const random = scattered("wall");
  const columns = Math.max(6, Math.round(width / 78));
  const rows = Math.max(3, Math.round(floor / 72));
  const corners = Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 3 }, (_, column): Point => {
      const across = column - 1 + (row % 2) * 0.5 + (random() - 0.5) * 0.62;
      // The wall meets the roof and the floor in a straight line.
      const down = row + (row > 0 && row < rows ? (random() - 0.5) * 0.66 : 0);
      return [(across * width) / columns, (down * floor) / rows];
    }),
  );
  const faces = new Map<string, WallFaces>();
  const face = (points: readonly Point[]) => {
    const x = points.reduce((sum, point) => sum + point[0], 0) / points.length;
    const y = points.reduce((sum, point) => sum + point[1], 0) / points.length;
    let strongest = 0;
    let colour = lights[0]!.colour;
    for (const light of lights) {
      const across = (x - light.x) / light.reach;
      const down = (y - light.y) / (light.reach * 0.9);
      const strength = Math.exp(-(across * across + down * down));
      if (strength > strongest) {
        strongest = strength;
        colour = light.colour;
      }
    }
    const lit = (strongest * 0.9 + 0.08) * (0.45 + random() * 0.75);
    const tone = Math.min(WALL_TONES - 1, Math.floor(lit * WALL_TONES));
    if (tone < 1) return;
    const key = `${colour} ${tone}`;
    const same = faces.get(key) ?? { colour, tone, d: "" };
    same.d += traced(points);
    faces.set(key, same);
  };
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns + 2; column++) {
      const a = corners[row]![column]!;
      const b = corners[row]![column + 1]!;
      const c = corners[row + 1]![column + 1]!;
      const d = corners[row + 1]![column]!;
      if ((row + column) % 2) {
        face([a, b, c]);
        face([a, c, d]);
      } else {
        face([a, b, d]);
        face([b, c, d]);
      }
    }
  return [...faces.values()];
}

export type Mote = { x: number; y: number; r: number; faint: number };

/** The stone teeth that hang from the roof, no two alike, and gold dust in the air. */
export function roofOf(width: number, height: number) {
  const random = scattered("cave");
  const teeth = (depth: number): string => {
    const deep = height * depth;
    const start: Point = [-20, deep * 0.6];
    const bends: Bend[] = [];
    let x = -20;
    while (x < width + 20) {
      const wide = 26 + random() * 90;
      const long = deep * (0.25 + random() * random() * 1.5);
      const lip = deep * (0.18 + random() * 0.22);
      bends.push(
        [
          [x + wide * 0.42, lip],
          [x + wide * 0.5, lip + long],
        ],
        [
          [x + wide * 0.58, lip],
          [x + wide, deep * (0.3 + random() * 0.3)],
        ],
      );
      x += wide;
    }
    return `${curved(start, bends, false)}V-5H-20z`;
  };
  return {
    teeth: [teeth(0.24), teeth(0.13)],
    motes: Array.from({ length: 34 }, (): Mote => ({
      x: width * (0.14 + random() * 0.8),
      y: height * (0.05 + random() * 0.6),
      r: 0.6 + random() * random() * 1.9,
      faint: 0.2 + random() * 0.5,
    })),
  };
}

/** Broken glints of each pile's light on the wet floor, below the stones. */
export function ripplesOf(lights: readonly Light[], from: number) {
  const random = scattered("wet");
  return lights.map(({ x, reach, colour }) => ({
    colour,
    d: Array.from({ length: 7 }, (_, i) => {
      const half = (reach * (0.5 - i * 0.05) * (0.35 + random() * 0.65)) / 2;
      const middle = x + (random() - 0.5) * reach * 0.5;
      const y = from + i * 5;
      return traced(
        [
          [middle - half, y],
          [middle + half, y],
        ],
        false,
      );
    }).join(""),
  }));
}

export type Slab = {
  face: string;
  top: string;
  lip: string;
  /** Its face is hewn: a row of uneven cuts, those under the lip in the light and those at the foot in shadow. */
  hewn: string[];
  /** The middle of the room its name is written in. */
  x: number;
  y: number;
};

/** The stone under a pile: its top, where the gems lie, and its face, where the name is. */
export function slabOf(
  { from, to }: Pick<Pile, "from" | "to">,
  floor: number,
  foot: number,
  seed: string,
): Slab {
  const random = scattered(`slab${seed}`);
  const [left, right] = [from - 3, to + 3];
  const lipAt = floor + 9;
  const cuts = Math.max(3, Math.round((right - left) / 60));
  const wide = (right - left) / cuts;
  const lip = Array.from({ length: cuts + 1 }, (_, i): Point => {
    const end = i === 0 || i === cuts;
    return [left + wide * i, lipAt + (random() - 0.5) * 5 - (end ? 2 : 0)];
  });
  const base = lip.map(([x], i): Point => {
    const inward = i === 0 ? 5 : i === cuts ? -5 : 0;
    return [x + inward, foot + (random() - 0.5) * 6];
  });
  const hewn = ["", "", ""];
  for (let i = 0; i < cuts; i++) {
    const [a, b] = [lip[i]!, lip[i + 1]!];
    const [c, d] = [base[i]!, base[i + 1]!];
    const waist: Point = [
      a[0] + wide * (0.3 + random() * 0.4),
      lipAt + (foot - lipAt) * (0.3 + random() * 0.4),
    ];
    hewn[0] += traced([a, b, waist]);
    hewn[1] += traced([b, d, waist]);
    hewn[2] += traced([c, d, waist]);
  }
  return {
    face: traced([...lip, ...[...base].reverse()]),
    top: traced([
      [left + 9, floor - 9],
      [right - 9, floor - 9],
      ...[...lip].reverse(),
    ]),
    lip: traced(lip, false),
    hewn,
    x: (left + right) / 2,
    y: (lipAt + foot) / 2,
  };
}

/** The same stone in a slim strip, with no room to be rough. */
export function lowSlabOf(
  { from, to }: Pick<Pile, "from" | "to">,
  floor: number,
  foot: number,
): Slab {
  const [left, right] = [from - 1, to + 1];
  const lip: Point[] = [
    [left, floor + 1],
    [right, floor + 1],
  ];
  return {
    face: traced([...lip, [right - 3, foot], [left + 3, foot]]),
    top: traced([
      [left + 4, floor - 4],
      [right - 4, floor - 4],
      ...[...lip].reverse(),
    ]),
    lip: traced(lip, false),
    hewn: [],
    x: (left + right) / 2,
    y: (floor + foot) / 2,
  };
}
