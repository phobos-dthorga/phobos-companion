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
  /**
   * An answer given to an earlier card under the same id, and why it is not this card's; the card is then open (kit 1.348.0; absent
   * from older kits).
   */
  setAside?: {
    option: string;
    words: string;
    time: string;
    why: string;
  } | null;
  /** Raised by the owner in the Companion and not yet written into the repository (kit 1.199.0; absent from older kits). */
  raised?: boolean;
}

export interface DecisionsList {
  waiting: number;
  repositories: {
    repository: string;
    root: string;
    /** A session's own worktree of it, by its folder's name: the questions that began there (kit 1.376.0). */
    worktree?: string;
    /** Whether sessions there are told of the answers as they start; null when nobody can say (kit 1.376.0; absent from older kits). */
    told?: boolean | null;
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
