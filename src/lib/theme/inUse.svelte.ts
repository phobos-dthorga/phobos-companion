import { useCodeColours } from "../code/codeColours";
import { lookAtTheme, readCodeColours, readThemes } from "./desktopClient";
import { useTheme } from "./runtime";
import type { ThemeStatus, When } from "./types";

/**
 * The theme in use, and whether it changes by itself (0.254.0; the owner, 1 Jan 2027; `docs/delights.md`). The host decides when and
 * which (`companion_core::theme_turns`); here the window asks at the right moments, and draws what it is told.
 */
export const inUse = $state<{ when: When; name: string }>({
  when: "never",
  name: "",
});

/** Kept in the window's own storage while the theme may change as the window opens: only then does a start wait for the host. */
const KEPT = "companion.theme.turns";
/** How long a start waits for its theme before it draws in the last one. */
const PATIENCE_MS = 1000;

function mayChangeAtStart(): boolean {
  try {
    return localStorage.getItem(KEPT) !== null;
  } catch {
    return false;
  }
}

/** Takes the host's answer: the theme is drawn and kept for the next start. */
export function takeThemes(status: ThemeStatus): void {
  useTheme(status.active.colours);
  inUse.when = status.turning.when;
  inUse.name = status.active.name;
  try {
    if (inUse.when === "never") localStorage.removeItem(KEPT);
    else localStorage.setItem(KEPT, inUse.when);
  } catch {
    // Storage full or refused: the next start draws in the last theme until the host answers.
  }
}

/** Code colours brought in from a VS Code theme (0.77.0) are made readable on the theme in use, so they follow it. */
async function takeCodeColours() {
  const answer = await readCodeColours();
  if (answer.state === "ready") useCodeColours(answer.status.active);
}

let reading: Promise<void> | null = null;

/** The theme for this window, asked once, then its code colours. */
export function themeForThisWindow(): Promise<void> {
  reading ??= (async () => {
    const answer = mayChangeAtStart()
      ? await lookAtTheme(true)
      : await readThemes();
    if (answer.state === "ready" && answer.status) takeThemes(answer.status);
    void takeCodeColours();
  })();
  return reading;
}

/** Before anything is drawn: where the theme may change as the window opens, its first page is drawn in the new one. */
export async function themeFirst(): Promise<void> {
  if (!mayChangeAtStart()) return;
  await Promise.race([
    themeForThisWindow().catch(() => undefined),
    new Promise((done) => setTimeout(done, PATIENCE_MS)),
  ]);
}

let asking = false;

/** The person came back to the window: the first look of a new day changes the theme, where they chose so. */
export async function lookAgainAtTheme(): Promise<void> {
  if (inUse.when !== "day" || asking) return;
  asking = true;
  try {
    const answer = await lookAtTheme(false);
    if (answer.state !== "ready" || !answer.status) return;
    takeThemes(answer.status);
    await takeCodeColours();
  } finally {
    asking = false;
  }
}
