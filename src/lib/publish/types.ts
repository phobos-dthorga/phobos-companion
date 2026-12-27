/**
 * What the Publish page is given (0.69.0): phobos-modkit's `steam-publish` answers (1.99.0 `status`, `pending`, `show`, `page`;
 * 1.101.0 the data of `prepare`, `upload`, `update` and `pull`), passed on by the host as they are.
 */

/** One mod in `status`, dependencies first. */
export type StatusRow = {
  mod: string;
  version?: string;
  itemId: string | null;
  operation?: "create" | "update";
  package: "ready" | "not ready";
  blockers: string[];
  sizes?: {
    titleBytes: number;
    descriptionBytes: number;
    changeNoteBytes: number;
  };
  requires: string[];
  error?: string;
};

/** One mod in `pending`. */
export type PendingRow = {
  mod: string;
  version: string;
  itemId: string | null;
  uploadedVersion: string | null;
  uploadedVisibility: Visibility | null;
  needsUpload: boolean;
  /** The last reading of Steam on this item (kit 1.213.0): kept by the kit, null when nobody asked about this number yet. */
  onSteam?: OnSteam | null;
  /** Whether its Workshop page changed at the version Steam has (kit 1.344.0; absent from an older kit). */
  page?: PageState;
};

/** Whether a mod's Workshop page is another than the one Steam was sent, so it can go up on its own (kit 1.344.0). */
export type PageState = {
  waiting: boolean;
  /** Whether the tools can tell which page Steam has: false for an item sent before they kept it. */
  known: boolean;
  /** Its words changed. */
  words: boolean;
  /** The picture files that changed. */
  pictures: string[];
  /** The tag its pictures would be served from. */
  tag: string | null;
  /** The mod's own files changed at that version too; they stay here. */
  modFiles: boolean | null;
  why: string | null;
};

/** The same on a card, with what a yes is for, or why the page can't go yet. */
export type PageCard = PageState & {
  problem: string | null;
  fingerprint: string | null;
  bytes: number | null;
};

/** What Steam last said of an item (kit 1.213.0, `on-steam`). Only an answer from the owner's own Steam client says "gone". */
export type OnSteam = {
  state: "live" | "gone" | "hidden" | "unknown";
  words: string;
  via: "client" | "public";
  at: string;
  result: number | null;
};

/** The kit's `on-steam` answer: how it asked, why the Steam client could not be asked, and each mod's word. */
export type OnSteamReading = {
  via: "client" | "public";
  why: string | null;
  at: string;
  items: Record<
    string,
    {
      itemId: string | null;
      result: number | null;
      state: OnSteam["state"] | null;
      words: string;
    }
  >;
};

/** One mod of the kit's `start-over` answer. */
export type StartOverRow = {
  mod: string;
  itemId: string | null;
  ready: boolean;
  why: string | null;
  kept: string | null;
  files: string[];
  notes: string[];
};

export type Visibility = "private" | "friends" | "unlisted" | "public";

/** A repository that keeps a Workshop catalogue, as read, or why it could not be. */
export type PublishingRepository =
  | {
      repository: string;
      status: { game: string; appId: string; mods: StatusRow[] };
      pending: { mods: PendingRow[] };
      failure?: undefined;
    }
  | {
      repository: string;
      failure: string;
      status?: undefined;
      pending?: undefined;
    };

export type PublishReading = {
  repositories: PublishingRepository[];
  /** The owner's Workshop uploads setting: off hides Upload and Make public. */
  uploads: boolean;
  /** Whether the Workshop pages kind of going online is on (Read Steam back). */
  steamBack: boolean;
};

/** One upload's receipt, newest first. */
export type Receipt = {
  folder: string;
  version: string | null;
  operation: "create" | "update" | "page" | null;
  visibility: Visibility | null;
  via: "steam" | "steamcmd" | null;
  status: string | null;
  itemId: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  needsAgreement: boolean | null;
};

