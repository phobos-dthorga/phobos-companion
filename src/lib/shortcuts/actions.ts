/**
 * Every action a key can do, where it works and its default key (agent's defaults, owner to change: single keys, so no action
 * needs two keys held at once). A scope is where it works: everywhere outside a dialog, in the code viewer, or in the connections
 * view (on the Code map page or inside the code viewer).
 */
export type Scope =
  | "everywhere"
  | "code"
  | "connections"
  | "memory"
  /** The Performance page (0.118.0). */
  | "performance"
  | "explorer"
  /** A picture or a sound being compared (0.55.0): in the code viewer, on the Mods page, a screenshot, the Picks page. */
  | "media"
  /** The Picks page (0.55.0). */
  | "picks"
  /** The Publish page (0.69.0). */
  | "publish"
  /** The Code health page (0.129.0). */
  | "codehealth"
  /** The Texts page (0.146.0). */
  | "texts"
  /** The Mod list's Edit the list (0.108.0). */
  | "modlist"
  /** The Search page (0.160.0). */
  | "search"
  /** The Designs page (0.234.0). */
  | "designs"
  /** The Sessions page (0.236.0). */
  | "sessions"
  | "story"
  /** The Drive space page (0.247.0). */
  | "drivespace";

/**
 * The two sets of keys (0.148.0; the owner's choice by card, 6 Dec 2026, "Alt + a near letter"): the usual set, and an easier
 * one for a hand that finds keys across the keyboard hard. Chosen in Settings, Look and keys; the person's own changes win over
 * either.
 */
export type KeySet = "usual" | "easier";

export const KEY_SETS: KeySet[] = ["usual", "easier"];

/** The left-hand keys the easier set may hold with Alt: the thumb on Alt and one finger on a letter or number close to it. */
export const NEAR_KEYS = new Set([..."qwertasdfgzxcvb", ..."12345"]);

export type Action = {
  id: string;
  scope: Scope;
  defaultKey: string | null;
  /**
   * Its key in the easier set (0.148.0), given where the usual key needs an F-key, Ctrl, two held keys, or a key far from the left
   * hand with Alt held: a single key, or Alt and a near key (`NEAR_KEYS`). Not given, the usual key stays (agent's choice of
   * where the set lives: beside each usual key, so a new action is listed once with both).
   */
  easierKey?: string;
  /** The words for it in the catalogue, written out so the catalogue check can find them. */
  words: string;
  /** A feature for AI agent sessions (0.37.0): listed and offered only while those are shown. */
  forAgents?: true;
  /**
   * A key the system holds for the host while the game is in front (0.98.0), never dispatched in the window: held with two of Ctrl,
   * Alt and Shift, so it never takes a key a game uses alone or with one.
   */
  system?: true;
};

