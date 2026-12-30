import { clamp, scattered } from "../../shell/drawing";
import type { ChangeModel } from "../change";
import { closeOf, depthOf, linesOf } from "./hoardGem";
import type { NameStyle, Wide } from "./hoardNames";

/**
 * Where every gem of the hoard lies (0.239.0): each group of files a pile on a stone of its own, the heaviest in the middle. Gems are
 * let fall one after another, the largest first, and each comes to rest where it lies lowest and nearest its pile's middle; then all
 * grow together for as long as every one of them still has a place, so a gem's area follows its lines across the whole hoard.
 */
export type Gem = {
  /** Its place in the model's list of files. */
  file: number;
  x: number;
  y: number;
  size: number;
  /** Its lines, and a little more; its area follows it. */
  weight: number;
  /** How near another gem may come to its middle. */
  close: number;
  /** How far from its middle a press still means this one: a small gem answers for a little room round it. */
  answers: number;
};

export type Pile = {
  /** Its place in the model's list of groups. */
  group: number;
  /** The name on its stone, in one line or two, cut to fit; none where there is no room for a word. */
  lines: string[];
  from: number;
  to: number;
  gems: Gem[];
};

export type Ground = {
  from: number;
  to: number;
  /** Between one stone and the next. */
  gap: number;
  floor: number;
  /** What hangs over the floor: a gem stays below it. */
  roof: (x: number) => number;
  /** The smallest and the largest gem, as long as there is room for them. */
  least: number;
  largest: number;
  /** How deep a gem may lie in the stone's own hollows. */
  sink: number;
  /** How strongly a pile keeps to its middle: low, and it spreads along its stone before it rises. */
  gather: number;
  /** How high a pile may rise: for its width, as long as it stays under `high` or, a wide one, under `highest`. */
  steep: number;
  high: number;
  highest: number;
  wide: Wide;
  naming: NameStyle;
  /** The room a name asks for before it is written in two lines, or cut; and the room beside it. */
  nameRoom: number;
  beside: number;
  /** How much of the floor the names may ask for before the gems do: less than all of it where stones are narrow. */
  forNames: number;
  /** The file whose gem is in hand, and how small it may get: the others make room for its setting. */
  held: number | null;
  heldLeast: number;
};

type Slot = { from: number; to: number };

/** A gem before it has a place. */
type Loose = {
  file: number;
  weight: number;
  least: number;
  sink: number;
  /** For a size of 1: how near another may come, and how far down its lowest place is. */
  close: number;
  depth: number;
  held: boolean;
};

type LoosePile = { group: number; gems: Loose[]; weight: number };

/** Every gem weighs its lines and this much more, so that a file of one line still shows; a file with none to count weighs a few. */
const LIGHTEST = 2;
const PEARL_WEIGHT = 9;
const HELD_CLOSE = 1.14;
/** The bare stone at both ends of a name. */
const NAME_EDGES = 8;
/** How far a press beside a small gem may be from its middle. */
const ANSWERS_TO = 22;

const sum = (numbers: readonly number[]): number =>
  numbers.reduce((total, one) => total + one, 0);

/** The widths for the largest share that fits in the room; `widths` never shrink as the share grows. */
function poured(room: number, widths: (share: number) => number[]): number[] {
  let share = 0;
  for (let step = room; step > 0.5; step /= 2)
    if (sum(widths(share + step)) <= room) share += step;
  return widths(share);
}

/**
 * How large the gems are drawn. `scale` is what a gem's size is to the root of its weight; `small` is how much of the smallest size is
 * kept, 1 unless there are so many files that not every one would have a place.
 */
type Fit = { scale: number; small: number };

function sizeOf(one: Loose, { scale, small }: Fit): number {
  // The one in hand is the last to give way.
  const kept = one.held && small > 0.2 ? Math.max(small, 0.8) : small;
  return Math.max(one.least * kept, Math.sqrt(one.weight) * scale);
}

