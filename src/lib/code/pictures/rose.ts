import { at, clamp, n1, scattered, TAU, type Point } from "../../shell/drawing";
import type { ChangeModel } from "../change";
import { layDragon, type Dragon } from "./roseDragon";
import { layHall, layMotes, layRays, type Hall } from "./roseHall";
import {
  nameKey,
  namePad,
  nameSides,
  type Name,
  type NameRoom,
  type Words,
} from "./roseNames";
import {
  layRose,
  placeRuns,
  sunOf,
  type Petal,
  type Rose,
  type Run,
} from "./rosePetals";
import { arc, ringPart, round } from "./roseShapes";

/**
 * A change as a rose window (0.239.0; from the owner's mock-up of 30 Dec 2026): each file a pane of glass as large as its lines are
 * many, each folder a run of petals of its own glass, and a dragon round them all. Worked out here from the change and the room, so it
 * is tested without a screen, and drawn by `Rose.svelte`. Its panes are in `rosePanes.ts`, its petals in `rosePetals.ts`, the dragon
 * in `roseDragon.ts`, the names in `roseNames.ts`, the hall in `roseHall.ts` and the folded strip in `roseFrieze.ts`.
 */
export type RoseWindow = {
  width: number;
  height: number;
  rose: Rose;
  sun: Point;
  /** Every petal's outline together: the stone between them. */
  tracery: string;
  stems: string;
  /** The stone spokes between the folders. */
  spokes: string;
  /** Behind each folder's petals its own field of unlit glass, with its leads and a line of light at its rim. */
  fields: { group: number; d: string; leads: string; rim: string }[];
  /** The light each petal throws on the dragon's side. */
  glows: string[];
  eye: Eye;
  dragon: Dragon;
  names: Name[];
  hall: Hall;
  rays: { petal: number; strength: string; d: string }[];
  motes: { x: number; y: number; r: number; faint: string }[];
};

/** The dragon's eye at the heart of the rose. */
export type Eye = {
  iris: { d: string; light: string; turn: number }[];
  slit: string;
  glint: string;
};

/** What the picture is given to stand in. */
export type Stage = {
  width: number;
  height: number;
  /** The page's own totals are one line along the top, as in a narrow window, and not a block at the top left. */
  totalsInLine: boolean;
  /** How large the person has words drawn, 1 as the program comes: the totals grow with it, and so do the names. */
  letters: number;
};

/** What the page's totals leave free: everything under `top`, and right of or below the block of them. */
export type Free = { top: number; right: number; bottom: number };

function freeOf({ width, totalsInLine, letters }: Stage): Free {
  if (!totalsInLine)
    return { top: 0, right: 22 + 160 * letters, bottom: 16 + 224 * letters };
  // Larger words take a second line.
  const lines = width < 390 * letters ? 2 : 1;
  return { top: letters * (18 + 22 * lines), right: 0, bottom: 0 };
}

/** Names at both sides need this much room beside the rose, by the size of their letters; with less, all stand in one column. */
const LEAST_ROOM = { left: 110, right: 150 };
/** How far the dragon's plates reach, by the rose's radius. */
const REACH = 1.2;
const PLATES = 1.25;

type Layout = {
  centre: Point;
  radius: number;
  /** Where the one column of names begins and how wide it is; null where they stand at both sides. */
  column: { x: number; width: number; top: number; bottom: number } | null;
};

/** Where the rose stands: in the middle with names at both sides, or beside one column of names where that is too tight. */
function layout({ width, height }: Stage, free: Free, letters: number): Layout {
  const { top } = free;
  const tall = height - top;
  const down = (radius: number) =>
    top + Math.min(radius * 1.33 + 5, tall * 0.52 + radius * 0.1);

  const radius = Math.max(10, Math.min((tall - 30) / 2.53, width * 0.225));
  const middle = width / 2 + clamp((1300 - width) * 0.09, 0, 36);
  const out = radius * REACH + namePad(width);
  if (
    middle - out - free.right >= LEAST_ROOM.left * letters &&
    width - middle - out - 18 >= LEAST_ROOM.right * letters
  )
    return { centre: [middle, down(radius)], radius, column: null };

  const left = Math.max(6, free.right - 4);
  const gap = clamp(width * 0.05, 24, 40);
  const small = Math.max(
    10,
    Math.min(
      (tall - 30) / 2.53,
      (width - left - gap - 128 * letters) / (2 * PLATES),
    ),
  );
  const x = left + small * PLATES * 2 + gap;
  // What is over goes to both sides of the rose and its names, so they stand together.
  const spare = Math.max(0, width - x - 230) * 0.35;
  return {
    centre: [left + spare + small * PLATES, down(small)],
    radius: small,
    column: {
      x: x + spare,
      width: Math.max(40, width - x - spare - 10),
      top: top + 6,
      bottom: height - 10,
    },
  };
}

/** How far the rose is turned so that its folders' names lie best: near their petals, whole, and clear of the totals. */
function bestTurn(model: ChangeModel, words: Words, room: NameRoom): number {
  const runs = placeRuns(model, 0);
  const straight = -Math.PI / 2;
  let best = { turn: straight, cost: Infinity };
  for (let i = 0; i < 24; i++) {
    const turn = straight + (i / 24) * TAU;
    const turned = runs.map((run) => ({ ...run, middle: run.middle + turn }));
    const cost =
      turned.length === 1
        ? 1 - Math.sin(turned[0]!.middle) // A lone folder hangs at the foot.
        : nameSides(turned, words, room).cost;
    if (cost < best.cost - 0.01) best = { turn, cost };
  }
  return best.turn;
}

