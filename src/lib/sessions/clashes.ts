import type { Clash, ClashSide, RepositoryClashes } from "./types";
import type { Words } from "./presentation";

/** Each kind of clash, as message keys (written out, so the catalogue check finds each). */
export const KIND_WORDS: Record<Clash["kind"], string> = {
  clash: "clashes-kind-clash",
  main: "clashes-kind-main",
  shared: "clashes-kind-shared",
};

/** A file one session only claims is no file two of them changed. */
export const kindWords = (clash: Clash): string =>
  clash.kind === "shared" &&
  clash.sides.some((side) => side.who.some((one) => one.claim))
    ? "clashes-kind-claimed"
    : KIND_WORDS[clash.kind];

/** The first sentence: how many places, with main and in one file told apart; or that every piece joins. */
export function clashAnswer(found: readonly RepositoryClashes[]): Words[] {
  const all = found.flatMap((one) => one.clashes);
  const of = (words: string) =>
    all.filter((clash) => kindWords(clash) === words).length;
  // One piece of work has a row for each session's own files that main went past, and is still one piece.
  const behind = new Set(
    all
      .filter((clash) => clash.kind === "main")
      .map(
        ({ sides: [side] }) => `${side?.where} ${side?.folder} ${side?.name}`,
      ),
  ).size;
  const pieces = found.reduce((sum, one) => sum + one.pieces, 0);
  if (all.length === 0)
    return [
      pieces === 0
        ? {
            key: found.some((one) => one.refusal || one.old > 0)
              ? "clashes-nothing-tried"
              : "clashes-nothing-unfinished",
          }
        : { key: "clashes-none", args: { count: pieces } },
    ];
  return [
    { key: "clashes-between", args: { count: of("clashes-kind-clash") } },
    { key: "clashes-with-main", args: { count: behind } },
    { key: "clashes-shared", args: { count: of("clashes-kind-shared") } },
    { key: "clashes-claimed", args: { count: of("clashes-kind-claimed") } },
  ].filter((words) => words.args.count > 0);
}

/** The kit's reason for a repository with nowhere to send work, whatever it adds. */
const NO_REMOTE = "it has no main branch on a remote";

/** What was not tried: each reason once, with the repositories it holds for, and the work nobody touched lately. */
export function leftOutWords(found: readonly RepositoryClashes[]): Words[] {
  const reasons = new Map<string, string[]>();
  for (const { refusal, repository } of found)
    if (refusal)
      reasons.set(refusal, [...(reasons.get(refusal) ?? []), repository]);
  const old = found.reduce((sum, one) => sum + one.old, 0);
  return [
    ...[...reasons].map(([why, repositories]): Words =>
      why.startsWith(NO_REMOTE)
        ? {
            key: "clashes-not-shared",
            args: {
              repositories: repositories.join(", "),
              count: repositories.length,
            },
          }
        : {
            key: "clashes-not-looked",
            args: { repositories: repositories.join(", "), why },
          },
    ),
    ...(old > 0 ? [{ key: "clashes-old", args: { count: old } }] : []),
  ];
}

/** What is said beside a session that may not hear of it by itself. */
const STATE_WORDS: Record<string, string> = {
  notRunning: "clashes-not-running",
  unknown: "clashes-cannot-tell",
};

/** One side: who, each with whether it runs, and where their work lies when it is not the checkout sessions share. */
export function sideWords(side: ClashSide): {
  who: string | null;
  people: { name: string; state: string | null }[];
  at: Words | null;
} {
  const who = side.who.map((one) => one.name).join(", ");
  return {
    who: who || null,
    people: side.who.map(({ name, state }) => ({
      name,
      state: STATE_WORDS[state] ?? null,
    })),
    at:
      side.where === "worktree"
        ? { key: "clashes-in-worktree", args: { name: side.name } }
        : side.where === "landing"
          ? { key: "clashes-in-landing" }
          : null,
  };
}

const REASONS: Record<string, string> = {
  "its landing began later": "clashes-why-later",
  "the other's landing has its files already": "clashes-why-landing",
  "the other's session is not running": "clashes-why-off",
  "it changed the file last": "clashes-why-last",
  "it holds a claim on the file, and nobody knows who changed it last":
    "clashes-why-claim",
};

/** What the person does where none of the sessions it is for is running: a closed one hears nothing until it is opened. */
function untold(sides: readonly ClashSide[]): Words[] {
  const states = sides.flatMap((side) => side.who.map((one) => one.state));
  if (states.some((state) => state === "running")) return [];
  return [
    {
      key: states.every((state) => state === "notRunning")
        ? sides.length > 1 || states.length > 1
          ? "clashes-next-open-one"
          : "clashes-next-open"
        : "clashes-next-ask",
    },
  ];
}

/** Whether the one known session hears of it, where the other side is nobody's. */
function told(sides: readonly ClashSide[], who: string): Words[] {
  const asked = untold(sides.filter((side) => side.who.length > 0));
  return asked.length > 0
    ? asked
    : [{ key: "clashes-next-told", args: { who } }];
}

/**
 * What is to be done, and who changes theirs, in a sentence or two. A session hears of its own; where nobody is known, or the one it is
 * for does not run, the person is asked to act.
 */
export function nextWords(clash: Clash): Words[] {
  const known = clash.sides.map((side) => sideWords(side).who);
  const named = known.find((who) => who !== null);
  if (!named) return [{ key: "clashes-next-nobody" }];
  if (clash.kind === "main")
    return [
      { key: "clashes-next-main", args: { who: named } },
      ...untold(clash.sides),
    ];
  if (clash.kind === "shared")
    return [{ key: "clashes-next-shared" }, ...untold(clash.sides)];
  const side = clash.changes === null ? undefined : clash.sides[clash.changes];
  if (!side)
    return known.includes(null)
      ? [{ key: "clashes-next-alone" }, ...told(clash.sides, named)]
      : [{ key: "clashes-next-agree" }, ...untold(clash.sides)];
  const who = sideWords(side).who;
  return who
    ? [
        { key: REASONS[clash.why] ?? "clashes-next-one", args: { who } },
        ...untold([side]),
      ]
    : [{ key: "clashes-next-unknown" }, ...told(clash.sides, named)];
}

/** The places of one repository with something to say. */
export function withClashes(
  found: readonly RepositoryClashes[],
): RepositoryClashes[] {
  return found.filter((one) => one.clashes.length > 0);
}
