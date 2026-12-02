import type { PageName } from "../navigation/place";
import { PLUGINS, pluginOfGame, pluginOfPage, type PluginId } from "./list";
import { readPlugins } from "./desktopClient";
import type { PluginStatus } from "./types";

/**
 * Which plugins are on (0.133.0, `docs/plugins.md`), from the host. Until it first answers, the features for agent sessions are
 * hidden and the rest shown, as before plugins; after that the last answer is remembered, so nothing blinks at a start.
 */
const KEPT = "companion.pluginsOff";
const OFF_AT_FIRST: PluginId[] = ["agent-sessions"];

function remembered(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEPT) ?? "null");
    return Array.isArray(kept) ? kept.map(String) : OFF_AT_FIRST;
  } catch {
    return OFF_AT_FIRST;
  }
}

export const plugins = $state<{ off: string[]; status: PluginStatus[] | null }>(
  { off: remembered(), status: null },
);

export function pluginOn(id: PluginId): boolean {
  return !plugins.off.includes(id);
}

/** Takes the host's answer, and keeps it for the next start. */
export function usePlugins(status: PluginStatus[]): void {
  plugins.status = status;
  plugins.off = status.filter((plugin) => !plugin.on).map((p) => p.id);
  try {
    localStorage.setItem(KEPT, JSON.stringify(plugins.off));
  } catch {
    // Storage refused: the next start begins as a first one until the host answers.
  }
}

/** Asks the host; in the browser preview, or when it can't answer, they stay as they were. */
export async function loadPlugins(): Promise<void> {
  const answer = await readPlugins();
  if (answer.state === "ready") usePlugins(answer.plugins);
}

/** The pages of plugins that are off. */
export function pagesOff(): PageName[] {
  return PLUGINS.filter((plugin) => !pluginOn(plugin.id)).flatMap(
    (plugin) => plugin.pages,
  );
}

/** The plugin a page waits on: the one it belongs to, while that is off. */
export function offForPage(page: string): PluginId | null {
  const plugin = pluginOfPage(page);
  return plugin && !pluginOn(plugin) ? plugin : null;
}

/** The plugin whose tools a game goes without, while it is off. */
export function offForGame(game: string): PluginId | null {
  const plugin = pluginOfGame(game);
  return plugin && !pluginOn(plugin) ? plugin : null;
}
