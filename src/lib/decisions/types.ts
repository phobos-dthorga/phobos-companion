/** One question waiting for the owner (the kit's `decisions list`). */
export interface Decision {
  id: string;
  question: string;
  context: string;
  options: { id: string; label: string; detail: string }[];
  lean: string | null;
  why: string;
  from: string;
  asked: string;
  answer: { option: string; words: string; time: string } | null;
  /** Raised by the owner in the Companion and not yet written into the repository (kit 1.199.0; absent from older kits). */
  raised?: boolean;
}

export interface DecisionsList {
  waiting: number;
  repositories: {
    repository: string;
    root: string;
    decisions: Decision[];
    /** Why the kit could not read this repository's decisions file; it then has no decisions (kit 1.281.0; absent when read). */
    refusal?: string;
  }[];
}

export interface AnswerResult {
  ok: boolean;
  refusal: string | null;
}

/** The option kept for "something else", with words. */
export const OTHER = "other";