/** One pile between two places at one size, gathered at `mid`; null when a gem finds no place. */
function pileUp(
  loose: readonly Loose[],
  { from, to }: Slot,
  mid: number,
  fit: Fit,
  ground: Ground,
): Gem[] | null {
  const { floor, roof, gather } = ground;
  const half = Math.max(mid - from, to - mid);
  const wide = to - from;
  const tall = Math.max(
    Math.min(ground.highest, ground.steep * wide),
    Math.min(ground.high, 0.74 * wide),
  );
  /** Those that lie already, from left to right, so that a gem looks only at those within its reach. */
  const lying: Gem[] = [];
  let widest = 0;

  for (const one of loose) {
    const size = sizeOf(one, fit);
    const close = size * one.close;
    const lowest = floor + one.sink * fit.small - size * one.depth;
    let best = { cost: Infinity, x: 0, y: 0 };

    const touches = (other: Gem, x: number, y: number) => {
      const far = other.close + close - 0.05;
      const [dx, dy] = [other.x - x, other.y - y];
      return dx * dx + dy * dy < far * far;
    };
    /** Whether nothing lies there already, asking outward from the `near`th gem as far as any could reach. */
    const free = (x: number, y: number, near: number) => {
      const reach = widest + close;
      for (let i = near; i < lying.length; i++) {
        if (lying[i]!.x - x > reach) break;
        if (touches(lying[i]!, x, y)) return false;
      }
      for (let i = near - 1; i >= 0; i--) {
        if (x - lying[i]!.x > reach) break;
        if (touches(lying[i]!, x, y)) return false;
      }
      return true;
    };
    const consider = (x: number, y: number, near = 0) => {
      const cost = floor - y + Math.abs(x - mid) * gather;
      if (cost >= best.cost) return;
      if (x - close < from || x + close > to || y > lowest + 0.01) return;
      // A heap's sides slope: the further from its middle, the lower a gem may lie.
      const slope = tall * (1 - (0.8 * Math.abs(x - mid)) / half);
      if (lying.length > 1 && floor - y > slope + close) return;
      const top = Math.max(roof(x - close), roof(x), roof(x + close));
      if (y - close >= top && free(x, y, near)) best = { cost, x, y };
    };

    if (lying.length === 0)
      consider(clamp(mid, from + close, to - close), lowest);
    for (const [i, left] of lying.entries()) {
      // On the ground, against one that lies there.
      const reach = left.close + close;
      const down = lowest - left.y;
      if (Math.abs(down) < reach) {
        const along = Math.sqrt(reach * reach - down * down);
        consider(left.x - along, lowest, i);
        consider(left.x + along, lowest, i);
      }
      // In the hollow between two; the one in hand stands on the stone itself, where its light falls.
      if (one.held) continue;
      const furthest = left.close + widest + close * 2;
      for (let k = i + 1; k < lying.length; k++) {
        const right = lying[k]!;
        const dx = right.x - left.x;
        if (dx >= furthest) break;
        const dy = right.y - left.y;
        const other = right.close + close;
        const far = Math.sqrt(dx * dx + dy * dy);
        if (far >= reach + other || far < 0.01) continue;
        const along = (reach * reach - other * other + far * far) / (2 * far);
        const up = Math.sqrt(Math.max(0, reach * reach - along * along));
        const x = left.x + (dx * along + dy * up) / far;
        const y = left.y + (dy * along - dx * up) / far;
        if (x > left.x - 0.1 && x < right.x + 0.1) consider(x, y, i);
      }
    }
    if (best.cost === Infinity) return null;
    const { x, y } = best;
    const after = lying.findIndex((other) => other.x > x);
    lying.splice(after < 0 ? lying.length : after, 0, {
      file: one.file,
      x,
      y,
      size,
      weight: one.weight,
      close,
      answers: size,
    });
    widest = Math.max(widest, close);
  }
  return lying;
}

/** The first in the middle, the others beside it in turn, so the hoard rises to one crown. */
function crowned<T>(items: readonly T[]): T[] {
  const left = items.filter((_, i) => i > 0 && i % 2 === 0).reverse();
  const right = items.filter((_, i) => i % 2 === 1);
  return [...left, ...items.slice(0, 1), ...right];
}

/** Each group's gems, the heaviest first, in the order their stones stand. */
function looseOf(model: ChangeModel, ground: Ground): LoosePile[] {
  const random = scattered(`heap${model.files.length}`);
  const piles = model.groups.map((group, at) => {
    const gems = group.files
      .map((index): Loose => {
        const file = model.files[index]!;
        const held = index === ground.held;
        return {
          file: index,
          weight: (file.binary ? PEARL_WEIGHT : linesOf(file)) + LIGHTEST,
          least: held ? ground.heldLeast : ground.least,
          sink: random() * ground.sink,
          close: held ? HELD_CLOSE : closeOf(file),
          depth: depthOf(file),
          held,
        };
      })
      .sort((a, b) => b.weight - a.weight || a.file - b.file);
    return { group: at, gems, weight: sum(gems.map((gem) => gem.weight)) };
  });
  return crowned(
    piles.sort((a, b) => b.weight - a.weight || a.group - b.group),
  );
}

