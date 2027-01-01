import type { PageName } from "../navigation/place";

/**
 * A page's parts as tabs (0.66.0; the owner's choice of 23 Nov 2026: "tabs across the page", for Settings, Mods and About). The
 * tab shown is the place's `tab` focus key, so each tab is a step of the trail and has its own address; an older link that names a
 * `panel` lands on the tab that holds it.
 */
export type Tab = {
  id: string;
  /** The tab's words, as a message key. */
  words: string;
  /** What waits behind it, said in words beside its name ("1 needs you"); null when nothing does. */
  mark?: string | null;
  /** The panels (older `panel` focus values) this tab holds. */
  panels?: string[];
  /** Focus keys that name something in this tab (Settings' `key`, a setting): a place naming one shows it. */
  keys?: string[];
  /**
   * Only some games have it (0.253.0): its page leaves it out of the row for the others, so nothing else may offer it without knowing
   * the game. Go to anything does not.
   */
  sometimes?: boolean;
};

/** The most tabs a row may hold: Alt + 1 to Alt + 9 reach each one. */
export const MOST_TABS = 9;

/**
 * Every page's tabs, in order: the one list the pages and Go to anything read. A panel is an older `panel` focus value (Home's
 * notes, the Guide's Take me there) that now lands on the tab holding it.
 */
export const PAGE_TABS: Partial<Record<PageName, Tab[]>> = {
  settings: [
    {
      id: "look",
      words: "settings-tab-look",
      panels: ["themes", "language", "page-list", "play"],
    },
    {
      id: "games",
      words: "settings-tab-games",
      panels: [
        "closing",
        "reopening",
        "games",
        "folder",
        "ahead",
        "pages-kept",
        "own-search",
        "how-far",
        "notices",
        "launch",
      ],
    },
    {
      id: "setup",
      words: "settings-tab-setup",
      // 0.189.0: Your code editor moved here from Look and keys; an older link's `editor` lands here.
      panels: ["setup", "repositories", "setup-ai", "editor"],
    },
    { id: "folders", words: "settings-tab-folders", keys: ["key"] },
    {
      id: "online",
      words: "settings-tab-online",
      panels: ["online", "note-by-mail"],
    },
    {
      id: "backups",
      words: "settings-tab-backups",
      panels: ["records", "install-copies", "cleanup"],
    },
    // 0.133.0: the features for agent sessions became a plugin; an older link's `agents` still lands here.
    {
      id: "plugins",
      words: "settings-tab-plugins",
      panels: [
        "plugins",
        "agents",
        "plugin-agent-sessions",
        "plugin-workshop-publishing",
        "plugin-safe-copies",
        "plugin-rimworld",
        "added-plugins",
        "plugin-jobs",
        "plugin-list",
      ],
    },
    {
      id: "publishing",
      words: "settings-tab-publishing",
      panels: ["publishing"],
    },
    {
      id: "ai",
      words: "settings-tab-ai",
      panels: ["ai-services", "ai-mod-settings", "ai-programs", "chat"],
    },
  ],
  mods: [
    { id: "before", words: "mods-tab-before", panels: ["settings"] },
    {
      id: "installed",
      words: "mods-tab-installed",
      keys: ["mod", "changelog", "before"],
    },
    { id: "textures", words: "mods-tab-textures" },
  ],
  // 0.220.0: the views Mod list had as buttons, and Settings in play. An older address's `view` still lands on its tab.
  modlist: [
    { id: "wrong", words: "modlist-view-wrong" },
    { id: "edit", words: "modlist-view-edit", keys: ["mod"] },
    { id: "sort", words: "modlist-view-sort" },
    { id: "saved", words: "modlist-view-saved" },
    { id: "settings", words: "modlist-view-settings" },
  ],
  // 0.253.0: what only some games have, each there only where the chosen game has it.
  gamefiles: [
    { id: "files", words: "gamefiles-tab-files" },
    { id: "starts", words: "gamefiles-tab-starts", sometimes: true },
    { id: "made", words: "gamefiles-tab-made", sometimes: true },
  ],
  // 0.109.0: Home in three (the owner's choice of 27 Nov 2026, "Inbox + 2 tabs").
  home: [
    { id: "needs", words: "home-tab-needs" },
    { id: "recent", words: "home-tab-recent" },
    { id: "repositories", words: "home-tab-repositories", panels: ["pins"] },
  ],
  // 0.106.0: Look up one definition by name, beside the questions.
  reports: [
    { id: "questions", words: "reports-tab-questions", keys: ["command"] },
    { id: "lookup", words: "reports-tab-lookup", keys: ["name"] },
  ],
  publish: [
    { id: "page", words: "publish-tab-page" },
    { id: "note", words: "publish-tab-note" },
    { id: "steam", words: "publish-tab-steam" },
    { id: "history", words: "publish-tab-history" },
    { id: "gallery", words: "publish-tab-gallery" },
    { id: "pictures", words: "publish-tab-pictures" },
  ],
  // 0.250.0: What next, and who is at work. An older link to one kind of session (`show`) lands on At work.
  sessions: [
    { id: "next", words: "sessions-tab-next" },
    { id: "work", words: "sessions-tab-work", keys: ["show"] },
  ],
  // 0.129.0: Code health's two tools, each a tab.
  codehealth: [
    { id: "guards", words: "codehealth-tab-guards" },
    { id: "repeats", words: "codehealth-tab-repeats" },
  ],
  // 0.234.0: Run together, a tick box over the designs before.
  designs: [
    {
      id: "each",
      words: "designs-tab-each",
      keys: ["slice", "show", "order", "repository"],
    },
    { id: "together", words: "designs-tab-together" },
  ],
  about: [
    { id: "version", words: "about-tab-version" },
    { id: "where", words: "about-tab-where" },
    { id: "online", words: "about-tab-online", panels: ["online"] },
    { id: "speed", words: "about-tab-speed", keys: ["opened"] },
    { id: "built", words: "about-tab-built" },
    // 0.256.0: every small surprise, named where anybody can look.
    { id: "secrets", words: "about-tab-secrets" },
  ],
};

/** A page's tabs, each with what waits behind it (by tab id), for its tab row. */
export function tabsOf(
  page: PageName,
  marks: Record<string, string | null> = {},
): Tab[] {
  return (PAGE_TABS[page] ?? []).map((tab) => ({
    ...tab,
    mark: marks[tab.id] ?? null,
  }));
}

/**
 * The tab a place shows: its `tab` (or the `view` of an older address) when the page has it, else the tab holding its `panel`, else the tab one of its focus keys
 * names something in, else the first.
 */
export function tabShown(tabs: Tab[], focus: Record<string, string>): string {
  const named = tabs.find((tab) => tab.id === (focus.tab || focus.view));
  if (named) return named.id;
  const holding = focus.panel
    ? tabs.find((tab) => tab.panels?.includes(focus.panel))
    : undefined;
  const naming = tabs.find((tab) => tab.keys?.some((key) => focus[key]));
  return (holding ?? naming ?? tabs[0]).id;
}

/** The tab before (-1) or after (1) the one shown, round from the last to the first and back. */
export function tabBeside(tabs: Tab[], shown: string, by: 1 | -1): string {
  const at = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === shown),
  );
  return tabs[(at + by + tabs.length) % tabs.length].id;
}

/** The tab at a place in the row, counting from 1; null when the row has fewer. */
export function tabAt(tabs: Tab[], place: number): string | null {
  return tabs[place - 1]?.id ?? null;
}
