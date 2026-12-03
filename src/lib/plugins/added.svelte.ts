import { ENTRIES, type GuideEntry } from "../guide/entries";
import { readThemes } from "../theme/desktopClient";
import { useTheme } from "../theme/runtime";
import { entriesOf } from "./added";
import { keepPluginsNew, readInstalled } from "./desktopClient";
import { bringGameTools } from "./gameTools.svelte";
import type { InstalledStatus, OwnPage } from "./types";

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

/**
 * The pages of plugins that are on (0.135.0), for the game shown: those for any game and those for this one. Every list of pages
 * takes them from here.
 */
export function pluginPages(
  game: string | null,
): (OwnPage & { plugin: string; from: string })[] {
  return (added.status?.plugins ?? []).flatMap((plugin) =>
    plugin.pages
      .filter((page) => page.game === null || page.game === game)
      .map((page) => ({
        ...page,
        plugin: plugin.id,
        from: plugin.name,
      })),
  );
}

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

/** How long after the window starts the host is first asked to keep plugins new, and how often after that. */
const FIRST = 15 * 1000;
const EACH = 60 * 60 * 1000;

/**
 * Asks the host, now and then, to keep installed plugins new (0.136.0): it reads the public list about once a day, and only while one
 * is installed, or a game's own tools are in use, which keep themselves new from it too (0.137.0). What changed shows at once; a
 * failure is nothing to say, as what was read last stands.
 */
export function keepInstalledNew(): void {
  const keep = async () => {
    const answer = await keepPluginsNew();
    if (
      answer.state === "ready" &&
      JSON.stringify(answer.status) !== JSON.stringify(added.status)
    )
      await useInstalled(answer.status);
    await bringGameTools();
  };
  setTimeout(() => void keep(), FIRST);
  setInterval(() => void keep(), EACH);
}

/** Asks the host once, as the window starts. */
export async function loadInstalled(): Promise<void> {
  const answer = await readInstalled();
  if (answer.state === "ready") added.status = answer.status;
}
