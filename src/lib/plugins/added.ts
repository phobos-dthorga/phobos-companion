import {
  ENTRIES,
  parseEntry,
  type Block,
  type GuideEntry,
} from "../guide/entries";
import type { InstalledPlugin, PluginAsk } from "./types";

/** What each thing a plugin may ask for is called, as message keys (written out, so the catalogue check finds each). */
export const ASK_WORDS: Record<PluginAsk["kind"], string> = {
  tools: "added-ask-tools",
  pages: "added-ask-pages",
  games: "added-ask-games",
  repositories: "added-ask-repositories",
  folder: "added-ask-folder",
  jobs: "added-ask-jobs",
  changes: "added-ask-changes",
  money: "added-ask-money",
  online: "added-ask-online",
  program: "added-ask-program",
};

/** The plugins Home speaks of (0.136.0): those withdrawn, and those with a newer version that waits for the person. */
export function needing(plugins: InstalledPlugin[]): {
  withdrawn: InstalledPlugin[];
  waiting: InstalledPlugin[];
} {
  return {
    withdrawn: plugins.filter((plugin) => plugin.withdrawn),
    waiting: plugins.filter(
      (plugin) => !plugin.withdrawn && plugin.newer?.why === "waits",
    ),
  };
}

/** A Guide file of a plugin's that could not be used, and why. */
export type BrokenEntry = { name: string; why: string };

const STEM = /^[a-z0-9-]+$/;
const LINK = /\[([^\]]+)\]\(([^)\s]*)\)/g;

/**
 * A plugin's Guide entries (0.134.0), read by the same reader as the Companion's own and drawn the same way, never as markup. They
 * are tasks and words only: F1 and each page's entry stay the Companion's. A link reaches the plugin's own entries and the
 * Companion's; any other is left as its words.
 */
export function entriesOf(plugin: InstalledPlugin): {
  entries: GuideEntry[];
  broken: BrokenEntry[];
} {
  const entries: GuideEntry[] = [];
  const broken: BrokenEntry[] = [];
  const own = new Map(
    plugin.guide.map(({ name }) => [
      name,
      `added-${plugin.id.replaceAll(".", "-")}-${name}`,
    ]),
  );
  const known = (id: string): string | null =>
    own.get(id) ?? (ENTRIES.some((e) => e.id === id) ? id : null);
  const relinked = (line: string) =>
    line.replace(LINK, (_, words: string, id: string) => {
      const found = known(id);
      return found ? `[${words}](${found})` : words;
    });
  const block = (from: Block): Block =>
    from.kind === "list"
      ? { ...from, items: from.items.map(relinked) }
      : { ...from, text: relinked(from.text) };
  for (const file of plugin.guide) {
    try {
      if (!STEM.test(file.name))
        throw new Error("its name has more than small letters and dashes");
      const read = parseEntry(file.name, file.text);
      if (read.kind === "page")
        throw new Error("a plugin's entry is a task or a term, not a page");
      entries.push({
        ...read,
        id: own.get(file.name)!,
        see: read.see.map(known).filter((id): id is string => id !== null),
        blocks: read.blocks.map(block),
        forAgents: false,
        plugin: plugin.name,
      });
    } catch (problem) {
      broken.push({
        name: file.name,
        why: problem instanceof Error ? problem.message : String(problem),
      });
    }
  }
  return { entries, broken };
}
