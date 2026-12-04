import type { Failure } from "../shell/types";

/** An answer to one of the three questions; "" is not answered. */
export type Said = "yes" | "no" | "unsure";
export type Question = "true" | "worth" | "plain";
export type Answers = Record<Question, Said | "">;

/** How a text stands (kit 1.178.0 `words`). */
export type State =
  "doubted" | "wrong" | "changed" | "new" | "read" | "settled";

/** The code or data that shows whether a text is true: lines of a file, from `line` on. */
export type Proof = { file: string; line: number; lines: string[] };

/** What one person or session said of a text; `text` is the hash of the words they read. */
export type Kept = Partial<Record<Question, Said>> & {
  by: string;
  note?: string;
  against?: string;
  text: string;
  proof: string;
  time: string;
};

export type Text = {
  id: string;
  group: string;
  text: string;
  file: string;
  line: number;
  state: State;
  why: string;
  asks: number;
  fromPieces: boolean;
  hash: string;
  findings: { kind: string; words: string }[];
  proof: Proof[];
  answers: Record<string, Kept>;
};

/** The texts asked for, with how all of the folder chosen stand, and every folder there is to choose (kit 1.179.0). */
export type TextsData = {
  total: number;
  all: number;
  states: Record<State, number>;
  findings: Record<string, number>;
  folders: Record<string, number>;
  unread: [string, string][];
  texts: Text[];
};

/** The reading as the host sends it: `refusal` says why the kit cannot read this repository's texts. */
export type TextsReading =
  { refusal: null; data: TextsData } | { refusal: string; data: null };

/** Which texts the page asks for. */
export type Wanted = {
  states: State[];
  finding: string;
  folder: string;
  find: string;
  top: number;
};

export type JudgeResult = { ok: boolean; refusal: string | null };

export type Reading =
  | { state: "reading" }
  | { state: "ready"; reading: TextsReading }
  | { state: "failed"; failure: Failure };
