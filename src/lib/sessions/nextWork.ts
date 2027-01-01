import type { Session } from "./types";

/** Where a handoff that waits in the queue came from. */
export interface Queued {
  id: string;
  by: string;
  at: string;
  opened: string | null;
  /** The page put it there by itself, at the level that prepares (0.252.0). */
  prepared: boolean;
  /** Every slice it is for. */
  slices: string[];
}

/**
 * What next, as the kit's `next-work show` gives it (0.250.0; kit 1.391.0; `docs/what-next.md`), and what the page makes of it. Nothing
 * here draws or asks, and nothing here sorts: the order, the groups and the turns are the kit's.
 */
export interface Offer {
  repository: string;
  id: string;
  name: string;
  /** Its project, in words. */
  projectTitle: string;
  /** The person's go for it, where the list keeps its words. */
  go: { date: string; words: string } | null;
  /** Parts of it that still wait, so nobody starts one of them. */
  waitingPieces: { id: string; waitsOn: string[] }[];
  /** The files it changes, as its list or the person names them. */
  files: string[];
  /** Some of those are the person's own word. */
  filesYours: boolean;
  /** The person put it first. */
  first: boolean;
  /** The person keeps it by itself (0.252.0). */
  apart: boolean;
  /** Its handoff, while it waits in the queue. */
  queued: Queued | null;
  /** The session that took its handoff and does not run now, or nobody can tell. */
  taken: { by: string; at: string; state: string } | null;
}

/** What a group comes after: a session at work, or another group. */
export interface Before {
  kind: "session" | "group";
  name: string;
  file: string;
}

export interface Group {
  id: string;
  repository: string;
  project: string;
  projectTitle: string;
  /** 1 can start now; the others come one after another. */
  wave: number;
  first: boolean;
  slices: Offer[];
  /** The files that hold it together; empty for one slice. */
  joinedBy: string[];
  /** An AI said these belong together, and the person uses its sorting (0.252.0). */
  suggested: { name: string; why: string; by: string; at: string } | null;
  comesAfter: Before[];
  /** Held on the claims board by a session that does not run, or that nobody can tell of. It moves nothing. */
  alsoHeld: { name: string; file: string }[];
}

export interface Held {
  repository: string;
  id: string;
  name: string;
  projectTitle: string;
  kind: "waits" | "after" | "yours" | "taken";
  why: string;
  at?: string;
}

export type Need =
  | { kind: "session"; since: string | null; session: Session }
  | {
      kind: "landing";
      since: string | null;
      what: string;
      why: string;
      by: string;
      repository: string;
    }
  | {
      kind: "cards";
      since: string | null;
      repository: string;
      cards: number;
      question: string;
      id: string;
    };

export interface NextWork {
  at: string;
  /** When the design lists were last read; null when they never were. */
  planAt: string | null;
  /** A list, a card, a pick or an answer was written since. */
  changed: boolean;
  /** How many repositories keep design lists. */
  lists: number;
  /** How many slices one session takes. */
  maxTogether: number;
  /** The AI's sorting in use; null for the plain one. */
  sorting: { by: string; at: string } | null;
  /** Why nothing was prepared by itself, where that failed. */
  notPrepared: string | null;
  refused: { repository: string; refusal: string }[];
  waitingForGo: number;
  needs: { items: Need[]; count: number; unread: number };
  groups: Group[];
  own: { id: string; name: string; repository: string; at: string }[];
  heldBack: Held[];
  unknown: Offer[];
}

/** The person's own words about a slice, as the kit keeps them. */
export type MarkKind =
  | "not-ready"
  | "ready"
  | "first"
  | "in-order"
  | "files"
  | "no-files"
  | "apart"
  | "together";

/** An AI's sorting held to the lists: every fault in a line, and what it would join. */
export interface SortCheck {
  ok: boolean;
  problems: string[];
  groups: {
    name: string;
    why: string;
    slices: { repository: string; id: string; name: string }[];
  }[];
}

/** Work that no design list holds: a session left it as it ended, or an AI was asked for one. */
export interface Idea {
  id: string;
  idea: string;
  why: string;
  by: string;
  how: "left" | "asked";
  repository: string;
  at: string;
  kept: boolean;
}

