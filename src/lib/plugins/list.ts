import file from "../../../config/plugins.json";
import type { PageName } from "../navigation/place";

/**
 * The plugins that come with the Companion (0.133.0, `docs/plugins.md`): the same list the host reads, so the window and the host
 * never disagree about which pages and games a plugin owns.
 */
export type PluginId =
  | "agent-sessions"
  | "workshop-publishing"
  | "safe-copies"
  | "code-editors"
  | "rimworld";

export type Plugin = { id: PluginId; pages: PageName[]; games: string[] };

export const PLUGINS: Plugin[] = file.plugins.map((plugin) => ({
  id: plugin.id as PluginId,
  pages: plugin.pages as PageName[],
  games: plugin.games,
}));

/** Each plugin's name and what it adds, as message keys (written out, so the catalogue check finds each). */
export const PLUGIN_WORDS: Record<PluginId, { name: string; body: string }> = {
  "agent-sessions": {
    name: "plugin-agent-sessions",
    body: "plugin-agent-sessions-body",
  },
  "workshop-publishing": {
    name: "plugin-workshop-publishing",
    body: "plugin-workshop-publishing-body",
  },
  "safe-copies": {
    name: "plugin-safe-copies",
    body: "plugin-safe-copies-body",
  },
  "code-editors": {
    name: "plugin-code-editors",
    body: "plugin-code-editors-body",
  },
  rimworld: { name: "plugin-rimworld", body: "plugin-rimworld-body" },
};

/** The plugin a page belongs to, or null for a page of the Companion's own. */
export function pluginOfPage(page: string): PluginId | null {
  return (
    PLUGINS.find((plugin) => (plugin.pages as string[]).includes(page))?.id ??
    null
  );
}

/** The plugin that brings a game's own tools, or null when none does. */
export function pluginOfGame(game: string): PluginId | null {
  return PLUGINS.find((plugin) => plugin.games.includes(game))?.id ?? null;
}
