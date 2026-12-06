import {
  ENTRIES,
  parseEntry,
  type Block,
  type GuideEntry,
} from "../guide/entries";
import type {
  DiaryEntry,
  InstalledPlugin,
  PluginAsk,
  PluginNote,
} from "./types";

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
  ai: "added-ask-ai",
  online: "added-ask-online",
  program: "added-ask-program",
};

/** How often a plugin works by itself (0.140.0), by its hours; 0 is never. */
export const EVERY_WORDS: Record<number, string> = {
  0: "plugin-itself-never",
  1: "plugin-itself-hour",
  6: "plugin-itself-six",
  24: "plugin-itself-day",
};

/** Said with how often, in hours, which is the entry's detail. */
const LET_WORDS: Record<string, string> = {
  "1": "plugins-diary-hour",
  "6": "plugins-diary-six",
  "24": "plugins-diary-day",
};

const DIARY_WORDS: Record<Exclude<DiaryEntry["what"], "by-itself">, string> = {
  installed: "plugins-diary-installed",
  updated: "plugins-diary-updated",
  allowed: "plugins-diary-allowed",
  on: "plugins-diary-on",
  off: "plugins-diary-off",
  "went-back": "plugins-diary-went-back",
  removed: "plugins-diary-removed",
  "not-by-itself": "plugins-diary-not-by-itself",
  worked: "plugins-diary-worked",
  failed: "plugins-diary-failed",
};

/** One line of the diary, as a message key and what goes in it. */
export function diaryWords(entry: DiaryEntry): {
  key: string;
  args: { name: string; version: string; detail: string };
} {
  return {
    key:
      entry.what === "by-itself"
        ? (LET_WORDS[entry.detail ?? ""] ?? "plugins-diary-day")
        : DIARY_WORDS[entry.what],
    args: {
      name: entry.name || entry.plugin,
      version: entry.version,
      detail: entry.detail ?? "",
    },
  };
}

/** What plugins put on Home for a game (0.140.0): the notes that need the person first. */
export function notesFor(
  plugins: InstalledPlugin[],
  game: string,
): { plugin: InstalledPlugin; note: PluginNote }[] {
  return plugins
    .flatMap((plugin) => plugin.home.map((note) => ({ plugin, note })))
    .filter(({ note }) => note.game === null || note.game === game)
    .sort((a, b) => Number(b.note.attention) - Number(a.note.attention));
}

/** The page a note opens (0.143.0), when its plugin has that page as it stands now. */
export const pageOf = (
  plugin: InstalledPlugin,
  note: PluginNote,
): InstalledPlugin["pages"][number] | null =>
  plugin.pages.find((page) => page.name === note.page) ?? null;

/** A whole number as it was typed, or null for anything else. */
export function wholeNumber(text: string): number | null {
  return /^\s*-?\d{1,10}\s*$/.test(text) ? Number(text) : null;
}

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
      : from.kind === "diagram"
        ? from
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
