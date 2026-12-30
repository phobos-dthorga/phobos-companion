import type { Clash, ClashSide, RepositoryClashes } from "./types";
import type { Words } from "./presentation";

/** Each kind of clash, as message keys (written out, so the catalogue check finds each). */
export const KIND_WORDS: Record<Clash["kind"], string> = {
  clash: "clashes-kind-clash",
  main: "clashes-kind-main",
  shared: "clashes-kind-shared",
};

/** What the place is, never saying that a session changed a file it only claims, or that two did where one is not known. */
export function kindWords(clash: Clash): string {
  const wrote = clash.sides.map(
    (side) => side.who.filter((one) => !one.claim && !one.stands).length,
  );
  if (clash.kind === "shared" && wrote[0]! < 2)
    return wrote[0] === 1 ? "clashes-kind-claimed" : "clashes-kind-claims";
  if (clash.kind === "clash" && wrote.includes(0)) return "clashes-kind-pieces";
  return KIND_WORDS[clash.kind];
}

/** The first sentence: how many places, with main and in one file told apart; or that every piece joins. */
export function clashAnswer(found: readonly RepositoryClashes[]): Words[] {
  const all = found.flatMap((one) => one.clashes);
  const between = all.filter((clash) => clash.kind === "clash").length;
  const files = all.filter((clash) => clash.kind === "shared");
  const shared = files.filter(
    (clash) => kindWords(clash) === KIND_WORDS.shared,
  ).length;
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
    { key: "clashes-between", args: { count: between } },
    { key: "clashes-with-main", args: { count: behind } },
    { key: "clashes-shared", args: { count: shared } },
    { key: "clashes-claimed", args: { count: files.length - shared } },
  ].filter((words) => words.args.count > 0);
}

/** The kit's reason for a repository with no main branch to be on the way to, whatever it adds. */
const NO_MAIN = "it has no main branch";

/** What was not tried: each reason once, with the repositories it holds for, and the work nobody touched lately. */
export function leftOutWords(found: readonly RepositoryClashes[]): Words[] {
  const reasons = new Map<string, string[]>();
  for (const { refusal, repository } of found)
    if (refusal)
      reasons.set(refusal, [...(reasons.get(refusal) ?? []), repository]);
  const old = found.reduce((sum, one) => sum + one.old, 0);
  return [
    ...[...reasons].map(([why, repositories]): Words =>
      why.startsWith(NO_MAIN)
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

/** One side: who, each with whether it only claims the file and whether it runs, and where their work lies when it is not the checkout sessions share. */
export function sideWords(side: ClashSide): {
  who: string | null;
  people: { name: string; notes: string[] }[];
  at: Words | null;
} {
  const who = side.who.map((one) => one.name).join(", ");
  return {
    who: who || null,
    people: side.who.map(({ name, state, claim, stands }) => ({
      name,
      notes: [
        ...(stands ? ["clashes-stands"] : []),
        ...(claim ? ["clashes-claims-it"] : []),
        ...(STATE_WORDS[state] ? [STATE_WORDS[state]] : []),
      ],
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

/** Who hears of it, where the other side is nobody's: by name, as the sentence before speaks of the side nobody knows. */
function told(sides: readonly ClashSide[]): Words[] {
  const people = sides.flatMap((side) => side.who);
  const named = (state: string) =>
    people
      .filter((one) => one.state === state)
      .map((one) => one.name)
      .join(", ");
  if (named("running"))
    return [{ key: "clashes-next-told", args: { who: named("running") } }];
  return people.every((one) => one.state === "notRunning")
    ? [{ key: "clashes-next-open-named", args: { who: named("notRunning") } }]
    : [{ key: "clashes-next-ask" }];
}

/**
 * What is to be done, and who changes theirs, in a sentence or two. A session hears of its own; where nobody is known, or the one it is
 * for does not run, the person is asked to act.
 */
export function nextWords(clash: Clash): Words[] {
  // One that only stands in the folder is no answer to whose the file is, and hears nothing: the person asks it (0.240.0).
  const standing = clash.sides.flatMap((side) =>
    side.who.filter((one) => one.stands).map((one) => one.name),
  );
  if (standing.length === 0) return wordsFor(clash);
  const noted = clash.sides.map((side) => ({
    ...side,
    who: side.who.filter((one) => !one.stands),
  }));
  return [
    ...(noted.some((side) => side.who.length > 0)
      ? wordsFor({ ...clash, sides: noted })
      : [{ key: "clashes-next-unnoted" }]),
    {
      key: "clashes-next-stands",
      args: {
        who: [...new Set(standing)].join(", "),
        count: new Set(standing).size,
      },
    },
  ];
}

function wordsFor(clash: Clash): Words[] {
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
      ? [{ key: "clashes-next-alone" }, ...told(clash.sides)]
      : [{ key: "clashes-next-agree" }, ...untold(clash.sides)];
  const who = sideWords(side).who;
  return who
    ? [
        { key: REASONS[clash.why] ?? "clashes-next-one", args: { who } },
        ...untold([side]),
      ]
    : [{ key: "clashes-next-unknown" }, ...told(clash.sides)];
}

/** The places of one repository with something to say. */
export function withClashes(
  found: readonly RepositoryClashes[],
): RepositoryClashes[] {
  return found.filter((one) => one.clashes.length > 0);
}
