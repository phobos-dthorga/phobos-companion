import { ENTRIES, type GuideEntry } from "../guide/entries";
import { readThemes } from "../theme/desktopClient";
import { useTheme } from "../theme/runtime";
import { entriesOf } from "./added";
import { readInstalled } from "./desktopClient";
import type { InstalledStatus } from "./types";

/**
 * The plugins a person added (0.134.0, `docs/plugins.md`), from the host, which decides everything about them. The window keeps the
 * last answer for what it draws of theirs: their Guide entries, and the card for each in Settings.
 */
export const added = $state<{ status: InstalledStatus | null }>({
  status: null,
});

const fromPlugins = $derived(
  (added.status?.plugins ?? []).flatMap((plugin) => entriesOf(plugin).entries),
);

/** Every Guide entry: the Companion's own, then those of added plugins that are on. */
export function guideEntries(): GuideEntry[] {
  return [...ENTRIES, ...fromPlugins];
}

/** Takes the host's answer after a press. A plugin may bring the theme in use, or take it away, so that is asked again. */
export async function useInstalled(status: InstalledStatus): Promise<void> {
  added.status = status;
  const themes = await readThemes();
  if (themes.state === "ready") useTheme(themes.status.active.colours);
}

/** Asks the host once, as the window starts. */
export async function loadInstalled(): Promise<void> {
  const answer = await readInstalled();
  if (answer.state === "ready") added.status = answer.status;
}