/** One mod's card (`show`). A mod that is not ready says why in `error` and shows the rest. */
export type Card = {
  mod: string;
  itemId: string | null;
  uploadedVersion: string | null;
  uploadedVisibility: Visibility | null;
  hold: string | null;
  requires: string[];
  itemUrl: string | null;
  receipts: Receipt[];
  reminders: string[];
  title?: string;
  version?: string;
  tags?: string[];
  operation?: "create" | "update";
  blockers?: string[];
  sizes?: {
    titleBytes: number;
    descriptionBytes: number;
    changeNoteBytes: number;
  };
  requiredItems?: { name: string; itemId: string | null }[];
  changeNote?: string;
  changeNoteVersions?: string[];
  changeNoteOmitted?: string[];
  preview?: string;
  files?: number;
  due?: boolean;
  error?: string;
  /** Its Workshop page on its own (kit 1.344.0; absent from an older kit). */
  page?: PageCard;
};

/** A mod's Workshop page as text, with every problem the kit found. */
export type PageText = {
  mod: string;
  path: string;
  exists: boolean;
  text: string;
  title: string;
  version: string;
  bytes: number;
  budget: number;
  problems: string[];
  /** Each picture's address, with the repository file it is served from, or null (kit 1.233.0; absent from an older kit). */
  pictures?: PagePicture[];
  /** The page's file as it was read (kit 1.340.0): a save is refused once the file is another. */
  fingerprint?: string;
  /** The files that hold it (0.225.0): the page, and the list its pictures and their bullets come from. */
  files?: string[];
};

/** A picture on a page: its address, and the repository file behind it when there is one. */
export type PagePicture = { address: string; path: string | null };

/** How the preview draws one picture: the repository's copy once read, or why not (0.171.0). */
export type PictureView =
  | { state: "shown"; source: string }
  | { state: "loading" }
  | { state: "elsewhere" }
  | { state: "failed"; reason: string };

/** What a press did: the kit's word, its reason when it refused, and its answer's data. */
export type PressResult = {
  ok: boolean;
  refusal: string | null;
  data: {
    ok?: boolean;
    refusal?: string;
    lines?: string[];
    receipt?: string | null;
    /** The page's file as it was just saved (kit 1.340.0). */
    fingerprint?: string;
    itemId?: string | null;
    status?: string | null;
    whatIf?: boolean;
    results?: BatchResult[];
    plan?: BatchPlan;
    candidate?: string;
    written?: string[];
  } | null;
};

/** One mod in a batch's plan (phobos-modkit 1.210.0, `steam-publish batch-plan`), in publication order. */
export type BatchRow = {
  mod: string;
  version: string | null;
  title: string | null;
  itemId: string | null;
  uploadedVersion: string | null;
  visibility: Visibility | null;
  hold: string | null;
  requires: string[];
  /** A version Steam has not got, or a mod not on Steam yet. */
  waiting: boolean;
  chosen: boolean;
  state: "go" | "blocked" | "not-chosen" | "nothing";
  /** "page": its Workshop page alone (kit 1.344.0). */
  operation: "create" | "update" | "page" | null;
  sendAs: Visibility | null;
  pastHold: boolean;
  blockers: string[];
  notes: string[];
};

/** A batch's plan: every mod, the ones that go in order, the two checks as they stood, and what a yes is for. */
export type BatchPlan = {
  public: boolean;
  build: boolean;
  mods: BatchRow[];
  order: string[];
  checks: { installed: string; verdicts: string };
  fingerprint: string;
};

/** What happened to one mod of a batch. */
export type BatchResult = {
  mod: string;
  version: string | null;
  outcome: "sent" | "failed" | "skipped" | "blocked" | "would-send";
  why: string;
};

/** The owner's two batch checks (Settings, Publishing; 0.156.0). */
export type BatchChecks = { installed: boolean; verdicts: boolean };

/** How an upload reaches Steam: the running Steam client (default) or SteamCMD in a window of its own. */
export type Sender = "steam" | "steamcmd";

/** What an upload press asks for: a new item (always private), an update, or making the item public. */
export type UploadKind = "create" | "update" | "public";