export const ACTIONS: Action[] = [
  {
    id: "page.home",
    scope: "everywhere",
    defaultKey: "1",
    words: "shortcut-page-home",
  },
  {
    id: "page.reports",
    scope: "everywhere",
    defaultKey: "g",
    words: "shortcut-page-reports",
  },
  {
    id: "page.atlas",
    scope: "everywhere",
    defaultKey: "6",
    words: "shortcut-page-atlas",
  },
  {
    id: "page.tests",
    scope: "everywhere",
    defaultKey: "4",
    words: "shortcut-page-tests",
  },
  {
    id: "page.mods",
    scope: "everywhere",
    defaultKey: "2",
    words: "shortcut-page-mods",
  },
  {
    id: "page.modlist",
    scope: "everywhere",
    defaultKey: "3",
    words: "shortcut-page-modlist",
  },
  {
    id: "page.changes",
    scope: "everywhere",
    defaultKey: "7",
    words: "shortcut-page-changes",
  },
  {
    id: "page.timeline",
    scope: "everywhere",
    defaultKey: "8",
    words: "shortcut-page-timeline",
  },
  {
    id: "page.codemap",
    scope: "everywhere",
    defaultKey: "9",
    words: "shortcut-page-codemap",
  },
  {
    id: "page.settings",
    scope: "everywhere",
    defaultKey: "s",
    words: "shortcut-page-settings",
  },
  {
    id: "page.logs",
    scope: "everywhere",
    defaultKey: "5",
    words: "shortcut-page-logs",
  },
  {
    id: "page.makeup",
    scope: "everywhere",
    defaultKey: "m",
    words: "shortcut-page-makeup",
  },
  /**
   * Code health (0.129.0; agent's choice of Shift+H, for health, every single letter being taken: changeable like every page
   * key).
   */
  {
    id: "page.codehealth",
    scope: "everywhere",
    defaultKey: "Shift+h",
    words: "shortcut-page-codehealth",
  },
  /** Texts (0.146.0; agent's choice of Shift+T, every single letter being taken). */
  {
    id: "page.texts",
    scope: "everywhere",
    defaultKey: "Shift+t",
    words: "shortcut-page-texts",
  },
  {
    id: "page.decisions",
    scope: "everywhere",
    defaultKey: "d",
    words: "shortcut-page-decisions",
    forAgents: true,
  },
  {
    id: "page.picks",
    scope: "everywhere",
    defaultKey: "Shift+p",
    words: "shortcut-page-picks",
    forAgents: true,
  },
  /** Designs (0.197.0, slice dp-s3; agent's choice of Shift+L, for "sLices", every single letter being taken). */
  {
    id: "page.designs",
    scope: "everywhere",
    defaultKey: "Shift+l",
    words: "shortcut-page-designs",
    forAgents: true,
  },
  /** Sessions (0.236.0, slice sc-s7.2; Shift+Z, the last free key with Shift). */
  {
    id: "page.sessions",
    scope: "everywhere",
    defaultKey: "Shift+z",
    words: "shortcut-page-sessions",
    forAgents: true,
  },
  /** The night's story (0.237.0, slice cc-s1.2): every letter was taken, so the key left of 1. */
  {
    id: "page.story",
    scope: "everywhere",
    defaultKey: "`",
    words: "shortcut-page-story",
    forAgents: true,
  },
  {
    id: "page.chat",
    scope: "everywhere",
    defaultKey: "Shift+c",
    words: "shortcut-page-chat",
  },
  {
    id: "page.publish",
    scope: "everywhere",
    defaultKey: "Shift+w",
    words: "shortcut-page-publish",
  },
  {
    id: "page.about",
    scope: "everywhere",
    defaultKey: "i",
    words: "shortcut-page-about",
  },
  {
    id: "page.gamefiles",
    scope: "everywhere",
    defaultKey: "w",
    words: "shortcut-page-gamefiles",
  },
  // 0.95.0: Safe copies, a page of its own (the owner's choice by card, 25 Nov 2026: Shift+B, B for backup).
  {
    id: "page.safecopies",
    scope: "everywhere",
    defaultKey: "Shift+b",
    words: "shortcut-page-safecopies",
  },
  /** Drive space (0.247.0; agent's choice of \\, a single key nothing used, above Enter on most keyboards). */
  {
    id: "page.drivespace",
    scope: "everywhere",
    defaultKey: "\\",
    words: "shortcut-page-drivespace",
  },
  {
    id: "page.memory",
    scope: "everywhere",
    defaultKey: "u",
    words: "shortcut-page-memory",
  },
  /** The Performance page (0.118.0; agent's choice of Shift+F, for frames, every single letter being taken: changeable like every page key). */
  {
    id: "page.performance",
    scope: "everywhere",
    defaultKey: "Shift+f",
    words: "shortcut-page-performance",
  },
  /**
   * The Save explorer (0.122.0): Shift+V, the owner's choice of 28 Nov 2026 ("Keep V on the Explorer"), changeable like every
   * page key.
   */
  {
    id: "page.saves",
    scope: "everywhere",
    defaultKey: "Shift+v",
    words: "shortcut-page-saves",
  },
  /** Plans (0.199.0, slice fa-s6; agent's choice of Shift+I, for "intelligence": what each side knows; changeable like every page key). */
  {
    id: "page.plans",
    scope: "everywhere",
    defaultKey: "Shift+i",
    words: "shortcut-page-plans",
  },
  /** Works in stages (0.231.0, slice sub-yd-s8; agent's choice of Shift+Y, for "yard"; changeable like every page key). */
  {
    id: "page.works",
    scope: "everywhere",
    defaultKey: "Shift+y",
    words: "shortcut-page-works",
  },
  /** The Explorer (agent's choice of V, an open decision: changeable like every page key). */
  {
    id: "page.explorer",
    scope: "everywhere",
    defaultKey: "v",
    words: "shortcut-page-explorer",
  },
  /** The page list's next side (0.253.0): every single key was taken, and this one is near in both sets. */
  {
    id: "page-list.next-side",
    scope: "everywhere",
    defaultKey: "Alt+t",
    words: "shortcut-page-list-next-side",
  },
  /** About this, at the top of the panel, and back (0.253.0): Shift + I, which its design named, went to Plans since. */
  {
    id: "about.this",
    scope: "everywhere",
    defaultKey: "Alt+v",
    words: "shortcut-about-this",
  },
  {
    id: "game.previous",
    scope: "everywhere",
    defaultKey: "[",
    words: "shortcut-game-previous",
  },
  {
    id: "game.next",
    scope: "everywhere",
    defaultKey: "]",
    words: "shortcut-game-next",
  },
  /**
   * Search (0.160.0): Shift + S, the owner's choice ("S, for search", on the Decisions page, made Shift + S when the page keys were
   * renumbered on 25 Nov 2026), confirmed by card on 7 Dec 2026, "Search takes Shift+S". A new action: `search` stays Go to anything.
   */
  {
    id: "page.search",
    scope: "everywhere",
    defaultKey: "Shift+s",
    words: "shortcut-page-search",
  },
  // 0.117.0: wherever a Start button shows (Home, the Mod list); the owner's card of 28 Nov 2026, "Yes, a key". Moved from Shift + S
  // to Shift + G, G for game, in 0.160.0 (the owner's card of 7 Dec 2026, "Search takes Shift+S").
  {
    id: "game.start",
    scope: "everywhere",
    defaultKey: "Shift+g",
    words: "shortcut-game-start",
  },
  {
    id: "look-again",
    scope: "everywhere",
    defaultKey: "r",
    words: "shortcut-look-again",
  },
  {
    id: "search",
    scope: "everywhere",
    defaultKey: "/",
    words: "shortcut-search",
  },
  // 0.110.0: the page's own list filtered, beside / for everything.
  {
    id: "filter",
    scope: "everywhere",
    defaultKey: "Ctrl+f",
    easierKey: "Alt+f",
    words: "shortcut-filter",
  },
  {
    id: "picture",
    scope: "everywhere",
    defaultKey: "p",
    words: "shortcut-picture",
  },
  {
    id: "screen-note",
    scope: "everywhere",
    defaultKey: "!",
    words: "shortcut-screen-note",
    forAgents: true,
  },
  { id: "help", scope: "everywhere", defaultKey: "?", words: "shortcut-help" },
  /** The Guide (0.34.0): F1, Windows' usual help key, opens it at the page shown; the page itself has no key of its own. */
  {
    id: "guide.here",
    scope: "everywhere",
    defaultKey: "F1",
    easierKey: "Alt+g",
    words: "shortcut-guide-here",
  },
  {
    id: "page.guide",
    scope: "everywhere",
    defaultKey: null,
    words: "shortcut-page-guide",
  },
  {
    id: "nav.back",
    scope: "everywhere",
    defaultKey: ",",
    words: "shortcut-nav-back",
  },
  // A page's tabs (0.66.0; the owner's choice of 23 Nov 2026: ; and ' to step, Alt + a number to jump). They work while a page
  // with tabs is on screen.
  {
    id: "tab.previous",
    scope: "everywhere",
    defaultKey: ";",
    words: "shortcut-tab-previous",
  },
  {
    id: "tab.next",
    scope: "everywhere",
    defaultKey: "'",
    words: "shortcut-tab-next",
  },
  {
    id: "tab.1",
    scope: "everywhere",
    defaultKey: "Alt+1",
    words: "shortcut-tab-1",
  },
  {
    id: "tab.2",
    scope: "everywhere",
    defaultKey: "Alt+2",
    words: "shortcut-tab-2",
  },
  {
    id: "tab.3",
    scope: "everywhere",
    defaultKey: "Alt+3",
    words: "shortcut-tab-3",
  },
  {
    id: "tab.4",
    scope: "everywhere",
    defaultKey: "Alt+4",
    words: "shortcut-tab-4",
  },
  {
    id: "tab.5",
    scope: "everywhere",
    defaultKey: "Alt+5",
    words: "shortcut-tab-5",
  },
  {
    id: "tab.6",
    scope: "everywhere",
    defaultKey: "Alt+6",
    easierKey: "Alt+q",
    words: "shortcut-tab-6",
  },
  {
    id: "tab.7",
    scope: "everywhere",
    defaultKey: "Alt+7",
    easierKey: "Alt+w",
    words: "shortcut-tab-7",
  },
  {
    id: "tab.8",
    scope: "everywhere",
    defaultKey: "Alt+8",
    easierKey: "Alt+e",
    words: "shortcut-tab-8",
  },
  {
    id: "tab.9",
    scope: "everywhere",
    defaultKey: "Alt+9",
    easierKey: "Alt+r",
    words: "shortcut-tab-9",
  },
  {
    id: "nav.forward",
    scope: "everywhere",
    defaultKey: ".",
    words: "shortcut-nav-forward",
  },
  {
    // 0.147.0: Open in your editor, for the one place a view is about (the code viewer's file, the Code map's thing, the text open).
    // E for editor, held with Shift since every single letter is taken; everywhere, so it means the same wherever a place is shown.
    id: "editor.open",
    scope: "everywhere",
    defaultKey: "Shift+e",
    words: "shortcut-editor-open",
  },
  {
    id: "code.changes",
    scope: "code",
    defaultKey: "c",
    words: "shortcut-code-changes",
  },
  {
    id: "code.new",
    scope: "code",
    defaultKey: "n",
    words: "shortcut-code-new",
  },
  {
    // The code as it was (0.78.0): Shift with N, the code as it now stands, since every single letter is taken.
    id: "code.old",
    scope: "code",
    defaultKey: "Shift+n",
    words: "shortcut-code-old",
  },
  {
    id: "code.connections",
    scope: "code",
    defaultKey: "h",
    words: "shortcut-code-connections",
  },
  {
    id: "code.next-file",
    scope: "code",
    defaultKey: "j",
    words: "shortcut-code-next-file",
  },
  {
    id: "code.previous-file",
    scope: "code",
    defaultKey: "k",
    words: "shortcut-code-previous-file",
  },
  {
    // The picture of the whole change, opened or folded away (0.239.0): O, for open.
    id: "code.picture",
    scope: "code",
    defaultKey: "o",
    words: "shortcut-code-picture",
  },
  {
    // A Markdown file read as a page, or its changes again (0.154.0): Shift with R, for "read".
    id: "code.read",
    scope: "code",
    defaultKey: "Shift+r",
    words: "shortcut-code-read",
  },
  {
    id: "media.flick",
    scope: "media",
    defaultKey: "z",
    words: "shortcut-media-flick",
  },
  {
    id: "media.play",
    scope: "media",
    defaultKey: "y",
    words: "shortcut-media-play",
  },
  {
    id: "media.zoom",
    scope: "media",
    defaultKey: "=",
    words: "shortcut-media-zoom",
  },
  // The Picks page (0.55.0): J and K step through tries as they step through files in the code viewer, never on screen together.
  {
    id: "picks.next-try",
    scope: "picks",
    defaultKey: "j",
    words: "shortcut-picks-next-try",
    forAgents: true,
  },
  {
    id: "picks.previous-try",
    scope: "picks",
    defaultKey: "k",
    words: "shortcut-picks-previous-try",
    forAgents: true,
  },
  {
    id: "picks.next-pick",
    scope: "picks",
    defaultKey: "Shift+j",
    words: "shortcut-picks-next-pick",
    forAgents: true,
  },
  {
    id: "picks.previous-pick",
    scope: "picks",
    defaultKey: "Shift+k",
    words: "shortcut-picks-previous-pick",
    forAgents: true,
  },
  {
    id: "picks.choose",
    scope: "picks",
    defaultKey: "Ctrl+Enter",
    easierKey: "Alt+c",
    words: "shortcut-picks-choose",
    forAgents: true,
  },
  {
    id: "picks.none",
    scope: "picks",
    defaultKey: "Shift+n",
    words: "shortcut-picks-none",
    forAgents: true,
  },
  // 0.203.0: several tries picked, ranked; A is free wherever Picks is on screen.
  {
    id: "picks.add-choice",
    scope: "picks",
    defaultKey: "a",
    words: "shortcut-picks-add-choice",
    forAgents: true,
  },
  {
    id: "publish.next-mod",
    scope: "publish",
    defaultKey: "j",
    words: "shortcut-publish-next-mod",
  },
  {
    id: "publish.previous-mod",
    scope: "publish",
    defaultKey: "k",
    words: "shortcut-publish-previous-mod",
  },
  {
    id: "publish.prepare",
    scope: "publish",
    defaultKey: "e",
    words: "shortcut-publish-prepare",
  },
  {
    id: "publish.upload",
    scope: "publish",
    defaultKey: "Shift+u",
    words: "shortcut-publish-upload",
  },
  {
    id: "publish.public",
    scope: "publish",
    defaultKey: "Shift+m",
    words: "shortcut-publish-public",
  },
  {
    id: "publish.read-back",
    scope: "publish",
    defaultKey: "b",
    words: "shortcut-publish-read-back",
  },
  {
    id: "publish.several",
    scope: "publish",
    defaultKey: "Shift+a",
    words: "shortcut-publish-several",
  },
  {
    id: "publish.open-steam",
    scope: "publish",
    defaultKey: "o",
    words: "shortcut-publish-open-steam",
  },
  {
    id: "publish.check-steam",
    scope: "publish",
    defaultKey: "Shift+k",
    words: "shortcut-publish-check-steam",
  },
  {
    id: "publish.start-over",
    scope: "publish",
    defaultKey: "Shift+o",
    words: "shortcut-publish-start-over",
  },
  {
    id: "publish.gallery-prepare",
    scope: "publish",
    defaultKey: "Alt+a",
    words: "shortcut-publish-gallery-prepare",
  },
  {
    id: "publish.gallery-refresh",
    scope: "publish",
    defaultKey: "Alt+d",
    words: "shortcut-publish-gallery-refresh",
  },
  {
    id: "publish.gallery-send",
    scope: "publish",
    defaultKey: "Alt+s",
    words: "shortcut-publish-gallery-send",
  },
  {
    id: "publish.pictures-draw",
    scope: "publish",
    defaultKey: "Shift+d",
    words: "shortcut-publish-pictures-draw",
  },
  {
    id: "publish.pictures-accept",
    scope: "publish",
    defaultKey: "Shift+n",
    words: "shortcut-publish-pictures-accept",
  },
  {
    id: "publish.pictures-write-text",
    scope: "publish",
    defaultKey: "Shift+x",
    words: "shortcut-publish-pictures-write-text",
  },
  {
    id: "publish.pictures-night",
    scope: "publish",
    defaultKey: "Shift+q",
    words: "shortcut-publish-pictures-night",
  },
  {
    id: "publish.use-proposed",
    scope: "publish",
    defaultKey: "y",
    words: "shortcut-publish-use-proposed",
  },
  {
    id: "publish.leave-proposed",
    scope: "publish",
    defaultKey: "n",
    words: "shortcut-publish-leave-proposed",
  },
  {
    id: "connections.around",
    scope: "connections",
    defaultKey: "a",
    words: "shortcut-connections-around",
  },
  {
    id: "connections.flow",
    scope: "connections",
    defaultKey: "f",
    words: "shortcut-connections-flow",
  },
  {
    id: "connections.list",
    scope: "connections",
    defaultKey: "l",
    words: "shortcut-connections-list",
  },
  {
    id: "connections.zoom-in",
    scope: "connections",
    defaultKey: "+",
    words: "shortcut-connections-zoom-in",
  },
  {
    id: "connections.zoom-out",
    scope: "connections",
    defaultKey: "-",
    words: "shortcut-connections-zoom-out",
  },
  {
    id: "connections.fit",
    scope: "connections",
    defaultKey: "0",
    words: "shortcut-connections-fit",
  },
  {
    id: "connections.back",
    scope: "connections",
    defaultKey: "Backspace",
    words: "shortcut-connections-back",
  },
  {
    id: "memory.start",
    scope: "memory",
    defaultKey: "t",
    words: "shortcut-memory-start",
  },
  {
    id: "memory.mark",
    scope: "memory",
    defaultKey: "b",
    words: "shortcut-memory-mark",
  },
  // 0.98.0: marks the running watch while the game is in front, so held with Ctrl and Alt (the owner's answer on the Decisions
  // page). The system holds it while a watch runs; the Memory page never runs it itself. Easier keys (0.148.0): Alt + B, B being
  // the page's own Mark; Firefox's Bookmarks menu loses Alt + B only while a watch runs.
  {
    id: "memory.mark-in-game",
    scope: "memory",
    defaultKey: "Ctrl+Alt+m",
    easierKey: "Alt+b",
    words: "shortcut-memory-mark-in-game",
    system: true,
  },
  {
    id: "memory.stop",
    scope: "memory",
    defaultKey: "x",
    words: "shortcut-memory-stop",
  },
  /** The Performance page's record (asks first), as the Memory page's start. */
  {
    id: "performance.record",
    scope: "performance",
    defaultKey: "t",
    words: "shortcut-performance-record",
  },
  // 0.118.0: records the game from inside it (the owner's choice by card, 28 Nov 2026: "while the Companion runs"), so held with
  // Ctrl and Alt. The system holds it for the game chosen while the program runs; no page runs it itself. Easier keys (0.148.0):
  // Alt + X, since the system takes it from every program while the Companion runs, and X opens no menu in VS Code, Firefox, Chrome
  // or Windows' own programs (the letters of their menus, D for a browser's address and Z for NVIDIA's overlay are left alone).
  {
    id: "performance.record-in-game",
    scope: "performance",
    defaultKey: "Ctrl+Alt+p",
    easierKey: "Alt+x",
    words: "shortcut-performance-record-in-game",
    system: true,
  },
  /** The Explorer's moves (agent's choices, all changeable): take a snapshot (asks first), let it go, back to the overview. */
  {
    id: "explorer.look",
    scope: "explorer",
    defaultKey: "e",
    words: "shortcut-explorer-look",
  },
  {
    id: "explorer.release",
    scope: "explorer",
    defaultKey: "q",
    words: "shortcut-explorer-release",
  },
  {
    id: "explorer.overview",
    scope: "explorer",
    defaultKey: "o",
    words: "shortcut-explorer-overview",
  },
  // 0.91.0: C for the checks, as the code viewer's C (its changes) is never on screen with the Explorer.
  {
    id: "explorer.checks",
    scope: "explorer",
    defaultKey: "c",
    words: "shortcut-explorer-checks",
  },
  // 0.102.0: F for the checks with the game frozen (asks first); the Connections page's F is never on screen with the Explorer.
  {
    id: "explorer.frozen",
    scope: "explorer",
    defaultKey: "f",
    words: "shortcut-explorer-frozen",
  },
  // 0.103.0: B to browse with the game frozen (asks first); the Publish and Memory pages' B are never on screen with the Explorer.
  {
    id: "explorer.browse-frozen",
    scope: "explorer",
    defaultKey: "b",
    words: "shortcut-explorer-browse-frozen",
  },
  // 0.108.0: the rebuilt Edit the list holds changes until Save (the owner's choice of 27 Nov 2026, "Hold until Save").
  {
    id: "modlist.save",
    scope: "modlist",
    defaultKey: "Ctrl+s",
    easierKey: "Alt+s",
    words: "shortcut-modlist-save",
  },
  {
    id: "modlist.undo",
    scope: "modlist",
    defaultKey: "Ctrl+z",
    easierKey: "Alt+z",
    words: "shortcut-modlist-undo",
  },
  // 0.129.0: Code health. J and K step through the families listed, as they step through items elsewhere; Shift+D shows drifted
  // families only (agent's choice, for drifted).
  {
    id: "codehealth.next",
    scope: "codehealth",
    defaultKey: "j",
    words: "shortcut-codehealth-next",
  },
  {
    id: "codehealth.previous",
    scope: "codehealth",
    defaultKey: "k",
    words: "shortcut-codehealth-previous",
  },
  {
    id: "codehealth.drifted",
    scope: "codehealth",
    defaultKey: "Shift+d",
    words: "shortcut-codehealth-drifted",
  },
  // 0.146.0: Texts. J and K step as they do elsewhere; Y says yes to all three questions of the text open, and opens the next.
  {
    id: "texts.next",
    scope: "texts",
    defaultKey: "j",
    words: "shortcut-texts-next",
  },
  {
    id: "texts.previous",
    scope: "texts",
    defaultKey: "k",
    words: "shortcut-texts-previous",
  },
  {
    id: "texts.well",
    scope: "texts",
    defaultKey: "y",
    words: "shortcut-texts-well",
  },
  // 0.160.0: Search. A flips between the overview and every match, E widens to everywhere, L switches between whole words and any
  // letters (agent's choice: letters no key everywhere holds).
  {
    id: "search.every",
    scope: "search",
    defaultKey: "a",
    words: "shortcut-search-every",
  },
  {
    id: "search.widen",
    scope: "search",
    defaultKey: "e",
    words: "shortcut-search-widen",
  },
  {
    id: "search.mode",
    scope: "search",
    defaultKey: "l",
    words: "shortcut-search-mode",
  },
  // 0.234.0: Designs. J and K step through the designs' rows, as they step through items elsewhere; Enter opens one.
  {
    id: "designs.next",
    scope: "designs",
    defaultKey: "j",
    words: "shortcut-designs-next",
    forAgents: true,
  },
  {
    id: "designs.previous",
    scope: "designs",
    defaultKey: "k",
    words: "shortcut-designs-previous",
    forAgents: true,
  },
  // 0.236.0: Sessions. J and K step through the sessions, as they step through items elsewhere.
  {
    id: "sessions.next",
    scope: "sessions",
    defaultKey: "j",
    words: "shortcut-sessions-next",
    forAgents: true,
  },
  {
    id: "sessions.previous",
    scope: "sessions",
    defaultKey: "k",
    words: "shortcut-sessions-previous",
    forAgents: true,
  },
  // 0.237.0: The night's story. J and K step through what happened.
  {
    id: "story.next",
    scope: "story",
    defaultKey: "j",
    words: "shortcut-story-next",
    forAgents: true,
  },
  {
    id: "story.previous",
    scope: "story",
    defaultKey: "k",
    words: "shortcut-story-previous",
    forAgents: true,
  },
  // 0.247.0: Drive space. J and K step through the folders and files; Enter opens the one with the keyboard.
  {
    id: "drivespace.next",
    scope: "drivespace",
    defaultKey: "j",
    words: "shortcut-drivespace-next",
  },
  {
    id: "drivespace.previous",
    scope: "drivespace",
    defaultKey: "k",
    words: "shortcut-drivespace-previous",
  },
];

