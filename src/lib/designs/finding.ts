import { matchesFilter } from "../shell/filter";
import { wantedWords } from "../shell/workshopNumber";
import {
  builtKey,
  isFinished,
  parts,
  projects,
  testRowKey,
  testRows,
  type Placed,
} from "./presentation";
import type { DesignsList, Project, Slice } from "./types";

/**
 * Finding a slice among every design's (0.234.0; the owner, 30 Dec 2026: "neaten and tidy up the Designs page ... It definitely needs
 * a search function with filters and the like"): where each slice stands, which match what was typed and pressed, the order the
 * designs come in, and where each scale of a design's tail is drawn. No screen is needed for any of it.
 */

/** Where a slice stands, one word each: what the page counts, filters by and draws. A dropped or merged slice is "gone". */
export const STATES = [
  "needs",
  "ready",
  "waits",
  "sketch",
  "built",
  "seen",
] as const;
export type State = (typeof STATES)[number];

/**
 * Where a slice stands. "Ready" is one that could be started now: a go, and nothing it waits on still open. The kit's plan (Run
 * together) also calls ready a slice that only comes after another ready one, in a later wave; here that one still waits.
 */
export function stateOf(slice: Slice): State | "gone" {
  if (slice.state === "dropped" || slice.state === "merged") return "gone";
  if (slice.state === "sketch") return "sketch";
  if (slice.steps.seenInPlay === true) return "seen";
  if (slice.steps.built) return "built";
  if (slice.needsYou) return "needs";
  const gone = slice.go !== null && typeof slice.go === "object";
  return gone && slice.waitsFor.every((wait) => wait.done) ? "ready" : "waits";
}

/** How many slices stand at each state, dropped and merged ones left out. */
export function countStates(slices: Slice[]): Record<State, number> {
  const counts = { needs: 0, ready: 0, waits: 0, sketch: 0, built: 0, seen: 0 };
  for (const slice of slices) {
    const state = stateOf(slice);
    if (state !== "gone") counts[state] += 1;
  }
  return counts;
}

/** What the person asked to see: words typed, states pressed (none is every one) and one repository (null is every one). */
export interface Wanted {
  text: string;
  states: State[];
  repository: string | null;
}

/** A design with something to show, and which of its slices to show. */
export interface Found {
  placed: Placed;
  /** The slices that match, in the list's order; dropped and merged ones only when words were typed. */
  slices: Slice[];
}

export function isAsking(wanted: Wanted): boolean {
  return (
    wanted.text.trim() !== "" ||
    wanted.states.length > 0 ||
    wanted.repository !== null
  );
}

/** The states an address names ("needs,ready"), in the page's order; a word that is no state is left out. */
export function statesFrom(text: string | undefined): State[] {
  const named = (text ?? "").split(",");
  return STATES.filter((state) => named.includes(state));
}

function designWords({ repository, project }: Placed): string[] {
  return [repository, project.id, project.title, ...project.records];
}

/** Everything about a slice a person might look for it by, as the page words it. */
function sliceWords(slice: Slice): string[] {
  return [
    slice.id,
    slice.name,
    ...(slice.rows ?? []),
    ...slice.pieces.flatMap((piece) => [piece.id, piece.name]),
    ...slice.waitsFor.map((wait) => wait.words),
    ...slice.built.map(builtKey),
    ...testRows(slice).map(testRowKey),
    slice.why ?? "",
    slice.into ?? "",
  ];
}

/**
 * The designs with a slice that matches, each with those slices. Every word typed must be in the slice's words or its design's, so
 * "submarine galley" finds the galley's slice under The strategic submarine, and a design's own name brings all its slices.
 */
export function find(placed: Placed[], wanted: Wanted): Found[] {
  const typed = wanted.text.trim() !== "";
  return placed.flatMap((one) => {
    if (wanted.repository !== null && one.repository !== wanted.repository)
      return [];
    const design = designWords(one);
    const slices = one.project.slices.filter((slice) => {
      const state = stateOf(slice);
      if (state === "gone" && (!typed || wanted.states.length > 0))
        return false;
      if (wanted.states.length > 0 && !wanted.states.includes(state as State))
        return false;
      return matchesFilter([...design, ...sliceWords(slice)], wanted.text);
    });
    const empty =
      one.project.slices.length === 0 &&
      wanted.states.length === 0 &&
      matchesFilter(design, wanted.text);
    const all = !typed && wanted.states.length === 0;
    return slices.length > 0 || empty || all ? [{ placed: one, slices }] : [];
  });
}

/** The orders the designs can come in. */
export const ORDERS = ["needs", "newest", "nearest", "most", "name"] as const;
export type Order = (typeof ORDERS)[number];

export function orderFrom(text: string | undefined): Order {
  return ORDERS.find((order) => order === text) ?? "needs";
}

/** The share of a design's firm slices that are built; -1 with none, so a design of sketches never reads as nearly finished. */
function builtShare(project: Project): number {
  const { firm } = parts(project);
  if (firm.length === 0) return -1;
  return firm.filter((slice) => slice.steps.built).length / firm.length;
}

