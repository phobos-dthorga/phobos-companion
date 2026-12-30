import {
  at,
  clamp,
  mix,
  n1,
  pathOf,
  smooth,
  TAU,
  type Point,
} from "../../shell/drawing";
import type { ChangeModel } from "../change";
import { linesOf } from "./rosePanes";
import type { Rose } from "./rosePetals";
import { oneTurn, round } from "./roseShapes";

/**
 * The dragon lying round the rose (0.239.0), its tail coming back to its own head: a ring of hide with a plate on its back for each
 * file, taller the more lines the file changed.
 */
export type Dragon = {
  /** The hide in short pieces, each with the colour of its place from the neck (0) to the tail's tip (1). */
  hide: { d: string; along: number }[];
  scales: string;
  /** The light along its back, and the shade under it. */
  shine: string;
  shade: string;
  plates: { path: string; group: number; angle: number; d: string }[];
  fin: [string, string, string];
  finRays: string;
  head: string;
};

const TOP = -Math.PI / 2;
/** The neck starts just left of the top, and the tail ends short of the snout. */
const NECK = TOP - 0.1;
const SWEEP = TAU - 0.68;
const HIDE_PIECES = 48;

/** What the head and the fin cover at each side of the top, and how far from it the plates make room for them. */
const COVERED = { after: 0.74, before: 0.5 };
const MAKING_ROOM = { after: 1.4, before: 1.1 };

/** An angle from the top, moved out from under the head where it is near it. */
function besideHead(angle: number): number {
  const { after, before } = COVERED;
  const back = TAU - angle;
  if (angle < MAKING_ROOM.after)
    return mix(after, MAKING_ROOM.after, angle / MAKING_ROOM.after);
  if (back < MAKING_ROOM.before)
    return TAU - mix(before, MAKING_ROOM.before, back / MAKING_ROOM.before);
  return angle;
}

export function layDragon(rose: Rose, model: ChangeModel): Dragon {
  const { radius } = rose;
  const place = round(rose.centre);
  const ring = radius * 1.083;
  const thick = radius * 0.052;
  /** Half its thickness: slim at the neck, then even, then drawn out to the tail. */
  const half = (along: number) =>
    along < 0.5
      ? thick * (0.86 + 0.14 * smooth(0, 0.06, along))
      : thick * Math.max(0.1, 1 - ((along - 0.5) / 0.5) ** 1.5 * 0.7);
  const on = (along: number, off: number) =>
    place(NECK - SWEEP * along, ring + off);
  const line = (off: number) =>
    pathOf(
      Array.from({ length: 97 }, (_, i) => on(i / 96, half(i / 96) * off)),
      false,
    );

  const hide = Array.from({ length: HIDE_PIECES }, (_, i) => {
    const from = i / HIDE_PIECES;
    // Each runs a little under the next, so no seam shows between them.
    const to = Math.min(1, (i + 1.12) / HIDE_PIECES);
    const steps = [0, 1, 2, 3].map((step) => from + ((to - from) * step) / 3);
    const outer = steps.map((along) => on(along, half(along)));
    const inner = steps.map((along) => on(along, -half(along)));
    return {
      d: pathOf([...outer, ...inner.reverse()]),
      along: (i + 0.5) / HIDE_PIECES,
    };
  });

  let scales = "";
  const count = Math.round((SWEEP * ring) / (radius * 0.05));
  for (let i = 1; i < count - 1; i++)
    for (const row of [-0.5, 0.5]) {
      const along = (i + (row > 0 ? 0.5 : 0)) / count;
      const wide = half(along);
      if (wide < thick * 0.3) continue;
      const step = 0.62 / count;
      scales +=
        `M${at(on(along - step, (row + 0.5) * wide))}` +
        `Q${at(on(along + step * 1.3, row * wide))} ${at(on(along - step, (row - 0.5) * wide))}`;
    }

  /* Each plate stands beside its own pane; only those near the top are squeezed aside, so that none is under the head. */
  const plates = rose.petals.flatMap((petal) =>
    petal.panes.map((pane, i) => {
      const share = petal.angle / petal.panes.length;
      const own = petal.middle - petal.angle / 2 + share * (i + 0.5);
      const angle = TOP + besideHead(oneTurn(own - TOP));
      const along = clamp((NECK + TAU - angle) / SWEEP, 0, 1);
      const base = ring + half(along) * 0.7;
      const lines = linesOf(model.files[pane.index]!) / model.most;
      const tall =
        radius *
        (0.03 + 0.085 * lines ** 0.25) *
        (along > 0.8 ? 1 - (along - 0.8) * 2 : 1);
      const wide =
        Math.min(radius * 0.036, Math.max(2.4, (share * radius) / 2.4)) / base;
      const to = (side: number, up: number) =>
        at(place(angle + wide * side, base + tall * up));
      const d = `M${to(-1, 0)}Q${to(-0.1, 0.5)} ${to(1.1, 1)}Q${to(0.9, 0.4)} ${to(1, 0)}Z`;
      return { path: pane.path, group: petal.group, angle, d };
    }),
  );

  /* The tail's fin: three blades, the middle one the longest. */
  const tip = (on: number, off: number) =>
    at(place(NECK - SWEEP - on, ring + off * radius));
  const head: Point = place(NECK + 0.03, ring);
  return {
    hide,
    scales,
    shine: line(0.12),
    shade: line(0.8),
    plates,
    fin: [
      `M${tip(-0.05, 0.012)}Q${tip(0.03, 0.085)} ${tip(0.17, 0.115)}Q${tip(0.09, 0.05)} ${tip(0.1, 0.012)}Z`,
      `M${tip(-0.05, -0.012)}Q${tip(0.03, -0.055)} ${tip(0.15, -0.045)}Q${tip(0.09, -0.02)} ${tip(0.1, 0)}Z`,
      `M${tip(-0.06, 0.018)}Q${tip(0.06, 0.05)} ${tip(0.235, 0.03)}Q${tip(0.08, -0.03)} ${tip(-0.06, -0.018)}Z`,
    ],
    finRays: `M${tip(0.02, 0.022)}L${tip(0.13, 0.082)}M${tip(0.02, 0.01)}L${tip(0.19, 0.027)}M${tip(0.02, -0.012)}L${tip(0.115, -0.036)}`,
    head: `translate(${at(head)}) rotate(-1) scale(${(radius * 0.0037).toFixed(3)})`,
  };
}

/** Where the dragon's head stands in the strip, drawn at a scale of its own. */
export const headAt = (x: number, y: number, scale: number): string =>
  `translate(${n1(x)} ${n1(y)}) scale(${scale})`;