/** Puts one handoff in the queue for these slices, with the person's words from the box that `draft` names. */
export type Prepare = (
  slices: Offer[],
  words: string,
  draft: string,
  name?: string,
) => Promise<void>;

export interface Words {
  key: string;
  args?: Record<string, string | number>;
}

/** The first groups shown; the rest are one press away (CC104). The same for what needs the person. */
export const SHOWN = 4;
/** A reading of the lists older than this is read again behind the page, though no list changed. */
export const OLD_MS = 30 * 60_000;

/** What can start now, and what comes one after another. */
export function sides(groups: readonly Group[]): {
  now: Group[];
  later: Group[];
} {
  return {
    now: groups.filter((group) => group.wave === 1),
    later: groups.filter((group) => group.wave > 1),
  };
}

const slicesOf = (groups: readonly Group[]) =>
  groups.flatMap((group) => group.slices);

/** The page's answer, in a sentence or three. */
export function leadWords(answer: NextWork, questions = 0): Words[] {
  const { now, later } = sides(answer.groups);
  const queued = slicesOf(now).filter((slice) => slice.queued).length;
  const said: Words[] = [];
  if (answer.needs.count > 0)
    said.push({ key: "next-lead-needs", args: { count: answer.needs.count } });
  // Counted apart: that one still waits is a guess, so it is no thing that needs you for certain.
  if (questions > 0)
    said.push({ key: "next-lead-asked", args: { count: questions } });
  if (said.length === 0) said.push({ key: "next-lead-needs-none" });
  if (answer.planAt === null && answer.lists > 0) return said;
  if (now.length > 0) {
    said.push({ key: "next-lead-now", args: { count: now.length } });
    if (queued > 0)
      said.push({ key: "next-lead-queued", args: { count: queued } });
  } else if (later.length > 0) said.push({ key: "next-lead-later" });
  else
    said.push({
      key: answer.lists > 0 ? "next-lead-nothing" : "next-lead-no-lists",
    });
  return said;
}

/** Whether the lists should be read again behind what is shown. */
export const readAgain = (answer: NextWork, now: Date): boolean =>
  answer.lists > 0 &&
  (answer.planAt === null ||
    answer.changed ||
    now.getTime() - Date.parse(answer.planAt) >= OLD_MS);

/** What a group comes after, each once with every file they share, the sessions at work first. */
export function afterEach(
  group: Pick<Group, "comesAfter">,
): { session: boolean; name: string; files: string[] }[] {
  const found = new Map<
    string,
    { session: boolean; name: string; files: string[] }
  >();
  for (const { kind, name, file } of group.comesAfter) {
    const key = `${kind} ${name}`;
    const one = found.get(key) ?? {
      session: kind === "session",
      name,
      files: [],
    };
    if (!one.files.includes(file)) one.files.push(file);
    found.set(key, one);
  }
  return [...found.values()].sort(
    (a, b) => Number(b.session) - Number(a.session),
  );
}

/** What stands for one slice: its box's words, its place on Designs. */
export const keyOf = (slice: { repository: string; id: string }): string =>
  `${slice.repository}/${slice.id}`;

/** The words for a whole group have a box of their own, found again while its first slice stays. */
export const groupKey = (group: Pick<Group, "slices">): string =>
  `${keyOf(group.slices[0]!)}+`;

/** Prepared by itself, and nobody opened it: the person's own press takes its place. */
export const replaceable = (queued: Queued | null): boolean =>
  queued !== null && queued.prepared && queued.opened === null;

/** What one press makes one handoff of: what nobody has in hand yet, and no more than one session takes. */
export const asOne = (group: Pick<Group, "slices">, most: number): Offer[] =>
  group.slices
    .filter((slice) => slice.queued === null || replaceable(slice.queued))
    .slice(0, most);

/** The one handoff a whole group waits in, or null. */
export function waitsTogether(group: Pick<Group, "slices">): Queued | null {
  const queued = group.slices[0]!.queued;
  return queued && group.slices.every((one) => one.queued?.id === queued.id)
    ? queued
    : null;
}
