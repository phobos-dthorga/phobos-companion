import type {
  Answers,
  Kept,
  Question,
  State,
  Text,
  TextsData,
  Wanted,
} from "./types";

/** How many texts the list opens with, and how many more a press brings. */
export const PAGE = 50;
/** The most one reading brings (the host's `MOST`). */
export const MOST = 500;
/** How long the page waits after the last letter typed before it reads again, in milliseconds. */
export const TYPING_MS = 450;
/** The longest a text is shown in the list, in characters; the whole of it shows beside the list. */
const LIST_WORDS = 110;
/** Whose answer a press on this page is. */
export const OWNER = "owner";

export const QUESTIONS: { id: Question; words: string; how: string }[] = [
  { id: "true", words: "texts-true", how: "texts-true-how" },
  { id: "worth", words: "texts-worth", how: "texts-worth-how" },
  { id: "plain", words: "texts-plain", how: "texts-plain-how" },
];

export const SAID_WORDS = {
  yes: "texts-yes",
  no: "texts-no",
  unsure: "texts-unsure",
} as const;

export const STATE_WORDS: Record<State, string> = {
  doubted: "texts-state-doubted",
  wrong: "texts-state-wrong",
  changed: "texts-state-changed",
  new: "texts-state-new",
  read: "texts-state-read",
  settled: "texts-state-settled",
};

/** What was seen in a text, by the kit's name for it. One the page does not know shows under the kit's own name. */
const FINDING_WORDS: Record<string, string> = {
  "nobody-asks": "texts-finding-nobody-asks",
  "names-nothing": "texts-finding-names-nothing",
  avoided: "texts-finding-avoided",
  figure: "texts-finding-figure",
  promise: "texts-finding-promise",
  long: "texts-finding-long",
  twice: "texts-finding-twice",
};

export function findingWords(kind: string): string | null {
  return FINDING_WORDS[kind] ?? null;
}

/** The parts of the list to choose between: what to look at, of it what was answered once and wants another look (0.253.0), what waits to
 * be put right, what was read, and every text. */
export type Part = "look" | "again" | "wrong" | "done" | "all";
export const PARTS: { id: Part; words: string; states: State[] }[] = [
  {
    id: "look",
    words: "texts-part-look",
    states: ["doubted", "changed", "new"],
  },
  { id: "again", words: "texts-part-again", states: ["doubted", "changed"] },
  { id: "wrong", words: "texts-part-wrong", states: ["wrong"] },
  { id: "done", words: "texts-part-done", states: ["read", "settled"] },
  { id: "all", words: "texts-part-all", states: [] },
];

export function statesOf(part: Part): State[] {
  return PARTS.find((one) => one.id === part)?.states ?? [];
}

/** The part an address names (`show`), or what to look at. */
export function partFrom(name: string | undefined): Part {
  return PARTS.find((one) => one.id === name)?.id ?? "look";
}

/** What the page opens with. Asked ahead in just these words, its answer is the one the page shows next time (0.253.0). */
export function opening(): Wanted {
  return {
    states: statesOf("look"),
    finding: "",
    folder: "",
    find: "",
    top: PAGE,
  };
}

/** The texts answered once that want another look: doubted, or changed since, in their words or in what decides them. */
export function againIn(data: TextsData): { doubted: number; changed: number } {
  return {
    doubted: data.states.doubted ?? 0,
    changed: data.states.changed ?? 0,
  };
}

/** A game's texts that want another look, with the first repository that has any; null when none do. */
export function againOf(
  found: { repository: string; doubted: number; changed: number }[],
): { repository: string; doubted: number; changed: number } | null {
  const first = found.find((one) => one.doubted + one.changed > 0);
  if (!first) return null;
  const sum = (of: "doubted" | "changed") =>
    found.reduce((total, one) => total + one[of], 0);
  return {
    repository: first.repository,
    doubted: sum("doubted"),
    changed: sum("changed"),
  };
}

/** How many texts a part holds. */
export function countOf(data: TextsData, part: Part): number {
  const states = statesOf(part);
  return states.length === 0
    ? data.all
    : states.reduce((sum, state) => sum + (data.states[state] ?? 0), 0);
}

/** The start of a text for the list, on one line, cut at a word. */
export function beginning(text: string, limit = LIST_WORDS): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= limit) return flat;
  const cut = flat.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return `${(space > limit / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export const NOTHING_SAID: Answers = { true: "", worth: "", plain: "" };
export const ALL_WELL: Answers = { true: "yes", worth: "yes", plain: "yes" };

/** Whether at least one question is answered. */
export function answered(answers: Answers): boolean {
  return QUESTIONS.some(({ id }) => answers[id] !== "");
}

/** The person's own answer about these very words, to begin with; else nothing is chosen. */
export function startingAnswers(text: Text): Answers {
  const own = text.answers[OWNER];
  if (!own || own.text !== text.hash) return { ...NOTHING_SAID };
  return {
    true: own.true ?? "",
    worth: own.worth ?? "",
    plain: own.plain ?? "",
  };
}

/** Everything said of a text, the newest first; `old` when it was said of other words than these. */
export function said(text: Text): (Kept & { old: boolean })[] {
  return Object.values(text.answers)
    .map((kept) => ({ ...kept, old: kept.text !== text.hash }))
    .sort((a, b) => b.time.localeCompare(a.time));
}

/** The text after (or before) the one open, staying at the ends; the first when none is open. */
export function stepped(
  texts: Text[],
  open: string | null,
  by: 1 | -1,
): Text | undefined {
  const at = texts.findIndex((text) => text.id === open);
  if (at < 0) return texts[0];
  return texts[Math.max(0, Math.min(texts.length - 1, at + by))];
}

/** How a text stands once the person has answered, as the kit says it (`words.state_of`). */
export function stateAfter(answers: Answers): State {
  const given = Object.values(answers);
  if (given.includes("no")) return "wrong";
  return given.includes("unsure") ? "doubted" : "settled";
}

/** The folders to choose from, the fullest first. */
export function foldersOf(data: TextsData): [string, number][] {
  return Object.entries(data.folders)
    .filter(([folder]) => folder !== "")
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