export const SCOPES: { scope: Scope; words: string }[] = [
  { scope: "everywhere", words: "shortcut-scope-everywhere" },
  { scope: "code", words: "shortcut-scope-code" },
  { scope: "connections", words: "shortcut-scope-connections" },
  { scope: "memory", words: "shortcut-scope-memory" },
  { scope: "performance", words: "shortcut-scope-performance" },
  { scope: "explorer", words: "shortcut-scope-explorer" },
  { scope: "media", words: "shortcut-scope-media" },
  { scope: "picks", words: "shortcut-scope-picks" },
  { scope: "publish", words: "shortcut-scope-publish" },
  { scope: "modlist", words: "shortcut-scope-modlist" },
  { scope: "codehealth", words: "shortcut-scope-codehealth" },
  { scope: "texts", words: "shortcut-scope-texts" },
  { scope: "search", words: "shortcut-scope-search" },
  { scope: "designs", words: "shortcut-scope-designs" },
  { scope: "sessions", words: "shortcut-scope-sessions" },
  { scope: "story", words: "shortcut-scope-story" },
  { scope: "drivespace", words: "shortcut-scope-drivespace" },
];

/**
 * Which scopes can work at the same moment (0.55.0; the owner, 23 Nov 2026, once every letter was taken: "repeat where never
 * together (while trying to prevent confusion)"). Two actions may share a key only when their scopes are never on screen together,
 * and a repeated key is given a like move in each (J and K step through items wherever they appear).
 */
