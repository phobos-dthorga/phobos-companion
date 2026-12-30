import { at, clamp, pathOf, TAU, type Point } from "../../shell/drawing";
import type { ChangeModel } from "../change";
import { leadPane, linesOf, weightOf, type Pane, type Sun } from "./rosePanes";
import {
  centred,
  round,
  scale,
  sumOf,
  thinned,
  tipOf,
  type Round,
} from "./roseShapes";

/**
 * The petals of the rose (0.239.0): each folder a run of them, as wide as its files are heavy, and each petal its files in rows from
 * the rim in, every row's tips hanging over the next as a dragon's scales do. Every pane has the same glass for the same weight.
 */

export type Petal = {
  group: number;
  middle: number;
  angle: number;
  d: string;
  panes: Pane[];
  /** How far along its folder's run it stands, 0 to 1: the largest folder's glass runs from green to blue. */
  along: number;
  /** The line from the heart to the petal, where it does not reach so far. */
  stem: string;
  /** The share of its lines that were gained: how much light it lets through. */
  gained: number;
};

/** One folder's petals, from one angle to another, and the room on each side that is still its own. */
export type Run = {
  group: number;
  from: number;
  to: number;
  middle: number;
  spare: number;
};

export type Rose = {
  centre: Point;
  radius: number;
  hub: number;
  petals: Petal[];
  runs: Run[];
};

type Share = { files: number[]; weight: number };

/** A folder's files shared among its petals so that each weighs about the same, the heaviest petal in the middle. */
function sharesOf(
  model: ChangeModel,
  files: readonly number[],
  count: number,
): Share[] {
  const weight = (index: number) => weightOf(model.files[index]!);
  const shares: Share[] = Array.from({ length: count }, () => ({
    files: [],
    weight: 0,
  }));
  for (const index of [...files].sort(
    (a, b) => weight(b) - weight(a) || a - b,
  )) {
    const lightest = shares.reduce((a, b) =>
      b.weight < a.weight - 1e-9 ? b : a,
    );
    lightest.files.push(index);
    lightest.weight += weight(index);
  }
  return centred(
    shares.filter((share) => share.files.length > 0),
    (share) => share.weight,
  );
}

type PetalPlace = { share: Share; angle: number; middle: number };
type RunPlace = Run & { petals: PetalPlace[] };

/** The most petals there is room for round the rose. */
const PETALS_AT_MOST = 17;
/** The widest a petal may be and still be one: a lone one may spread further. */
const WIDEST = 1.75;
const WIDEST_ALONE = 2.6;

/**
 * Where each folder's petals stand round the rose. A petal is as wide as its weight; where few files leave no need of the whole round,
 * the room left over lies evenly between the folders.
 */
export function placeRuns(model: ChangeModel, turn: number): RunPlace[] {
  const { files, groups } = model;
  const weights = groups.map((group) =>
    sumOf(group.files, (index) => weightOf(files[index]!)),
  );
  const all = sumOf(weights, (weight) => weight);
  const wanted = clamp(
    Math.round(files.length / 2.6),
    groups.length,
    PETALS_AT_MOST,
  );
  const shares = groups.map((group, i) =>
    sharesOf(
      model,
      group.files,
      clamp(Math.round((wanted * weights[i]!) / all), 1, group.files.length),
    ),
  );
  const count = sumOf(shares, (one) => one.length);
  const between = groups.length > 1 ? 0.05 : 0;
  const free = TAU - between * groups.length;
  const least = (0.34 * free) / count;
  const wanting = (share: Share) =>
    least + ((free - least * count) * share.weight) / all;
  // Drawn in together, so that the lighter of two files is still the narrower.
  const drawnIn = Math.min(
    1,
    (count === 1 ? WIDEST_ALONE : WIDEST) /
      Math.max(...shares.flat().map(wanting)),
  );
  const angleOf = (share: Share) => wanting(share) * drawnIn;
  const loose = (free - sumOf(shares.flat(), angleOf)) / groups.length;

  let next = turn + (between + loose) / 2;
  return shares.map((own, group) => {
    const from = next;
    const petals = own.map((share) => {
      const angle = angleOf(share);
      const middle = next + angle / 2;
      next += angle;
      return { share, angle, middle };
    });
    const to = next;
    next += between + loose;
    return {
      group,
      from,
      to,
      middle: (from + to) / 2,
      spare: loose / 2,
      petals,
    };
  });
}

type Row = { from: number; to: number; outer: number; inner: number };

/**
 * A petal's files in rows from its tip to its root. Each row is as deep as its files need for their weight, and the rows are chosen,
 * of all there could be, so that the panes come nearest to square: none is a sliver.
 */
function rowsOf(
  weights: readonly number[],
  angle: number,
  radius: number,
  areaAWeight: number,
): Row[] {
  const before = [0];
  weights.forEach((weight, i) => before.push(before[i]! + weight));
  const distances = before.map((weight) =>
    Math.sqrt(Math.max(1, radius ** 2 - (2 * areaAWeight * weight) / angle)),
  );
  const cost = [0];
  const began = [0];
  for (let to = 1; to <= weights.length; to++) {
    cost[to] = Infinity;
    for (let from = 0; from < to; from++) {
      const [outer, inner] = [distances[from]!, distances[to]!];
      const wide = (angle * (outer + inner)) / 2;
      const row = before[to]! - before[from]!;
      let sum = cost[from]!;
      for (let i = from; i < to; i++) {
        const paneWide = (wide * weights[i]!) / row;
        const off = Math.log(paneWide / Math.max(0.01, outer - inner) / 1.12);
        sum += Math.abs(off) ** 1.6;
      }
      if (sum < cost[to]!) [cost[to], began[to]] = [sum, from];
    }
  }
  const rows: Row[] = [];
  for (let to = weights.length; to > 0; to = began[to]!) {
    const from = began[to]!;
    rows.unshift({
      from,
      to,
      outer: distances[from]!,
      inner: distances[to]!,
    });
  }
  return rows;
}

