import { clamp } from "../../shell/drawing";
import type { ChangeModel, FilePart } from "../change";
import {
  colourOf,
  lightsOf,
  lowSlabOf,
  ripplesOf,
  roofOf,
  slabOf,
  wallOf,
  type GemColour,
  type Mote,
  type Slab,
  type WallFaces,
} from "./hoardCave";
import {
  lyingDragon,
  shaftOf,
  stretchedHead,
  type LyingDragon,
} from "./hoardDragon";
import {
  holdingOf,
  pieceOf,
  starOf,
  tagOf,
  type Holding,
  type Piece,
  type Tag,
} from "./hoardGem";
import { heapOf, type Gem, type Pile } from "./hoardHeap";
import { inOneLine, inTwoLines } from "./hoardNames";

/**
 * A change to the code as a dragon's hoard (0.239.0): every file one gem, its area as large as its lines are many, piled by folder on
 * stones with the folders' names, and a dragon lying round them. What was added is bright cut stone, what was removed is dark and
 * cracked; a new file has a star, one with a new name a jeweller's tag, one taken away leaves its empty setting, and one with no lines
 * to count is a pearl. Everything the picture shows is worked out here, with no screen.
 */
export type { GemColour } from "./hoardCave";

export type PlacedGem = Gem & {
  part: FilePart;
  colour: GemColour;
  piece: Piece;
};

export type NamedStone = {
  /** Its place in the model's groups. */
  group: number;
  slab: Slab;
  lines: { text: string; y: number }[];
};

/** What shows a file is new, or has a new name: over every gem, so a neighbour never hides it. */
export type Mark = { x: number; y: number } & (
  { kind: "star"; size: number; d: string } | { kind: "tag"; tag: Tag }
);

type Heap = {
  floor: number;
  /** The size its names are written in. */
  nameSize: number;
  stones: NamedStone[];
  /** The largest first, so a small one is never behind its neighbours' corners. */
  gems: PlacedGem[];
  marks: Mark[];
};

export type OpenHoard = Heap & {
  dragon: LyingDragon;
  wall: WallFaces[];
  teeth: string[];
  motes: Mote[];
  ripples: { colour: GemColour; d: string }[];
  /** The middle of the largest pile, which lights the cave and the wing. */
  heart: number;
};

export type FoldedHoard = Heap & {
  /** The gem whose file is shown: in its gold setting, in a shaft of light; its stone, and the light. */
  held: (PlacedGem & { holding: Holding; group: number; shaft: string }) | null;
};

export type Asked = {
  model: ChangeModel;
  names: readonly string[];
  width: number;
  height: number;
  /** Whether the totals stand in one line along the top, as in a narrow window, or in a block at the top left. */
  totalsInLine: boolean;
  /** How large the person has letters drawn: 1 as they come. */
  letters: number;
  /** How wide a text is at a size, as the picture writes it. */
  measure: (text: string, size: number) => number;
};

/** The room of the totals: a block at the top left, or in a narrow window a line along the top, in two where the letters are large. */
const totalsOf = ({ width, letters }: Asked) => ({
  right: 22 + 162 * letters,
  foot: 16 + 230 * letters,
  line: letters * (width < 390 * letters ? 62 : 40),
});

function placed(model: ChangeModel, piles: readonly Pile[]): PlacedGem[] {
  return piles
    .flatMap((pile) => pile.gems)
    .map((gem) => {
      const part = model.files[gem.file]!;
      const [colour, piece] = [colourOf(part), pieceOf(part, gem.size)];
      return { ...gem, part, colour, piece };
    })
    .sort((a, b) => b.weight - a.weight || a.file - b.file);
}

/** The marks of the gems that need one; `star` and `tag` are the least and the most those may measure. */
function marksOf(
  gems: readonly PlacedGem[],
  width: number,
  star: readonly [number, number],
  tag: readonly [number, number],
): Mark[] {
  return gems.flatMap(({ part, x, y, size }): Mark[] => {
    if (part.change === "added") {
      const rays = clamp(size * 0.62, Math.min(star[0], size), star[1]);
      const at = clamp(x + size * 0.5, rays, width - rays);
      const above = Math.max(rays * 0.8, y - size * 0.55);
      return [{ kind: "star", x: at, y: above, size: rays, d: starOf(rays) }];
    }
    if (part.change === "renamed") {
      const long = clamp(size * 0.5, tag[0], tag[1]);
      const at = clamp(x + size * 0.5, long, width - long);
      return [{ kind: "tag", x: at, y: y + size * 0.1, tag: tagOf(long) }];
    }
    return [];
  });
}

