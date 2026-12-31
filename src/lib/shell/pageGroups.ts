import type { PageName } from "../navigation/place";

/**
 * The page list's groups (0.22.0; down the left side since 0.66.0): the agent sessions at work first (0.238.0, the owner's card of 30 Dec
 * 2026: a group of its own above Play "when a second page exists", which The night's story is), what you play with, the code behind it and the tools' own
 * pages. Each group has its own colour (0.126.0; the owner's colour round of 29 Nov 2026, "By group"), one of the theme's chart
 * colours by role, never a colour itself: the open page's colour is `--page-hue`, drawn as lines at every amount of colour and as
 * shades from Medium up. The theme checks hold words to each chart colour's shade.
 */
export type PageGroup = {
  id: "agents" | "play" | "code" | "tools" | "plugins";
  /** The group's name, as a message key (written out, so the catalogue check finds each). */
  words: string;
  /** The theme role the group's pages are coloured with. */
  hue: "series_1" | "series_2" | "series_7" | "series_3" | "series_5";
  pages: PageName[];
};

export const PAGE_GROUPS: PageGroup[] = [
  {
    id: "agents",
    words: "pages-group-agents",
    hue: "series_2",
    pages: ["sessions", "story"],
  },
  {
    id: "play",
    words: "pages-group-play",
    hue: "series_1",
    pages: [
      "home",
      "mods",
      "modlist",
      "publish",
      "tests",
      "logs",
      "memory",
      "performance",
      "gamefiles",
      "saves",
      "plans",
      "works",
      "explorer",
      "atlas",
    ],
  },
  {
    id: "code",
    words: "pages-group-code",
    hue: "series_7",
    pages: ["changes", "timeline", "codemap", "makeup", "codehealth", "texts"],
  },
  {
    id: "tools",
    words: "pages-group-tools",
    hue: "series_3",
    pages: [
      "search",
      "reports",
      "chat",
      "settings",
      "safecopies",
      "drivespace",
      "decisions",
      "picks",
      "designs",
      "about",
      "guide",
    ],
  },
];

/** A group as the page list draws it: Home stands alone with no name, and a folded group is one line that opens on a press. */
export type RailGroup = PageGroup & { shape: "group" | "alone" | "folded" };

/**
 * The groups the page list draws, without the pages that are hidden. With no game on the list (0.243.0; the owner's cards of 31 Dec
 * 2026, "Fold Play into one line" and "Alone at the top"), Home stands alone above the rest, since its first steps serve everyone, and
 * the other pages about games are one line.
 */
export function railGroups(
  hidden: readonly PageName[],
  noGame: boolean,
): RailGroup[] {
  const groups: RailGroup[] = PAGE_GROUPS.map((group) => ({
    ...group,
    shape: "group",
    pages: group.pages.filter((page) => !hidden.includes(page)),
  }));
  if (!noGame) return groups.filter((group) => group.pages.length > 0);
  const play = groups.find((group) => group.id === "play")!;
  return [
    { ...play, shape: "alone" as const, pages: ["home" as const] },
    ...groups.map((group) =>
      group === play
        ? {
            ...play,
            shape: "folded" as const,
            pages: play.pages.filter((page) => page !== "home"),
          }
        : group,
    ),
  ].filter((group) => group.pages.length > 0);
}

/** A role as the CSS variable the theme sets for it. */
export function roleVariable(role: string): string {
  return `var(--colour-${role.replaceAll("_", "-")})`;
}

/**
 * The pages plugins bring (0.135.0): a group of its own, last, there only while a plugin that is on has a page, and listed from
 * `pluginPages`, since only the plugins know their names.
 */
export const PLUGIN_GROUP: PageGroup = {
  id: "plugins",
  words: "pages-group-plugins",
  hue: "series_5",
  pages: ["plugin"],
};

/** The group a page is listed in; Home's for a page in none. */
export function groupOf(page: PageName): PageGroup {
  if (page === "plugin") return PLUGIN_GROUP;
  return (
    PAGE_GROUPS.find((g) => g.pages.includes(page)) ??
    PAGE_GROUPS.find((g) => g.id === "play")!
  );
}

/** The open page's colour, as the CSS the window sets for `--page-hue`. */
export function pageHue(page: PageName): string {
  return roleVariable(groupOf(page).hue);
}
