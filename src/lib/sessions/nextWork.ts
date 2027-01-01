import type { Session } from "./types";

/**
 * What next, as the kit's `next-work show` gives it (0.250.0; kit 1.391.0; `docs/what-next.md`), and what the page makes of it. Nothing
 * here draws or asks, and nothing here sorts: the order, the groups and the turns are the kit's.
 */
export interface Offer {
  repository: string;
  id: string;
  name: string;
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
  /** Its handoff, while it waits in the queue. */
  queued: {
    id: string;
    by: string;
    at: string;
    opened: string | null;
  } | null;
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
  "not-ready" | "ready" | "first" | "in-order" | "files" | "no-files";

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
