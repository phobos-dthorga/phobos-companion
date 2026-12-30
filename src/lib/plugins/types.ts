import type { ProgressMessage } from "../shell/progress";

/** When a plugin is on (0.133.0): only where something shows it is used, always, or never. */
export type PluginChoice = "found" | "on" | "off";

/** One thing that showed a plugin is used: what it is, and the repository it is in (null elsewhere). */
export type PluginSign = {
  kind: "repository" | "data" | "game" | "program";
  what: string;
  repository: string | null;
};

export type PluginStatus = {
  id: string;
  choice: PluginChoice;
  on: boolean;
  signs: PluginSign[];
};

/** One thing an added plugin needs allowed (0.134.0): the last two kinds name which, and from `changes` on each says why. */
export type PluginAsk = {
  kind:
    | "tools"
    | "pages"
    | "games"
    | "repositories"
    | "folder"
    | "jobs"
    | "changes"
    | "money"
    | "ai"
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
  /** Who vouches for them, when the signer is an author and not one of the Companion's own keys (0.136.0). */
  vouched_by: string | null;
  /** Nobody trusted signed it and something of it runs, so it needs the full warning and the person's own yes. */
  own_risk: boolean;
  themes: string[];
  /** What it adds as data (0.141.0): the questions its charts answer, its languages, and the games it knows the places of. */
  charts: string[];
  languages: { name: string; locale: string; messages: number }[];
  games: string[];
  guide: number;
  /** Its own pages, by what the page list calls each (0.135.0). */
  pages: string[];
  /** Its jobs, by what each one's button says (0.139.0). */
  jobs: string[];
  questions: { question: string; online: boolean }[];
  /** Where its reports join the Companion's own pages, how many settings it has, and whether any may run by itself (0.140.0). */
  home: boolean;
  atlas: boolean;
  settings: number;
  itself: boolean;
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
  name: string;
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
  /** Its jobs, while it is on (0.139.0). */
  jobs: OwnJob[];
  /** It was withdrawn on the public list (0.136.0); `problem` says why. */
  withdrawn: boolean;
  /** A newer version on the public list that did not put itself in, and why: the person went back, it is unsigned, or it waits. */
  newer: { version: string; why: "left" | "unsigned" | "waits" } | null;
  /** The last time it was brought up to date by itself, in Unix seconds. */
  updated: { from: string; to: string; time: number } | null;
  /** Its settings as they stand (0.140.0). */
  settings: PluginSetting[];
  /** How it works by itself; null when it has nothing to do so (0.140.0). */
  itself: PluginItself | null;
  /** Its notes on Home, while it is on (0.140.0). */
  home: PluginNote[];
};

/** One setting of a plugin's, as the host checked it (0.140.0); `chosen` is whether the person set it, rather than its default. */
export type PluginSetting = {
  name: string;
  title: string;
  help: string | null;
  chosen: boolean;
} & (
  | { kind: "switch"; default: boolean; value: boolean }
  | {
      kind: "choice";
      default: string;
      value: string;
      choices: { name: string; title: string }[];
    }
  | {
      kind: "number";
      default: number;
      value: number;
      least: number;
      most: number;
      unit: string | null;
    }
  | { kind: "text"; default: string; value: string }
  | { kind: "folder"; value: string | null }
);

/** Whether a plugin works by itself (0.140.0): how often in hours, and how it last went, in Unix seconds. */
export type PluginItself = {
  every: number | null;
  last: number | null;
  failed: string | null;
  /** It was let, and changed since, so the person chooses again. */
  changed: boolean;
  reads: { what: string; online: boolean }[];
};

/** A note one of a plugin's reports put on Home (0.140.0). */
export type PluginNote = {
  title: string;
  text: string | null;
  attention: boolean;
  time: number;
  /** The game it is about, or null for any. */
  game: string | null;
  command: string;
  report: string | null;
  /** Whether that report is on the Reports page. */
  listed: boolean;
  /** One of the plugin's own pages, which the note opens (0.143.0). */
  page?: string | null;
};

/** One thing that happened to a plugin, or that it did by itself (0.140.0). */
export type DiaryEntry = {
  time: number;
  plugin: string;
  name: string;
  version: string;
  what:
    | "installed"
    | "updated"
    | "allowed"
    | "on"
    | "off"
    | "went-back"
    | "removed"
    | "by-itself"
    | "not-by-itself"
    | "worked"
    | "failed";
  detail: string | null;
  times: number;
  since: number | null;
};

/** One plugin of the public list, beside what is installed here (0.136.0). */
export type PluginOffer = {
  id: string;
  name: string;
  author: string;
  summary: string;
  version: string;
  standing: Standing;
  installed: string | null;
  /** Why this Companion can't use it, when it can't. */
  unfit: string | null;
};

/** The public list as last read; `read` is when, in Unix seconds, or null before the first time. */
export type PluginOffers = { read: number | null; plugins: PluginOffer[] };

