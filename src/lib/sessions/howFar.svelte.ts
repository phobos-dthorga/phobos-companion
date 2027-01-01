import { askHowFar, chooseHowFar } from "./desktopClient";
import { SUGGESTS } from "./levels";
import type { Failure } from "../shell/types";

/** How far What next goes, as the host keeps it: one answer for the page and for Settings. Suggests until the host says. */
export const howFar = $state({ level: SUGGESTS, known: false });

export async function readHowFar(): Promise<void> {
  const answer = await askHowFar();
  if (answer.state !== "ready") return;
  howFar.level = answer.answer;
  howFar.known = true;
}

/** Keeps the person's choice; why it was not kept, or null. */
export async function choose(level: number): Promise<Failure | null> {
  const answer = await chooseHowFar(level);
  if (answer.state !== "ready") return answer.failure;
  howFar.level = answer.answer;
  howFar.known = true;
  return null;
}