/** What is still to build in a design, its sketches too. */
function leftToBuild(project: Project): number {
  const counts = countStates(project.slices);
  return counts.needs + counts.ready + counts.waits + counts.sketch;
}

/** The designs found in the order asked for, each order falling back to the newest first, which is how they are given. */
export function inOrder(found: Found[], order: Order): Found[] {
  const by = (figures: (project: Project) => number[]) =>
    found
      .map((one) => ({ one, figures: figures(one.placed.project) }))
      .sort((a, b) => {
        const at = a.figures.findIndex((figure, n) => figure !== b.figures[n]);
        return at < 0 ? 0 : b.figures[at]! - a.figures[at]!;
      })
      .map(({ one }) => one);
  switch (order) {
    case "needs":
      return by((project) => {
        const counts = countStates(project.slices);
        return [counts.needs, counts.ready];
      });
    case "nearest":
      return by((project) => [isFinished(project) ? -2 : builtShare(project)]);
    case "most":
      return by((project) => [leftToBuild(project)]);
    case "name":
      return [...found].sort((a, b) =>
        a.placed.project.title.localeCompare(b.placed.project.title),
      );
    default:
      return found;
  }
}

/** The repositories that have designs, by name. */
export function repositoriesOf(list: DesignsList): string[] {
  return [...new Set(projects(list).map((one) => one.repository))].sort();
}

/** One scale of a tail: the state it is drawn as, how far along the tail it is (0 to 1, for its colour) and whether it matches. */
export interface Scale {
  key: string;
  state: State;
  along: number;
  lit: boolean;
}

/** A design's slices as scales, in the list's order; `lit` holds the slices that match, or null when nothing was asked for. */
export function scalesOf(
  slices: Slice[],
  lit: ReadonlySet<Slice> | null,
): Scale[] {
  const live = slices.filter((slice) => stateOf(slice) !== "gone");
  return live.map((slice, n) => ({
    key: slice.id,
    state: stateOf(slice) as State,
    along: live.length > 1 ? n / (live.length - 1) : 0,
    lit: lit === null || lit.has(slice),
  }));
}

/** The order the whole hide is laid in, from the head of the tail: what is done first, sketches last. */
const HIDE: State[] = ["seen", "built", "ready", "needs", "waits", "sketch"];

/** Every design's slices as one hide, what is done first, so it fills with colour from the start as slices are built. */
export function hideOf(
  placed: Placed[],
  lit: ReadonlySet<Slice> | null,
): Scale[] {
  const all = placed.flatMap(({ repository, project }) =>
    project.slices
      .filter((slice) => stateOf(slice) !== "gone")
      .map((slice) => ({ key: `${repository}/${slice.id}`, slice })),
  );
  const sorted = HIDE.flatMap((state) =>
    all.filter(({ slice }) => stateOf(slice) === state),
  );
  return sorted.map(({ key, slice }, n) => ({
    key,
    state: stateOf(slice) as State,
    along: sorted.length > 1 ? n / (sorted.length - 1) : 0,
    lit: lit === null || lit.has(slice),
  }));
}

/** A scale's size and how far apart they lie, in the picture's own units: each row hangs over the one below, half a scale along. */
export const SCALE = { width: 16, height: 19, across: 17, down: 15 };

/** Where each scale lies, `columns` to a row, and the picture's size. */
export function layScales(
  count: number,
  columns: number,
): { places: { x: number; y: number }[]; width: number; height: number } {
  const rows = Math.max(1, Math.ceil(count / columns));
  const widest = Math.min(count, columns);
  return {
    places: Array.from({ length: count }, (_, n) => {
      const row = Math.floor(n / columns);
      return {
        x: (n % columns) * SCALE.across + (row % 2 ? SCALE.across / 2 : 0),
        y: row * SCALE.down,
      };
    }),
    width:
      Math.max(1, widest) * SCALE.across + (rows > 1 ? SCALE.across / 2 : 0),
    height: (rows - 1) * SCALE.down + SCALE.height,
  };
}

/** A text cut where the words typed are found, so the page can mark them; one plain piece when none is. */
export function markWords(
  text: string,
  typed: string,
): { text: string; marked: boolean }[] {
  const words = wantedWords(typed);
  const small = text.toLowerCase();
  // A letter whose small form is longer would shift every place after it: such a text is shown unmarked.
  if (words.length === 0 || small.length !== text.length)
    return [{ text, marked: false }];
  const hit = new Array<boolean>(text.length).fill(false);
  for (const word of words)
    for (
      let at = small.indexOf(word);
      at >= 0;
      at = small.indexOf(word, at + word.length)
    )
      hit.fill(true, at, at + word.length);
  const out: { text: string; marked: boolean }[] = [];
  for (let n = 0; n < text.length; n += 1) {
    const last = out[out.length - 1];
    if (last && last.marked === hit[n]) last.text += text[n];
    else out.push({ text: text[n]!, marked: hit[n]! });
  }
  return out.length > 0 ? out : [{ text, marked: false }];
}
