import { ask, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { Choice, Item, Opened } from "./types";

/** What the last window left, asked once as this one opens; null in a browser, which keeps nothing. */
export async function takeWhatWasLeft(): Promise<Opened | Failed | null> {
  if (inBrowser()) return null;
  return ask<Opened, Opened>("reopening_open", {}, (opened) => opened);
}

/** The window shows its first page and answers, so opening there again is safe. */
export async function tellSettled(): Promise<void> {
  if (inBrowser()) return;
  await ask<null, null>("reopening_settled", {}, () => null);
}

/** Why something could not be kept, or null when all is well. */
export type Told = { problem: string | null };
const told = (problem: string | null): Told => ({ problem });

async function tell(
  command: string,
  args: Record<string, unknown>,
): Promise<Told> {
  if (inBrowser()) return told(null);
  const answer = await ask<string | null, Told>(command, args, told);
  return "state" in answer ? told(answer.failure.detail) : answer;
}

export const tellPlace = (address: string) => tell("reopening_at", { address });

/** Something half written as it stands now, or null once it is finished or let go. */
export const tellItem = (key: string, item: Item | null) =>
  tell("unfinished_item", { key, item });

export async function chooseReopening(
  choice: Choice,
): Promise<{ state: "ready"; choice: Choice } | Failed> {
  return ask<Choice, { state: "ready"; choice: Choice }>(
    "choose_reopening",
    choice,
    (kept) => ({ state: "ready", choice: kept }),
  );
}
