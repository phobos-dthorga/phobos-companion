import type { Failed } from "./types";

/**
 * What an answer says is missing from it (kit 1.342.3's `limits`): assemblies the tools could not read, and why. Empty when
 * nothing is missing, and absent from an older kit, which never said. A sort and its rules say it too (kit 1.344.1).
 */
export type Limited = { limits?: string[] };

type Ready = { state: "ready"; answer: { data: Limited | null } };

/** Every different thing the parts of a page say is missing, each once, in the order first said. */
export function together(
  told: Iterable<readonly string[] | undefined>,
): string[] {
  return [...new Set([...told].flatMap((limits) => limits ?? []))];
}

/** Whether an answer has nothing missing. A refusal is whole: it says all there is to say. */
export function isWhole(answer: { data: Limited | null }): boolean {
  return !answer.data?.limits?.length;
}

/**
 * One answer for each key, asked once a window's run and shared by all who ask. A failure is not kept, and nor is an answer with
 * something missing: the tools try again after a minute, so asking again must reach them.
 */
export function askOnce<T extends Ready | Failed>(
  kept: Map<string, Promise<T>>,
  key: string,
  ask: () => Promise<T>,
): Promise<T> {
  const before = kept.get(key);
  if (before) return before;
  const asked = ask();
  kept.set(key, asked);
  void asked.then((answer) => {
    if (answer.state === "failed" || !isWhole(answer.answer)) kept.delete(key);
  });
  return asked;
}
