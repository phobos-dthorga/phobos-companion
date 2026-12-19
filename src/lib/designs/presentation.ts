import { commitRequest } from "../code/presentation";
import type { Place } from "../navigation/place";
import type { Built, DesignsList, Project, Slice, Wait } from "./types";

/** A project with the repository it is in, as the page shows it. */
export interface Placed {
  repository: string;
  project: Project;
}

/** The four steps, in order, as the page draws them (DP10). */
export const STEPS = ["designed", "answered", "built", "seenInPlay"] as const;
export type Step = (typeof STEPS)[number];

/** Every project in every repository, the most recently worked on first; one never committed goes first, being newest. */
export function projects(list: DesignsList): Placed[] {
  const all = list.repositories.flatMap((r) =>
    r.projects.map((project) => ({ repository: r.repository, project })),
  );
  const when = (p: Placed) => p.project.lastChanged ?? "9999-99-99";
  return all.sort(
    (a, b) =>
      when(b).localeCompare(when(a)) ||
      a.repository.localeCompare(b.repository) ||
      a.project.id.localeCompare(b.project.id),
  );
}

/** A project's slices in their three parts (DP10): firm ones as rows, sketches greyed, dropped and merged behind a switch. */
export function parts(project: Project): {
  firm: Slice[];
  sketches: Slice[];
  gone: Slice[];
} {
  return {
    firm: project.slices.filter((s) => s.state === "firm"),
    sketches: project.slices.filter((s) => s.state === "sketch"),
    gone: project.slices.filter(
      (s) => s.state === "dropped" || s.state === "merged",
    ),
  };
}

/** The totals line's figures: firm slices, built, seen in play, and waiting (not built). */
export function totals(project: Project): {
  slices: number;
  built: number;
  seen: number;
  waiting: number;
} {
  const firm = parts(project).firm;
  const built = firm.filter((s) => s.steps.built).length;
  return {
    slices: firm.length,
    built,
    seen: firm.filter((s) => s.steps.seenInPlay === true).length,
    waiting: firm.length - built,
  };
}

/** Whether a step is done; null when it cannot be worked out yet. */
export function stepDone(slice: Slice, step: Step): boolean | null {
  if (step === "designed") return slice.steps.designed;
  return slice.steps[step];
}

/**
 * The test rows a slice names, its own then its firm pieces', each once (kit 1.286.0), as seen in play counts them: each opens the
 * Tests page at that row.
 */
export function testRows(slice: Slice): string[] {
  const rows = [
    ...(slice.tests ?? []),
    ...slice.pieces
      .filter((p) => p.state === "firm")
      .flatMap((p) => p.tests ?? []),
  ];
  return [...new Set(rows)];
}

/** The count beside seen in play's mark, "2/3", while not every named row has passed; null once all have, or with no count. */
export function seenCount(slice: Slice): string | null {
  const seen = slice.seen;
  if (!seen || slice.steps.seenInPlay !== false) return null;
  return `${seen.passed}/${seen.named}`;
}

/** Where a test row leads: the Tests page at that row of the repository's test list. */
export function testPlace(
  row: string,
  repository: string,
  game: string | null,
): Place {
  return { page: "tests", game, focus: { repository, row }, dialog: null };
}

/** Every slice that waits on the owner, for Home's "Needs you" rows, in the page's order. */
export function needingYou(
  list: DesignsList,
): { repository: string; project: Project; slice: Slice }[] {
  return projects(list).flatMap(({ repository, project }) =>
    project.slices
      .filter((slice) => slice.needsYou)
      .map((slice) => ({ repository, project, slice })),
  );
}

/** The waits on the owner, each as words a row can say, in order. */
export function ownerWaits(slice: Slice): Wait[] {
  return slice.waitsFor.filter((w) => w.owner);
}

/**
 * Where a wait leads (DP10): a card to the Decisions page at that card, a pick to the Picks page at that pick, another slice to
 * this page at that slice; a go or a list's own words lead nowhere, being words only.
 */
export function waitPlace(
  wait: Wait,
  repository: string,
  game: string | null,
): Place | null {
  if (wait.id === null) return null;
  const key = `${repository}/${wait.id}`;
  if (wait.kind === "card")
    return { page: "decisions", game, focus: { decision: key }, dialog: null };
  if (wait.kind === "pick")
    return { page: "picks", game, focus: { pick: key }, dialog: null };
  if (wait.kind === "slice")
    return { page: "designs", game, focus: { slice: key }, dialog: null };
  return null;
}

/**
 * Where a build leads: a version to the Changes page at that mod's changelog, a commit (kit 1.292.0) to the code viewer on that
 * commit over the Changes page; each in the repository it was built in.
 */
export function builtPlace(
  built: Built,
  repository: string,
  game: string | null,
): Place {
  const where = built.repository ?? repository;
  if ("commit" in built)
    return {
      page: "changes",
      game,
      focus: { repository: where },
      dialog: {
        kind: "code",
        request: commitRequest(where, built.commit, built.commit),
      },
    };
  return {
    page: "changes",
    game,
    focus: { repository: where, product: built.mod },
    dialog: null,
  };
}

/** A build's key in a list: a commit and a version never share one. */
export function builtKey(built: Built): string {
  return "commit" in built
    ? `commit ${built.commit}`
    : `${built.mod} ${built.version}`;
}

/** A slice's key on the page and in an address. */
export function sliceKey(repository: string, slice: Slice): string {
  return `${repository}/${slice.id}`;
}