/** The whole picture. It never asks which file is pointed at, so pointing costs nothing. */
export function openHoard(asked: Asked): OpenHoard {
  const { model, names, width, height, totalsInLine, letters } = asked;
  const totals = totalsOf(asked);
  // Larger letters need a taller stone.
  const floor = height - 94 - 34 * (letters - 1);
  // On a low stage the totals reach almost to the floor: then the dragon and its hoard lie beside them.
  const beside = !totalsInLine && floor - totals.foot < 100;
  const slim = width - (beside ? totals.right : 0) < 560;
  const from = beside ? totals.right : slim ? 10 : 22;
  const dragon = lyingDragon({
    left: beside ? totals.right - 24 : 0,
    right: width,
    top: totalsInLine ? totals.line - 12 : 0,
    floor,
    finTop: beside || totalsInLine ? 0 : totals.foot + 20,
  });
  const top = (x: number) =>
    totalsInLine ? totals.line : x < totals.right ? totals.foot : 0;
  // On narrow stones larger letters would leave no whole word, so there they grow only a little.
  const nameSize =
    (slim ? 12 : width < 1150 ? 13 : 14.5) *
    (slim ? Math.min(letters, 1.25) : letters);
  const wide = (text: string) => asked.measure(text, nameSize);

  const piles = heapOf(model, names, {
    from,
    to: width - (slim ? 10 : 22),
    gap: slim ? 6 : 12,
    floor: floor + 3,
    roof: (x) =>
      Math.max(floor * 0.08, top(x), x > dragon.chin.from ? dragon.chin.y : 0),
    least: clamp(height / 40, 11, 17),
    largest: Math.min(height * 0.2, 150),
    sink: 6,
    gather: 0.62,
    // Where the stones are narrow, piles rise steeper, or their gems would be too small to press.
    steep: clamp(0.62 + (1200 - width) / 700, 0.62, 1.3),
    highest: floor * 0.66,
    high: floor * clamp(0.52 + (3.2 - width / floor) * 0.2, 0.5, 0.62),
    wide,
    naming: inTwoLines,
    nameRoom: clamp(width / 11.5, 84, 130) * letters,
    beside: slim ? 10 : 24,
    forNames: slim ? 0.8 : 1,
    held: null,
    heldLeast: 0,
  });
  const gems = placed(model, piles);
  const lights = lightsOf(piles, model, floor);
  const mass = ({ gems: all }: Pile) =>
    all.reduce((sum, { size }) => sum + size * size, 0);
  const largest = piles.reduce((a, b) => (mass(b) > mass(a) ? b : a));
  const apart = nameSize * 0.59;
  return {
    floor,
    nameSize,
    dragon,
    gems,
    stones: piles.map((pile) => {
      const slab = slabOf(pile, floor, height - 52, names[pile.group]!);
      const middle = (pile.lines.length - 1) / 2;
      const lines = pile.lines.map((text, i) => ({
        text,
        y: slab.y + nameSize * 0.32 + (i - middle) * apart * 2,
      }));
      return { group: pile.group, slab, lines };
    }),
    marks: marksOf(gems, width, [15, 36], [10, 22]),
    wall: wallOf(width, floor, lights),
    ...roofOf(width, height),
    ripples: ripplesOf(lights, height - 38),
    heart: (largest.from + largest.to) / 2,
  };
}

/** The same hoard folded away: every pile pressed low on its own stone, with the gem of the file shown held up in the light. */
export function foldedHoard(asked: Asked, chosen: string | null): FoldedHoard {
  const { model, names, width, height } = asked;
  const { hoardTo } = stretchedHead(width);
  const from = 12;
  // The strip is as low whatever the size of the letters, so they grow only as far as the gems can spare.
  const narrow = width < 700;
  const nameSize = narrow ? 12 : 13 * Math.min(asked.letters, 1.35);
  const floor = height - 12 - nameSize;
  const wide = (text: string) => asked.measure(text, nameSize);
  // The longest names that all fit side by side.
  const gap = 7;
  const nameRoom =
    [260, 220, 185, 160, 140, 122, 106, 92, 78].find((room) => {
      const taken = names.map((name) =>
        Math.max(0, ...inOneLine.write(name, room, wide).map(wide)),
      );
      const all = taken.reduce((sum, one) => sum + one + 14 + gap, 0);
      return all < (hoardTo - from) * 0.88;
    }) ?? 66;
  const held = model.files.findIndex((file) => file.path === chosen);
  const heap = heapOf(model, names, {
    from,
    to: hoardTo,
    gap,
    floor,
    roof: (x) => (x < 44 ? 34 : 7),
    least: clamp(Math.sqrt((hoardTo * 34) / model.files.length) / 2.9, 6, 13),
    largest: 27,
    sink: 1.5,
    gather: 0.2,
    steep: narrow ? 1.6 : 0.7,
    high: 44,
    highest: Infinity,
    wide,
    naming: inOneLine,
    nameRoom,
    beside: narrow ? 9 : 14,
    forNames: narrow ? 0.8 : 1,
    held: held < 0 ? null : held,
    heldLeast: 16,
  });
  const gems = placed(model, heap);
  const one = gems.find((gem) => gem.file === held);
  const others = gems.filter((gem) => gem !== one);
  return {
    floor,
    nameSize,
    gems: others,
    stones: heap.map((pile) => ({
      group: pile.group,
      slab: lowSlabOf(pile, floor, height - 1),
      lines: pile.lines.map((text) => ({ text, y: height - 8 })),
    })),
    marks: marksOf(gems, width, [7, 14], [6, 9]),
    held: one
      ? {
          ...one,
          piece: pieceOf(one.part, one.size * 0.91),
          holding: holdingOf(one.part, one.size * 1.06),
          group: heap.find((pile) => pile.gems.some((g) => g.file === held))!
            .group,
          shaft: shaftOf(one.x, one.size + 16, floor),
        }
      : null,
  };
}