/** The width each stone needs for its name and its smallest pile; where the floor is too short, the widest give way and short names stay whole. */
function leastWidths(
  piles: readonly LoosePile[],
  names: readonly string[],
  ground: Ground,
  room: number,
): number[] {
  const wanted = piles.map(({ group, gems }) => {
    const { naming, nameRoom, wide } = ground;
    const lines = naming.write(names[group]!, nameRoom, wide);
    return Math.max(
      ...lines.map((line) => wide(line) + ground.beside),
      // A little more where that saves a word from being cut short.
      Math.min(
        naming.uncut(names[group]!, wide) + NAME_EDGES + 1,
        nameRoom * 1.9,
      ),
      ground.least * 2.4 * Math.min(3, gems.length),
      gems.some((gem) => gem.held) ? ground.heldLeast * HELD_CLOSE * 2 + 8 : 0,
    );
  });
  const allowed = room * ground.forNames;
  return sum(wanted) <= allowed
    ? wanted
    : poured(allowed, (cap) => wanted.map((width) => Math.min(width, cap)));
}

const spanOf = (gems: readonly Gem[]): Slot => ({
  from: Math.min(...gems.map((gem) => gem.x - gem.size)),
  to: Math.max(...gems.map((gem) => gem.x + gem.size)),
});

/** How one way of laying the hoard came out: a pile with a gem left over is null. */
type Laid = (Gem[] | null)[];
const whole = (laid: Laid): laid is Gem[][] =>
  laid.every((gems) => gems !== null);

/** Stones side by side along the floor, each as wide as it is said to be. */
function slotsOf(widths: readonly number[], { from, gap }: Ground): Slot[] {
  let x = from;
  return widths.map((width) => {
    const slot = { from: x, to: x + width };
    x += width + gap;
    return slot;
  });
}

function layAll(
  piles: readonly LoosePile[],
  slots: readonly Slot[],
  fit: Fit,
  ground: Ground,
): Laid {
  return piles.map(({ gems }, i) => {
    const inside = { from: slots[i]!.from + 3, to: slots[i]!.to - 3 };
    // Each pile leans a little towards the hoard's own middle.
    const across =
      ((inside.from + inside.to) / 2 - ground.from) / (ground.to - ground.from);
    const lean = clamp(0.5 + (0.5 - across) * 0.25, 0.3, 0.7);
    const mid = inside.from + (inside.to - inside.from) * lean;
    const laid = pileUp(gems, inside, mid, fit, ground);
    const held = gems.find((gem) => gem.held);
    if (laid || !held) return laid;
    // No room was left on the stone for the one in hand: it takes its place first, and the others lie round it.
    const others = gems.filter((gem) => gem !== held);
    return pileUp([held, ...others], inside, mid, fit, ground);
  });
}

/**
 * Each stone as wide as its pile, and what is left shared out: first to those whose names are cut short, then equally. Null where the
 * piles do not fit so. `uncut` is the width at which each stone's name is whole.
 */
function evenly(
  laid: readonly Gem[][],
  least: readonly number[],
  uncut: readonly number[],
  room: number,
): number[] | null {
  const needs = laid.map((gems) => {
    const span = spanOf(gems);
    return span.to - span.from + 8;
  });
  const bare = needs.map((need, i) => Math.max(least[i]!, need));
  if (sum(bare) > room) return null;
  const named = poured(room, (share) =>
    bare.map((width, i) => Math.max(width, Math.min(uncut[i]!, width + share))),
  );
  return poured(room, (share) =>
    named.map((width, i) => Math.max(width, needs[i]! + share)),
  );
}

/** A pile moved to the middle of its stone, where what hangs over it leaves room. */
function centred(gems: Gem[], slot: Slot, { roof }: Ground): Gem[] {
  const span = spanOf(gems);
  const by = (slot.from + slot.to - span.from - span.to) / 2;
  const moved = gems.map((gem) => ({ ...gem, x: gem.x + by }));
  const clear = moved.every(({ x, y, close }) =>
    [x - close, x, x + close].every((place) => y - close >= roof(place)),
  );
  return clear ? moved : gems;
}

