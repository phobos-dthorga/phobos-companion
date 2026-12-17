/**
 * Installing only what is committed, on GitHub and safe (0.195.0; the owner, 17 Dec 2026: a button that "will only install/compile
 * new updates ... that are both safe and are fully committed", for when agent sessions are still at work). phobos-modkit 1.278.0's
 * `installs committed` gives each repository's plan; this module only words it. The owner's choices by card the same day: a clean
 * copy of the last pushed commit; a mod waits for a session's claim on its next version, for commits not on GitHub yet, or for a
 * save warning; and one yes first.
 */

/** Why a mod waits, as the kit names it. */
export type CommittedWhy = "claimed" | "saves" | "goes-back" | "unknown";

export type CommittedReason = {
  kind: CommittedWhy;
  /** The kit's own words for it, naming the claim, the session or the entries. */
  words: string;
  claim?: string;
  by?: string;
};

/** One installed mod's part in a plan. */
export type CommittedMod = {
  mod: string;
  name: string;
  installed: string;
  /** Its version at the chosen commit, by its changelog's newest numbered heading. */
  version: string;
  state: "goes" | "waits" | "same";
  reasons: CommittedReason[];
  /** The openings of the entries it would gain. */
  gain: string[];
  /** Files with changes not committed that touch it, which the clean copy leaves out. */
  leftOut: number;
  /** Whether commits not on GitHub yet touch it: they wait. */
  notPushed: boolean;
};

/** One repository's plan, as `installs committed` gives it. */
export type CommittedPlan = {
  repository: string;
  commit: string;
  upstream: string;
  /** Commits on the branch not on GitHub yet. */
  notPushed: number;
  /** Whether the repository's commit guard is on, so each commit passed its checks. */
  guarded: boolean;
  claimsRead: boolean;
  fingerprint: string;
  mods: CommittedMod[];
  goes: string[];
  gameRunning: string[];
};

/** A repository's plan, or why it could not be read, in words. */
export type CommittedReading =
  | { repository: string; state: "ready"; plan: CommittedPlan }
  | { repository: string; state: "refused"; reason: string };

/** Each reason's words on the page, as a message key. */
export const WHY_WORDS: Record<CommittedWhy, string> = {
  claimed: "mods-committed-why-claimed",
  saves: "mods-committed-why-saves",
  "goes-back": "mods-committed-why-goes-back",
  unknown: "mods-committed-why-unknown",
};

export type CommittedLine = {
  repository: string;
  mod: CommittedMod;
};

/** What every repository's plan comes to, for the one question: what goes, what waits, and what to know first. */
export type CommittedSummary = {
  goes: CommittedLine[];
  waits: CommittedLine[];
  /** Repositories whose plan could not be read, with the kit's words. */
  refused: { repository: string; reason: string }[];
  /** How many files with changes not committed the clean copies leave out, across the mods that go. */
  leftOut: number;
  /** Commits not on GitHub yet, across the repositories. */
  notPushed: number;
  /** Repositories whose commit guard is off. */
  unguarded: string[];
  claimsUnread: boolean;
  /** The plans that put something in: the yes runs these, each with its fingerprint. */
  toRun: { repository: string; fingerprint: string; count: number }[];
};

export function summarise(readings: CommittedReading[]): CommittedSummary {
  const summary: CommittedSummary = {
    goes: [],
    waits: [],
    refused: [],
    leftOut: 0,
    notPushed: 0,
    unguarded: [],
    claimsUnread: false,
    toRun: [],
  };
  for (const reading of readings) {
    if (reading.state === "refused") {
      summary.refused.push({
        repository: reading.repository,
        reason: reading.reason,
      });
      continue;
    }
    const plan = reading.plan;
    const goes = plan.mods.filter((m) => m.state === "goes");
    summary.goes.push(
      ...goes.map((mod) => ({ repository: reading.repository, mod })),
    );
    summary.waits.push(
      ...plan.mods
        .filter((m) => m.state === "waits")
        .map((mod) => ({ repository: reading.repository, mod })),
    );
    summary.leftOut += goes.reduce((sum, m) => sum + m.leftOut, 0);
    summary.notPushed += plan.notPushed;
    if (!plan.guarded) summary.unguarded.push(reading.repository);
    if (!plan.claimsRead) summary.claimsUnread = true;
    if (goes.length > 0)
      summary.toRun.push({
        repository: reading.repository,
        fingerprint: plan.fingerprint,
        count: goes.length,
      });
  }
  return summary;
}