const TOGETHER: Record<Scope, Scope[]> = {
  everywhere: [
    "everywhere",
    "code",
    "connections",
    "memory",
    "performance",
    "explorer",
    "media",
    "picks",
    "publish",
    "modlist",
    "codehealth",
    "texts",
    "search",
    "designs",
    "sessions",
    "story",
    "drivespace",
  ],
  code: ["everywhere", "code", "connections", "media"],
  connections: ["everywhere", "code", "connections"],
  memory: ["everywhere", "memory"],
  performance: ["everywhere", "performance"],
  explorer: ["everywhere", "explorer"],
  media: ["everywhere", "code", "media", "picks"],
  picks: ["everywhere", "media", "picks"],
  publish: ["everywhere", "publish"],
  modlist: ["everywhere", "modlist"],
  codehealth: ["everywhere", "codehealth"],
  texts: ["everywhere", "texts"],
  search: ["everywhere", "search"],
  designs: ["everywhere", "designs"],
  sessions: ["everywhere", "sessions"],
  story: ["everywhere", "story"],
  drivespace: ["everywhere", "drivespace"],
};

/** Whether two scopes' keys can work at the same moment, so may not share a key. */
export function together(a: Scope, b: Scope): boolean {
  return TOGETHER[a].includes(b);
}

export function action(id: string): Action | undefined {
  return ACTIONS.find((a) => a.id === id);
}