/** How far out something reaches at each share of a petal's width. */
type Edge = (across: number) => number;

/** One petal: its rows laid from the root out, each on the tips of the one before it. */
function layPetal(
  model: ChangeModel,
  { share, angle, middle }: PetalPlace,
  group: number,
  along: number,
  rose: { place: Round; radius: number; hub: number; areaAWeight: number },
  sun: Sun,
): Petal {
  const { place, radius, hub, areaAWeight } = rose;
  const weight = (index: number) => weightOf(model.files[index]!);
  const rows = rowsOf(share.files.map(weight), angle, radius, areaAWeight);
  const root = rows.at(-1)!.inner;
  // The stone between two petals is as wide at the heart as at the rim.
  const gap = Math.max(3.2, radius * 0.019);
  const seen = (across: number, distance: number) =>
    place(
      middle +
        (across - 0.5) *
          Math.max(angle * 0.3, angle - gap / Math.max(1, distance)),
      distance,
    );
  const foot: Edge = (across) =>
    root +
    (Math.abs(across - 0.5) * 2) ** 2.4 *
      Math.min((radius - root) * 0.16, angle * root * 0.34);

  let under = foot;
  const panes: Pane[] = [];
  for (const row of [...rows].reverse()) {
    const rim = row === rows[0];
    const deep = row.outer - row.inner;
    const files = centred(share.files.slice(row.from, row.to), weight);
    const all = sumOf(files, weight);
    let next = 0;
    const cells = files.map((index) => {
      const from = next;
      next += weight(index) / all;
      const to = next;
      const half = ((to - from) * angle * row.outer) / 2;
      const broad = clamp((half * 2) / deep - 0.7, 0, 1);
      const rise = rim
        ? Math.min(half * (0.74 - broad * 0.3), deep * (0.52 - broad * 0.16))
        : Math.min(half * 0.62, deep * 0.46);
      const tip = rim ? tipOf((half * 2) / deep) : scale;
      const over: Edge = (across) =>
        row.outer +
        rise * tip(clamp(((across - from) / (to - from)) * 2 - 1, -1, 1));
      return { index, from, to, over };
    });
    const below = under;
    for (const { index, from, to, over } of cells)
      panes.push(
        leadPane(
          model.files[index]!,
          group,
          (across, up) => {
            const s = from + (to - from) * across;
            const [low, high] = [below(s), over(s)];
            // By area, so half way up is half of the glass.
            return seen(
              s,
              Math.sqrt(Math.max(0, low ** 2 + (high ** 2 - low ** 2) * up)),
            );
          },
          sun,
        ),
      );
    under = (across) =>
      (cells.find((cell) => across <= cell.to + 1e-9) ?? cells.at(-1)!).over(
        across,
      );
  }

  /* The petal's own outline: over every point from one side to the other, and back along its foot. */
  const tips = Array.from({ length: 61 }, (_, i) =>
    seen(i / 60, under(i / 60)),
  );
  const back = Array.from({ length: 15 }, (_, i) =>
    seen(1 - i / 14, foot(1 - i / 14)),
  );
  const own = share.files.map((index) => model.files[index]!);
  return {
    group,
    middle,
    angle,
    d: pathOf(thinned([...tips, ...back])),
    panes: panes.reverse(),
    along,
    stem:
      root > hub * 1.3
        ? `M${at(place(middle, hub))}L${at(place(middle, root))}`
        : "",
    gained:
      sumOf(own, (file) => file.additions) / Math.max(1, sumOf(own, linesOf)),
  };
}

/** The whole rose round a centre, its first folder starting at the angle `turn`. */
export function layRose(
  model: ChangeModel,
  centre: Point,
  radius: number,
  turn: number,
): Rose {
  const hub = radius * 0.235;
  const runs = placeRuns(model, turn);
  const ring = (radius ** 2 - hub ** 2) / 2;
  // The glass a weight gets is what the petal with least room to spare can give, so the same weight is the same everywhere.
  const areaAWeight = Math.min(
    ...runs.flatMap((run) =>
      run.petals.map((petal) => (petal.angle * ring) / petal.share.weight),
    ),
  );
  const rose = { place: round(centre), radius, hub, areaAWeight };
  const sun: Sun = { at: sunOf(centre, radius), far: radius * 1.35 };
  return {
    centre,
    radius,
    hub,
    runs: runs.map(({ group, from, to, middle, spare }) => ({
      group,
      from,
      to,
      middle,
      spare,
    })),
    petals: runs.flatMap((run) =>
      run.petals.map((petal, i) => {
        const last = run.petals.length - 1;
        const along = last > 0 ? i / last : 0.5;
        return layPetal(model, petal, run.group, along, rose, sun);
      }),
    ),
  };
}

/** The sun behind the window stands a little up and to the left of its heart. */
export const sunOf = ([x, y]: Point, radius: number): Point => [
  x - radius * 0.2,
  y - radius * 0.3,
];
