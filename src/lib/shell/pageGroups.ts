import type { PageName } from "../navigation/place";

/**
 * The page list, sorted by what the person is doing (0.253.0; the owner's card of 1 Jan 2027, "Too many at once, Pages are in odd groups,
 * Game and agent work mix", and "Just build your best one"). Home and Search stand at the top and the program's own pages at the foot,
 * always. Between them is one of three sides: the agent sessions, the games, or the code. Each side has its own colour (0.126.0; the
 * owner's colour round of 29 Nov 2026), one of the theme's chart colours by role, never a colour itself: the open page's colour is
 * `--page-hue`. The theme checks hold words to each chart colour's shade.
 */
export type Hue =
  "series_1" | "series_2" | "series_7" | "series_3" | "series_5";

export type SideId = "sessions" | "games" | "code";

/** A few pages under one small heading. Names are message keys, written out so the catalogue check finds each. */
export type PageGroup = { id: string; words: string; pages: PageName[] };

export type Side = {
  id: SideId;
  words: string;
  hue: Hue;
  groups: PageGroup[];
};

export const SIDES: Side[] = [
  {
    id: "sessions",
    words: "pages-side-sessions",
    hue: "series_2",
    groups: [
      {
        id: "at-work",
        words: "pages-group-at-work",
        pages: ["sessions", "story", "chat"],
      },
      {
        id: "yours",
        words: "pages-group-yours",
        pages: ["decisions", "designs", "picks"],
      },
    ],
  },
  {
    id: "games",
    words: "pages-side-games",
    hue: "series_1",
    groups: [
      {
        id: "mods",
        words: "pages-group-mods",
        pages: ["mods", "modlist", "gamefiles"],
      },
      {
        id: "world",
        words: "pages-group-world",
        pages: ["saves", "atlas", "plans", "works"],
      },
      {
        id: "running",
        words: "pages-group-running",
        pages: ["logs", "performance", "memory", "explorer"],
      },
    ],
  },
  {
    id: "code",
    words: "pages-side-code",
    hue: "series_7",
    groups: [
      {
        id: "history",
        words: "pages-group-history",
        pages: ["changes", "timeline"],
      },
      {
        id: "ready",
        words: "pages-group-ready",
        pages: ["tests", "texts", "publish"],
      },
      {
        id: "inside",
        words: "pages-group-inside",
        pages: ["codemap", "makeup", "codehealth"],
      },
    ],
  },
];

/** The program's own pages, and their colour: in view whichever side is shown. */
export const OWN_HUE: Hue = "series_3";
export const TOP_PAGES: PageName[] = ["home", "search"];
/** Kept as one line that opens on a press: looked at now and then, never on the way to something else. */
export const TOOL_PAGES: PageName[] = ["reports", "safecopies", "drivespace"];
export const FOOT_PAGES: PageName[] = ["settings", "guide", "about"];

/** The pages plugins bring (0.135.0): a group of its own, there only while a plugin that is on has one; only the plugins know their names. */
export const PLUGIN_HUE: Hue = "series_5";

/** The side a page is on; none for the pages that are always in view. */
export function sideOf(page: PageName): SideId | null {
  return (
    SIDES.find((side) => side.groups.some((g) => g.pages.includes(page)))?.id ??
    null
  );
}

/** A side without the pages that are hidden, and without a group that has none left. */
export function shownSide(side: Side, hidden: readonly PageName[]): Side {
  const groups = side.groups
    .map((group) => ({
      ...group,
      pages: group.pages.filter((page) => !hidden.includes(page)),
    }))
    .filter((group) => group.pages.length > 0);
  return { ...side, groups };
}

/** The sides that have a page to show, in their order. */
export function shownSides(hidden: readonly PageName[]): Side[] {
  return SIDES.map((side) => shownSide(side, hidden)).filter(
    (side) => side.groups.length > 0,
  );
}

export function pagesOf(side: Side): PageName[] {
  return side.groups.flatMap((group) => group.pages);
}

/**
 * The side shown: the one asked for while it has pages. Otherwise the agent sessions, which the Companion is for first; then the games,
 * unless the list holds none; then the code.
 */
export function sideShown(
  sides: readonly Side[],
  asked: string | null,
  noGame: boolean,
): SideId | null {
  const has = (id: string | null) => sides.find((side) => side.id === id)?.id;
  return (
    has(asked) ??
    has("sessions") ??
    (noGame ? undefined : has("games")) ??
    has("code") ??
    has("games") ??
    null
  );
}

/**
 * What a game's tools must have for a page to show anything, as the kit's manifest names it (`surface`). Any one is enough. A page that is
 * not here works for every game.
 */
export const PAGE_SURFACES: Partial<Record<PageName, string[]>> = {
  saves: ["save"],
  atlas: ["globe", "atlas"],
  plans: ["plans"],
  works: ["works"],
  performance: ["performance"],
  memory: ["memory-watch"],
  explorer: ["look-inside"],
};

/**
 * The pages this game's tools have nothing for (the owner, 1 Jan 2027: "can it be enabled when Rimworld is only selected"). They leave the
 * page list, since they cannot exist for this game (the strong reason `rules/designs.md` asks for); a key or a link still opens one,
 * and it says why it is empty. While what the game's tools have is not known, nothing is left out.
 */
export function unserved(surfaces: readonly string[] | null): PageName[] {
  if (surfaces === null) return [];
  return (Object.entries(PAGE_SURFACES) as [PageName, string[]][])
    .filter(([, any]) => !any.some((one) => surfaces.includes(one)))
    .map(([page]) => page);
}

/** A role as the CSS variable the theme sets for it. */
export function roleVariable(role: string): string {
  return `var(--colour-${role.replaceAll("_", "-")})`;
}

/** The open page's colour, as the CSS the window sets for `--page-hue`. */
export function pageHue(page: PageName): string {
  if (page === "plugin") return roleVariable(PLUGIN_HUE);
  const side = sideOf(page);
  return roleVariable(SIDES.find((one) => one.id === side)?.hue ?? OWN_HUE);
}
