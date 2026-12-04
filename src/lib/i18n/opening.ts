import { inBrowser } from "../shell/desktopClient";
import { readWords } from "./desktopClient";
import { speak } from "./runtime";

/** Whether a language other than English is chosen, kept in the window's own storage: one in English never waits for the host. */
const KEPT = "companion.language";
/** How long the window waits for its words before it opens in English. */
const PATIENCE_MS = 3000;

export function rememberLanguage(chosen: boolean): void {
  try {
    if (chosen) localStorage.setItem(KEPT, "chosen");
    else localStorage.removeItem(KEPT);
  } catch {
    // Storage full or refused: the window opens in English.
  }
}

function remembered(): boolean {
  try {
    return localStorage.getItem(KEPT) !== null;
  } catch {
    return false;
  }
}

/** Takes the language chosen before anything is drawn. Whatever goes wrong, the window opens, in English. */
export async function takeLanguage(): Promise<void> {
  if (!remembered() || inBrowser()) return;
  let late = false;
  const patience = new Promise<void>((done) =>
    setTimeout(() => {
      late = true;
      done();
    }, PATIENCE_MS),
  );
  const words = readWords().then((answer) => {
    if (!late && answer.state === "ready" && answer.language)
      speak(answer.language);
  });
  try {
    await Promise.race([words, patience]);
  } catch {
    // In English, then.
  }
}
