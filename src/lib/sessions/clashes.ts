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
  const of = (kind: Clash["kind"]) =>
    all.filter((clash) => clash.kind === kind).length;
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
    { key: "clashes-between", args: { count: of("clash") } },
    { key: "clashes-with-main", args: { count: of("main") } },
    { key: "clashes-shared", args: { count: of("shared") } },
  ].filter((words) => words.args.count > 0);
}

/** What was not tried: each reason once, with the repositories it holds for, and the work nobody touched lately. */
export function leftOutWords(found: readonly RepositoryClashes[]): Words[] {
  const reasons = new Map<string, string[]>();
  for (const { refusal, repository } of found)
    if (refusal)
      reasons.set(refusal, [...(reasons.get(refusal) ?? []), repository]);
  const old = found.reduce((sum, one) => sum + one.old, 0);
  return [
    ...[...reasons].map(([why, repositories]) => ({
      key: "clashes-not-looked",
      args: { repositories: repositories.join(", "), why },
    })),
    ...(old > 0 ? [{ key: "clashes-old", args: { count: old } }] : []),
  ];
}

/** One side: who, and where their work lies when it is not the checkout sessions share. */
export function sideWords(side: ClashSide): {
  who: string | null;
  at: Words | null;
} {
  const who = side.who.map((one) => one.name).join(", ");
  return {
    who: who || null,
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
};

/** What is to be done, and who changes theirs. Where nobody is known, no session hears of it, so the person is asked to act. */
export function nextWords(clash: Clash): Words {
  const known = clash.sides.map((side) => sideWords(side).who);
  if (known.every((who) => who === null)) return { key: "clashes-next-nobody" };
  if (clash.kind === "main")
    return { key: "clashes-next-main", args: { who: known[0]! } };
  if (clash.kind === "shared") return { key: "clashes-next-shared" };
  if (clash.changes === null || !clash.sides[clash.changes])
    return { key: "clashes-next-agree" };
  const who = known[clash.changes];
  if (!who)
    return {
      key: "clashes-next-unknown",
      args: { who: known.find((one) => one !== null)! },
    };
  return { key: REASONS[clash.why] ?? "clashes-next-one", args: { who } };
}

/** The places of one repository with something to say. */
export function withClashes(
  found: readonly RepositoryClashes[],
): RepositoryClashes[] {
  return found.filter((one) => one.clashes.length > 0);
}
