/**
 * How far What next goes (0.250.0; `docs/what-next.md`): three levels, with danger drawn as the dragon's fire and uncertainty as fog. The
 * same word is always the same step, so two levels that say "small" are drawn alike, and so are the plain bars of a stark theme.
 */
export type Pose = "asleep" | "oneEye" | "sitting";
/** none, small, middling, great, extreme: the scale every level is measured on. */
export type Step = 0 | 1 | 2 | 3 | 4;

export interface Level {
  level: number;
  name: string;
  /** What it does, as a message key; and the worst that can happen. */
  does: string;
  worst: string;
  /** Who starts a session, whether it uses the person's plan, and whether it changes a file. */
  facts: readonly string[];
  danger: Step;
  fog: Step;
  pose: Pose;
  /** Why it cannot be chosen, as a message key; null where it can. */
  notYet: string | null;
}

export const SHOWS = 0;
export const SUGGESTS = 1;

export const LEVELS: readonly Level[] = [
  {
    level: SHOWS,
    name: "next-level-shows",
    does: "next-level-shows-does",
    worst: "next-level-shows-worst",
    facts: ["next-fact-you-start", "next-fact-no-plan", "next-fact-no-files"],
    danger: 0,
    fog: 0,
    pose: "asleep",
    notYet: null,
  },
  {
    level: SUGGESTS,
    name: "next-level-suggests",
    does: "next-level-suggests-does",
    worst: "next-level-suggests-worst",
    facts: ["next-fact-you-start", "next-fact-no-plan", "next-fact-no-files"],
    danger: 0,
    fog: 0,
    pose: "oneEye",
    notYet: null,
  },
  {
    level: 2,
    name: "next-level-prepares",
    does: "next-level-prepares-does",
    worst: "next-level-prepares-worst",
    facts: [
      "next-fact-enter-starts",
      "next-fact-enter-plan",
      "next-fact-enter-files",
    ],
    danger: 1,
    fog: 1,
    pose: "sitting",
    notYet: "next-level-prepares-not-yet",
  },
];

export const STEP_WORDS: Record<Step, string> = {
  0: "next-step-none",
  1: "next-step-small",
  2: "next-step-middling",
  3: "next-step-great",
  4: "next-step-extreme",
};
/** How long a stark theme's bar is, in hundredths. */
export const barShare = (step: Step): number => step * 25;

export const levelOf = (level: number): Level =>
  LEVELS.find((one) => one.level === level) ?? LEVELS[SUGGESTS]!;
