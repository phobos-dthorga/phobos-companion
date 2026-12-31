import { OTHER, type Decision, type DecisionsList } from "./types";

/** The most an id may be, as the kit's decisions allow. */
const MAX_ID = 80;

/**
 * A raised question's id from its kind and the finding's own key (a family's shape key, a guard's id): lower-case letters, digits and
 * hyphens, so the same finding raised twice is the same question, and the kit refuses the second.
 */
export function questionId(kind: string, key: string): string {
  const plain = `${kind}-${key}`
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+/, "");
  return plain.slice(0, MAX_ID).replace(/-+$/, "");
}

/** The option shown chosen when a decision opens: the owner's answer, else the agent's lean, else none. */
export function firstChoice(decision: Decision): string | null {
  return decision.answer?.option ?? decision.lean ?? null;
}

/** An answer in words: the option's label, or "something else". */
export function chosenLabel(decision: Decision, other: string): string {
  if (!decision.answer) return "";
  if (decision.answer.option === OTHER) return other;
  return (
    decision.options.find((o) => o.id === decision.answer?.option)?.label ??
    decision.answer.option
  );
}

/** Whether Decide can be pressed: a choice, and words when the choice is "something else". */
export function canDecide(choice: string | null, words: string): boolean {
  return choice !== null && (choice !== OTHER || words.trim().length > 0);
}

/**
 * Decisions by the record that asked them (0.181.0; the owner, 15 Dec 2026, of answers that did not say which session they belonged to): in
 * the order each record is first met, with the ones naming no record together under "".
 */
export function byRecord(
  decisions: Decision[],
): { record: string; decisions: Decision[] }[] {
  const parts = new Map<string, Decision[]>();
  for (const decision of decisions) {
    const record = decision.from.trim();
    parts.set(record, [...(parts.get(record) ?? []), decision]);
  }
  return [...parts].map(([record, inRecord]) => ({
    record,
    decisions: inRecord,
  }));
}

/**
 * The person's answers in one repository, in words to give a session there (0.240.0): for sessions that are not told of them as they
 * start. `line` puts one question and its answer into words, `other` stands for an answer in the person's own.
 */
export function answersToTell(
  answered: readonly Decision[],
  line: (question: string, choice: string) => string,
  other: string,
): string {
  return answered
    .map((decision) => {
      const words = decision.answer?.words.trim() ?? "";
      const own = decision.answer?.option === OTHER && words;
      const choice = own ? words : chosenLabel(decision, other);
      const more = !own && words ? ` (${words})` : "";
      return `- ${decision.id}: ${line(decision.question, choice + more)}`;
    })
    .join("\n");
}

/**
 * Each repository's open and answered decisions, repositories without any left out; one whose file the kit refused stays, with the
 * reason (0.196.1; the owner's card decisions-page-refusal, 18 Dec 2026), so the page says why its questions are missing.
 */
export function grouped(list: DecisionsList) {
  return list.repositories
    .map((r) => ({
      /** Two may go by one name: a repository, and a session's own worktree of it (0.240.0). */
      key: r.root,
      repository: r.repository,
      worktree: r.worktree ?? null,
      told: r.told !== false,
      refusal: r.refusal?.trim() ?? "",
      open: r.decisions.filter((d) => d.answer === null),
      answered: r.decisions.filter((d) => d.answer !== null),
    }))
    .filter((r) => r.refusal || r.open.length + r.answered.length > 0);
}

/** What an answer begun and not sent is kept by (0.248.0, `src/lib/unfinished/`). */
export const answerKey = (repository: string, id: string) =>
  `decision/${repository}/${id}`;
