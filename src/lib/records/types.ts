/** One copy of the records already made: its folder's name, when (UTC), its size, and whether the timer made it (kit 1.55.0). */
export interface RecordsCopy {
  name: string;
  time: string;
  files: number;
  bytes: number;
  automatic?: boolean;
}

/** What a copy of the Companion's records holds, where it goes and how old the newest is (the kit's `records status`). */
export interface RecordsStatus {
  folder: string | null;
  folderExists: boolean;
  records: { name: string; path: string; files: number; bytes: number }[];
  copies: RecordsCopy[];
  newest: RecordsCopy | null;
  ageDays: number | null;
  staleDays: number;
  stale: boolean;
  /** How often the Companion copies by itself while it is open, in hours, and whether a copy is due now (kit 1.55.0). */
  everyHours?: number;
  due?: boolean;
}

export interface BackupResult {
  ok: boolean;
  refusal: string | null;
  copy: { path: string; name: string; files: number; bytes: number } | null;
}

/** The last copy the timer made or tried in this run of the program (0.29.0). */
export interface Automatic {
  time: string;
  ok: boolean;
  refusal: string | null;
  copy: { path: string; name: string; files: number; bytes: number } | null;
}

/** One copy the installer made before an install (0.249.0; the kit's `records installs`): named by its local time. */
export interface InstallCopy {
  name: string;
  /** A plain folder, or folded: its files kept once in the store beside it. */
  form: "folder" | "store";
  files: number;
  bytes: number;
  /** Why thinning keeps it: one of the newest, or the last of its day; null when it would go. */
  kept: "newest" | "day" | null;
}

export interface InstallCopies {
  /** Whether repeated files are kept once by itself. */
  folds: boolean;
  list: {
    folder: string;
    copies: InstallCopy[];
    /** The copies thinning would delete, and that plan's name. */
    going: string[];
    plan: string | null;
    /** The room they all take, and what thinning gives back. */
    bytes: number;
    frees: number;
    plain: number;
    newest: number;
    days: number;
  };
}

export interface Thinned {
  ok: boolean;
  refusal: string | null;
  done: {
    deleted: string[];
    left: { name: string; why: string }[];
    freed: number;
  } | null;
}

/** Whether what AI services made for plugins is on GitHub (the kit's `records originals`). */
export interface PaidOriginals {
  originals: number;
  cut: number;
  onGitHub: number;
  missing: { path: string; bytes: number }[];
}