function fieldOf(rose: Rose, run: Run): RoseWindow["fields"][number] {
  const { radius, hub } = rose;
  const place = round(rose.centre);
  const from = run.from - run.spare;
  const to = Math.min(run.to + run.spare, from + TAU - 0.002);
  const random = scattered(`the field of folder ${run.group}`);
  let leads = "";
  for (let out = 0.42; out < 1; out += 0.19)
    leads += arc(place, from, to, radius * (out + random() * 0.03));
  for (const petal of rose.petals.filter((one) => one.group === run.group))
    for (const side of [-0.5, 0.5]) {
      const angle = petal.middle + side * petal.angle;
      leads += `M${at(place(angle, hub))}L${at(place(angle, radius * 1.005))}`;
    }
  return {
    group: run.group,
    d: ringPart(place, from, to, hub, radius * 1.005),
    leads,
    rim: arc(place, run.from + 0.02, run.to - 0.02, radius * 1.022),
  };
}

/** The stone between one folder and the next; none where there is only one. */
function spokesOf(rose: Rose): string {
  const { runs, hub, radius } = rose;
  if (runs.length < 2) return "";
  const place = round(rose.centre);
  return runs
    .map((run) => {
      const angle = run.to + run.spare + 0.025;
      return `M${at(place(angle, hub * 1.1))}L${at(place(angle, radius))}`;
    })
    .join("");
}

function eyeOf([x, y]: Point, hub: number): Eye {
  const place = round([x, y]);
  const random = scattered("the eye");
  const ring = (count: number, inner: number, outer: number, light: number) =>
    Array.from({ length: count }, (_, i) => ({
      d: ringPart(
        place,
        (i / count) * TAU,
        ((i + 1) / count) * TAU,
        hub * inner,
        hub * outer,
      ),
      light: (light + random() * 0.13).toFixed(2),
      turn: Math.round(random() * 15) - (outer > 0.6 ? 26 : 0),
    }));
  const half = hub * 0.8;
  const wide = hub * 0.4;
  return {
    iris: [...ring(20, 0.58, 0.86, 0.5), ...ring(14, 0.12, 0.58, 0.76)],
    slit: `M${at([x, y - half])}Q${at([x + wide, y])} ${at([x, y + half])}Q${at([x - wide, y])} ${at([x, y - half])}Z`,
    glint:
      `M${at([x - hub * 0.3, y - hub * 0.46])}q${at([hub * 0.16, -hub * 0.16])} ${at([hub * 0.3, -hub * 0.14])}` +
      `q${at([-hub * 0.06, hub * 0.18])} ${at([-hub * 0.3, hub * 0.14])}Z`,
  };
}

const glowOf = (rose: Rose, petal: Petal): string =>
  arc(
    round(rose.centre),
    petal.middle - petal.angle / 2,
    petal.middle + petal.angle / 2,
    rose.radius * 1.047,
  );

export function drawRose(
  model: ChangeModel,
  words: Words,
  stage: Stage,
  /** How large the names' letters are: as asked for, or smaller where that leaves no room for them all. */
  letters = stage.letters,
): RoseWindow {
  const { width, height } = stage;
  const free = freeOf(stage);
  const { centre, radius, column } = layout(stage, free, letters);
  const reach = radius * REACH;
  const room: NameRoom = { width, height, centre, reach, free, letters };
  const turn = column ? -Math.PI / 2 : bestTurn(model, words, room);
  const rose = layRose(model, centre, radius, turn);
  const names = column
    ? nameKey(rose.runs, words, column, height, letters)
    : nameSides(rose.runs, words, room).names;
  const crowded = names.some(
    ({ box }) => box.top < free.top || box.bottom > height,
  );
  if (letters > 1 && crowded)
    return drawRose(model, words, stage, Math.max(1, letters - 0.25));
  return {
    width,
    height,
    rose,
    sun: sunOf(centre, radius),
    tracery: rose.petals.map((petal) => petal.d).join(""),
    stems: rose.petals.map((petal) => petal.stem).join(""),
    spokes: spokesOf(rose),
    fields: rose.runs.map((run) => fieldOf(rose, run)),
    glows: rose.petals.map((petal) => glowOf(rose, petal)),
    eye: eyeOf(centre, rose.hub),
    dragon: layDragon(rose, model),
    names,
    hall: layHall(rose, names, model, stage, free, column !== null),
    rays: layRays(rose, width, height),
    motes: layMotes(centre, reach, stage, free),
  };
}

/** The reflection of the glass on the floor: turned over, spread wide and pressed flat. */
export function floorCopy({ rose, hall, height }: RoseWindow): string {
  const [x, y] = rose.centre;
  const deep = height - hall.ground;
  const flat = ((-deep / rose.radius) * 0.62).toFixed(3);
  return `translate(${at([x, hall.ground + deep / 2])}) scale(2.7 ${flat}) translate(${n1(-x)} ${n1(-y)})`;
}