/** A small gem may be pressed a little beside it, as far as its nearest neighbour. */
function answering(gems: readonly Gem[]): void {
  for (const gem of gems) {
    let far = ANSWERS_TO;
    for (const other of gems)
      if (other !== gem)
        far = Math.min(
          far,
          Math.hypot(other.x - gem.x, other.y - gem.y) - other.size,
        );
    gem.answers = Math.max(gem.size, far);
  }
}

/** The whole hoard on one floor: every file of the model is in exactly one pile. `names` are those of the model's groups. */
export function heapOf(
  model: ChangeModel,
  names: readonly string[],
  ground: Ground,
): Pile[] {
  const piles = looseOf(model, ground);
  const room = ground.to - ground.from - ground.gap * (piles.length - 1);
  const least = leastWidths(piles, names, ground, room);

  // A heavier pile has a wider stone, though not by as much as it is heavier.
  const powers = piles.map(({ weight }) => Math.pow(weight, 0.62));
  const spare = Math.max(0, room - sum(least));
  let widths = least.map(
    (width, i) => width + (spare * powers[i]!) / sum(powers),
  );

  // No gem is larger than its lines are worth, however much room there is: one line is never a boulder.
  const heaviest = Math.sqrt(
    Math.max(...piles.map(({ gems }) => gems[0]!.weight)),
  );
  const most = Math.min(ground.largest, 30 + 11 * heaviest) / heaviest;
  // Begun where the gems would fill about a fifth of their room, so that few tries are needed.
  const high = Math.min(ground.high, (ground.steep * room) / piles.length);
  const filled = Math.PI * sum(piles.map(({ weight }) => weight));
  let fit: Fit = {
    scale: Math.min(most, Math.sqrt((room * high * 0.2) / filled)),
    small: 1,
  };
  let slots = slotsOf(widths, ground);
  let tried = layAll(piles, slots, fit, ground);

  // A very large commit: the smallest gem grows smaller still, until every one has a place.
  for (let tries = 0; !whole(tried) && tries < 80; tries++) {
    fit = { scale: fit.scale * 0.84, small: fit.small * 0.84 };
    tried = layAll(piles, slots, fit, ground);
  }
  let laid = tried.map((gems) => gems ?? []);

  // Then every gem grows; a pile that runs over takes width from those with room to spare. A crowd grows in fewer, larger steps.
  const step = model.files.length > 120 ? 0.1 : 0.05;
  for (let tries = 0; tries < 90 && fit.scale < most; tries++) {
    const larger = {
      scale: Math.min(most, fit.scale * (1 + step)),
      small: Math.min(1, fit.small * (1 + step)),
    };
    const wider = slotsOf(widths, ground);
    const got = layAll(piles, wider, larger, ground);
    if (whole(got)) {
      [fit, slots, laid] = [larger, wider, got];
      continue;
    }
    const over = got.map((gems) => gems === null);
    const gives = widths.map((width, i) =>
      over[i] ? 0 : Math.max(0, width - least[i]!),
    );
    const needed = sum(widths.map((width, i) => (over[i] ? width * step : 0)));
    if (sum(gives) < needed) break;
    const taken = needed / sum(gives);
    widths = widths.map((width, i) =>
      over[i] ? width * (1 + step) : width - gives[i]! * taken,
    );
  }

  const uncut = piles.map(
    ({ group }) =>
      ground.naming.uncut(names[group]!, ground.wide) + NAME_EDGES + 1,
  );
  const even = evenly(laid, least, uncut, room);
  if (even) {
    const evenSlots = slotsOf(even, ground);
    const got = layAll(piles, evenSlots, fit, ground);
    if (whole(got)) [slots, laid] = [evenSlots, got];
  }
  laid = laid.map((gems, i) => centred(gems, slots[i]!, ground));
  answering(laid.flat());
  return piles.map(({ group }, i) => {
    const slot = slots[i]!;
    return {
      ...slot,
      group,
      lines: ground.naming.write(
        names[group]!,
        slot.to - slot.from - NAME_EDGES,
        ground.wide,
      ),
      gems: laid[i]!,
    };
  });
}