export type PluginListShown = {
  /** Its switch in Settings, Going online. */
  switched_on: boolean;
  offers: PluginOffers;
  status: InstalledStatus;
};

/** One page of a plugin's own, for the page list; `game` is the game it is for, or null for any. */
export type OwnPage = { name: string; title: string; game: string | null };

/** One job of a plugin's own, as it is planned. */
export type OwnJob = { command: string; name: string; title: string };

/** The most a plugin says a job could cost: nothing can measure it. */
export type JobCost = { most: string; currency: string };

/** One thing a plan would have the Companion ask an AI service for (0.142.0), as the plugin wrote it, with who it goes to. */
export type PlanRequest = {
  id: string;
  makes: "words" | "picture" | "sound";
  prompt: string;
  tries: number;
  /** For words. */
  instruction?: string | null;
  most_tokens?: number;
  /** For a picture. */
  width?: number;
  height?: number;
  quality?: "low" | "medium" | "high" | null;
  go_by?: ({ own: string } | { repository: string; path: string })[];
  /** For a sound. */
  seconds?: number;
  loop?: boolean;
  /** The service's name, and the model's or the maker's. */
  service: string;
  model: string;
  /** What one answer costs, as the Companion worked it out, in millionths of a US dollar. */
  price:
    | { kind: "free" }
    | { kind: "plan" }
    | { kind: "most"; each: number; measured: boolean };
};

/** A job's plan, waiting for the person's answer (0.139.0): everything it would do, each word of the plugin's own shown as text. */
export type PluginPlan = {
  token: string;
  /** The plugin's id. */
  plugin: string;
  name: string;
  version: string;
  title: string;
  does: string[];
  /** The longest it may take. */
  minutes: number;
  online: boolean;
  files: { repository: string; path: string; replaces: boolean }[];
  picks: { repository: string; title: string }[];
  cost: JobCost | null;
  requests: PlanRequest[];
  /** What the requests can cost together, in millionths of a US dollar, and what this month cost so far. Null when none has a price. */
  asking: { most: number; month: number; prices_read: string } | null;
  /** It finishes a job begun before on the answers that had come, so nothing is asked again (0.211.0). */
  finishes: boolean;
  /** When it runs out, in Unix seconds. */
  until: number;
};

/** A job the person said yes to, and what became of it (0.139.0). */
export type PluginJob = {
  id: string;
  plugin: string;
  name: string;
  version: string;
  title: string;
  how: "running" | "done" | "failed" | "stopped" | "cut-short" | "put-back";
  /** In Unix seconds. */
  started: number;
  ended: number | null;
  minutes: number;
  does: string[];
  why: string | null;
  files: {
    repository: string;
    path: string;
    replaced: boolean;
    put: string | null;
    left: string | null;
  }[];
  extra: number;
  picks: { repository: string; title: string }[];
  /** What it made to pick from that was never offered, or could not be made (0.233.0). */
  unoffered: {
    repository: string;
    id: string;
    /** Empty for a job from before 0.233.0: then `why` begins with it. */
    title: string;
    why: string;
    /** Its pictures and sounds, wherever they are on this PC. */
    tries: { label: string; path: string }[];
    /** A later job offered it after all. */
    since: boolean;
  }[];
  /** Whether the person is still to be told of something in it. */
  tell: boolean;
  cost: JobCost | null;
  spent: string | null;
  /** What was asked of AI services for it (0.142.0), with what it cost in millionths of a US dollar. */
  asked: {
    id: string;
    service: string;
    with: string;
    tries: number;
    got: number;
    most: number;
    spent: number;
    trouble: string | null;
  }[];
  /** What their answers still kept are, or null when none are (0.211.0). */
  answers: "pictures" | "sounds" | "answers" | null;
  /** Whether it can be finished on them, with nothing asked again. */
  finish: boolean;
  said: string[];
  progress: ProgressMessage | null;
  undo: boolean;
};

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
  /** Whether this version trusts any key; until it does, every plugin counts as unsigned. */
  keys: boolean;
  plugins: InstalledPlugin[];
  problem: string | null;
};

/** How one game's own tools stand, where the installer left them out (0.137.0). */
export type GameToolsStanding = {
  game: string;
  name: string;
  /** The plugin that uses them, and whether it is on. */
  plugin: string;
  wanted: boolean;
  /** The version in use, or null while there is none this Companion can use. */
  version: string | null;
  /** They came from the public list, after this version of the Companion was made. */
  newer: boolean;
  /** How large the file to fetch is. */
  bytes: number;
  problem: string | null;
  /** Why fetching them last failed, while there are none to use. */
  failed: string | null;
};

/** Every game whose tools came apart; none where the tool kit is whole. */
export type GameToolsShown = {
  /** Its switch in Settings, Going online. */
  switched_on: boolean;
  games: GameToolsStanding[];
};
