import type { Line } from "../known/types";
import type { Failure, Waiting } from "../shell/types";

/** What the game has seen working, from its seen-in-play notes (phobos-modkit test-pass). */
export type Sighting = {
  key: string;
  first: string;
  last: string;
  count: number;
  mod: string;
  version: string;
  detail: string;
};

/** One seen-in-play note as the kit gives it back (kit 1.19.0). */
export type SeenNote = {
  key: string;
  time: string;
  mod: string;
  version: string;
  detail: string;
  on: string;
  kind: string;
  variant: string;
  values: Record<string, number>;
};

/**
 * What the notes say of one part of a row (kit 1.19.0): none; seen; expected (seen, with the figures the row expects); off (seen,
 * never with them); stale (seen only on a version older than the row); fault (a note of it says something went wrong; kit 1.315.0).
 */
export type PartState =
  "none" | "seen" | "expected" | "off" | "stale" | "fault";

export type PartCheck = {
  name: string;
  state: PartState;
  seen: number;
  expected: string[];
  off: SeenNote[];
  stale: number;
  stale_version: string;
};

/**
 * How steadily a row was seen working (kit 1.293.0): its counting notes, the days and saves they came on, the things they were
 * seen on, whether that reaches the bar for seen often, and in words what it falls short in. A step before a verdict, never one.
 */
export type Steady = {
  notes: number;
  days: number;
  saves: number;
  things: number;
  often: boolean;
  short: string[];
};

/** A note that came without the one that should come before it on the same thing. */
export type OrderProblem = {
  rule: string;
  row: string;
  on: string;
  kind: string;
  time: string;
  detail: string;
};

/** What only the owner can settle about a row (kit 1.315.0). */
export type OwnerWord = "look" | "sound" | "words" | "feel";

/** Something that stands against a row in its own evidence, or a "no" in the spot check on a row accepted on the same note. */
export type Fault = {
  kind: "figure" | "failed" | "order" | "error" | "check" | "spot";
  mod: string;
  version: string;
  time: string;
  text: string;
};

/**
 * How a row with no verdict stands (kit 1.315.0): accepted by proof or as seen often, which is never passed, or taken back by a
 * fault or by the owner. `owner` names every claim only the owner can settle (kit 1.334.0; absent from an older kit), `but_for` those
 * left on an accepted row (on one seen often, only ever its wording; kit 1.338.0), and `short` what each way still lacks.
 */
export type Standing = {
  way: "proof" | "often" | null;
  text: string | null;
  but_for: Record<string, OwnerWord>;
  owner?: Record<string, OwnerWord>;
  claims: number;
  claims_state: "none" | "changed" | "unchecked" | "checked";
  short: Record<string, string[]>;
  taken_back: boolean;
  by_owner: boolean;
  mod: string;
  version: string;
  last: string;
  faults: Fault[];
};

/** This week's few accepted rows to look at (kit 1.334.0), and whether the weaker way has stopped. */
export type SpotCheck = {
  week: string;
  a_week: number;
  /** The rows still to look at this week, by number. */
  rows: string[];
  answered: number;
  recent: { asked: number; no: number; of: number; stop: number };
  stopped: boolean;
};

/** An error of a mod's own that fits no row (kit 1.315.0). */
export type OwnError = {
  mod: string;
  version: string;
  method: string;
  count: number;
  last: string;
  text: string;
};

export type VerdictWord = "passed" | "failed" | "taken-back" | "cleared";

export type Verdict = { verdict: VerdictWord; time: string; note: string };

/** One row of a test list, as phobos-modkit's test-pass report gives it. */
export type TestRow = {
  id: string;
  /** What matters most about it, joined from two records (phobos-modkit 1.394.0, `docs/joined-statements.md`); null with nothing to say. */
  line?: Line | null;
  section: string;
  title: string;
  status: "open" | "partial" | "passed" | "failed" | "seen" | "closed";
  cells: Record<string, string>;
  seen: Sighting[];
  evidence_keys: string[];
  parts?: PartCheck[];
  kinds?: string[];
  steady?: Steady | null;
  standing?: Standing | null;
  versions?: Record<string, string>;
  order_problems?: OrderProblem[];
  verdict: Verdict | null;
  pending: string | null;
};

export type DecisionWord = "make-row" | "no-row" | "cleared";

/** A note no row names, with the owner's decision on it. */
export type Unrowed = {
  key: string;
  count: number;
  last: string;
  detail: string;
  decision: "make-row" | "no-row" | null;
  note: string;
};

export type TestList = {
  repository: string;
  title: string;
  rows: TestRow[];
  /** The rows still waiting for a word, by product and version (phobos-modkit 1.394.0), which the kit alone works out. */
  waiting?: Record<string, Record<string, string[]>> | null;
  unrowed: Unrowed[];
  order_problems: OrderProblem[];
  spot_check?: SpotCheck | null;
  own_errors?: OwnError[];
  command_line: string;
};

export type Recorded = { row: string; verdict: VerdictWord; time: string };

export type RecordedDecision = {
  key: string;
  decision: DecisionWord;
  time: string;
};

export type TestsReading = Waiting | { state: "ready"; lists: TestList[] };

export type RecordReading =
  | { state: "ready"; recorded: Recorded }
  | { state: "failed"; failure: Failure };

export type DecisionReading =
  | { state: "ready"; recorded: RecordedDecision }
  | { state: "failed"; failure: Failure };
