import type { Failure, Waiting } from "../shell/types";
import type { GameKind } from "./kinds";

export type WorkItem = {
  repository: string;
  /** The commit's short hash (0.19.0), to open its code. */
  hash?: string;
  unix: number;
  subject: string;
};

export type Unfinished = {
  repository: string;
  files: number;
  /** When the newest uncommitted file last changed, in Unix seconds (0.169.0); absent from an older host. */
  last_touched?: number | null;
};

/** A handoff waiting in a repository's docs/ for a later session (0.169.0). */
export type Handoff = {
  repository: string;
  file: string;
  title: string;
  /** The date in its name, YYYY-MM-DD, or null. */
  written: string | null;
  /** When it last changed on disk, in Unix seconds, for a name with no date. */
  modified: number | null;
  /** Its own "Where it stands" paragraph, plain and shortened, or null. */
  stands: string | null;
};

export type RepositoryProblem =
  "missing" | "not_a_repository" | "git_missing" | "git_failed";

export type Problem = {
  repository: string;
  problem: RepositoryProblem;
  detail: string;
};

export type PendingRelease = {
  product: string;
  repository: string;
  unreleased: number;
  draft_version: string | null;
  draft_date: string | null;
  earlier_drafts: number;
};

export type GameHome = {
  id: string;
  name: string;
  /** The repositories on the owner's list for this game, by name. */
  repositories: string[];
  /** A game or a set of tools (0.24.0); absent from an older host, meaning a game. */
  kind?: GameKind;
  last_worked: number | null;
  latest: WorkItem[];
  unfinished: Unfinished[];
  pending: PendingRelease[];
  open_work: string[];
  /** Handoffs not yet moved to docs/history (0.169.0); absent from an older host. */
  handoffs?: Handoff[];
  problems: Problem[];
};

export type Home = {
  list_found: boolean;
  games: GameHome[];
  /** Whether git is on this PC (0.36.0); history is read with it. */
  git_found?: boolean;
  /** Where the games list is, or would be started (0.36.0). */
  list_file?: string;
};

export type HomeReading = Waiting | { state: "ready"; home: Home };

/** One repository's pin of the tool kit (kit 1.38.0 `pins`): its version, how far behind, and what a move would bring. */
export type KitPin = {
  repository: string;
  path: string;
  commit: string;
  version: string;
  kit: string;
  behind: number;
  ahead: boolean;
  versions: { version: string; heading: string; entries: string[] }[];
};

export type KitPins = { kit: string | null; pins: KitPin[] };
