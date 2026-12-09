import { daysSince, formatIsoDate, formatUnixDate } from "../shell/dates";
import type {
  GameHome,
  Handoff,
  PendingRelease,
  RepositoryProblem,
} from "./types";

export {
  daysSince,
  formatDate,
  formatIsoDate,
  formatTime,
  formatUnixDate,
} from "../shell/dates";

export type Words = { key: string; args?: Record<string, string | number> };

/** The short "when" beside a game's name. */
export function whenWords(lastWorked: number | null, now: Date): Words {
  if (lastWorked === null) return { key: "when-never" };
  const days = daysSince(lastWorked, now);
  if (days === 0) return { key: "when-today" };
  if (days === 1) return { key: "when-yesterday" };
  return { key: "when-days", args: { count: days } };
}

/** The page's opening sentence. */
export function headlineWords(game: GameHome, now: Date): Words {
  if (game.last_worked === null) {
    return { key: "headline-never", args: { game: game.name } };
  }
  const days = daysSince(game.last_worked, now);
  if (days === 0) return { key: "headline-today", args: { game: game.name } };
  if (days === 1) {
    return { key: "headline-yesterday", args: { game: game.name } };
  }
  return { key: "headline-days", args: { game: game.name, count: days } };
}

/** What a changelog has waiting. */
export function pendingWords(pending: PendingRelease): Words {
  if (pending.draft_version === null) {
    return { key: "pending-unreleased", args: { count: pending.unreleased } };
  }
  if (pending.draft_date === null) {
    return {
      key: "pending-draft-undated",
      args: { version: pending.draft_version },
    };
  }
  return {
    key: "pending-draft",
    args: {
      version: pending.draft_version,
      date: formatIsoDate(pending.draft_date),
    },
  };
}

/** How long uncommitted work has been left (0.169.0): from when its newest file last changed. */
export function leftWords(
  lastTouched: number | null | undefined,
  now: Date,
): Words | null {
  if (lastTouched === null || lastTouched === undefined) return null;
  const days = daysSince(lastTouched, now);
  if (days === 0) return { key: "unfinished-touched-today" };
  if (days === 1) return { key: "unfinished-touched-yesterday" };
  return { key: "unfinished-touched-days", args: { count: days } };
}

/** The sessions whose claims name a repository (0.169.0): "phobos-companion 0.169.0", or a path inside it. */
export function claimedBy(
  repository: string,
  claims: readonly { what: string; by: string }[],
): string[] {
  const name = repository.toLowerCase();
  const names = claims
    .filter((claim) => {
      const what = claim.what.toLowerCase();
      return (
        what === name ||
        what.startsWith(`${name} `) ||
        what.includes(`${name}/`)
      );
    })
    .map((claim) => claim.by);
  return [...new Set(names)];
}

/** Whole days since a handoff was written: the date in its name, or else when it last changed. Null when neither is known. */
export function handoffDays(handoff: Handoff, now: Date): number | null {
  if (handoff.written) {
    const [year, month, day] = handoff.written.split("-").map(Number);
    const written = new Date(year, month - 1, day);
    if (!Number.isNaN(written.getTime()))
      return daysSince(written.getTime() / 1000, now);
  }
  return handoff.modified === null ? null : daysSince(handoff.modified, now);
}

/** "Written today", "Written 2 days ago", or nothing. */
export function handoffWords(handoff: Handoff, now: Date): Words | null {
  const days = handoffDays(handoff, now);
  if (days === null) return null;
  if (days === 0) return { key: "handoffs-written-today" };
  if (days === 1) return { key: "handoffs-written-yesterday" };
  return { key: "handoffs-written-days", args: { count: days } };
}

const PROBLEMS: Record<RepositoryProblem, string> = {
  missing: "repo-problem-missing",
  not_a_repository: "repo-problem-not-a-repository",
  git_missing: "repo-problem-git-missing",
  git_failed: "repo-problem-git-failed",
};

export function problemKey(problem: string): string {
  return PROBLEMS[problem as RepositoryProblem] ?? "repo-problem-git-failed";
}
