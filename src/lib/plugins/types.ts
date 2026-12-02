/** When a plugin is on (0.133.0): only where something shows it is used, always, or never. */
export type PluginChoice = "found" | "on" | "off";

/** One thing that showed a plugin is used: what it is, and the repository it is in (null elsewhere). */
export type PluginSign = {
  kind: "repository" | "data" | "setting" | "game";
  what: string;
  repository: string | null;
};

export type PluginStatus = {
  id: string;
  choice: PluginChoice;
  on: boolean;
  signs: PluginSign[];
};

/** One thing an added plugin needs allowed (0.134.0): the last two kinds name which, and why. */
export type PluginAsk = {
  kind:
    | "tools"
    | "pages"
    | "games"
    | "repositories"
    | "folder"
    | "online"
    | "program";
  name: string | null;
  why: string | null;
  allowed: boolean;
};

/** What a plugin is, adds and asks for, as the host read it from its file. */
export type PluginCard = {
  id: string;
  name: string;
  author: string;
  version: string;
  summary: string;
  signed_by: string | null;
  themes: string[];
  guide: number;
  /** Its own pages, by what the page list calls each (0.135.0). */
  pages: string[];
  questions: { question: string; online: boolean }[];
  asks: PluginAsk[];
};

/** How a file looked at stands beside what is installed. */
export type Standing = "new" | "newer" | "older" | "same";

export type LookedPlugin = {
  /** Names this very file when Install is pressed. */
  token: string;
  file: string;
  card: PluginCard;
  standing: Standing;
  installed: string | null;
  refusal: string | null;
};

export type InstalledPlugin = {
  id: string;
  /** Null when its files can't be read; `problem` says why. */
  card: PluginCard | null;
  version: string;
  previous: string | null;
  on: boolean;
  /** It asks for something not yet allowed, so it does nothing. */
  waits: boolean;
  problem: string | null;
  kept: number;
  guide: { name: string; text: string }[];
  /** Its own pages, while it is on (0.135.0). */
  pages: OwnPage[];
};

/** One page of a plugin's own, for the page list; `game` is the game it is for, or null for any. */
export type OwnPage = { name: string; title: string; game: string | null };

/** A plugin's own page, ready for its frame: what it is asked and closed by, and where its files are served. */
export type OpenedPage = {
  name: string;
  address: string;
  sandbox: string;
  plugin: string;
  version: string;
  title: string;
};

export type InstalledStatus = {
  /** Whether this version trusts any key; until it does, nothing can be installed. */
  keys: boolean;
  plugins: InstalledPlugin[];
  problem: string | null;
};
