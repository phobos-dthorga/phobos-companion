/** What a page may read, as the host looks at it (0.210.0; `src-tauri/src/changed_look.rs`). */
export type Part =
  /** The shown game's repositories. */
  | "repositories"
  /** Every repository on the list, whatever the game. */
  | "everywhere"
  /** The game's mods as installed. */
  | "installed"
  /** The game's own files: its log, its saves, its active mod list. */
  | "game"
  /** What Steam has of the game's Workshop on this PC: a mod subscribed to, updated or taken off (0.217.0). */
  | "workshop"
  /** The Companion's own folder: handoffs, screen notes, answers given, settings. */
  | "own"
  /** What agent sessions write there: their claims, the line for the PC, and whether the person is away (0.236.0). */
  | "sessions";

/** One look: a fingerprint for each part asked for, or null where nothing can be told. */
export type Look = Partial<Record<Part, string | null>>;

/** What a page that names nothing is taken to read. */
export const MOST_PAGES: readonly Part[] = [
  "repositories",
  "installed",
  "game",
  "own",
  "sessions",
];

/** Whether any of these parts changed between two looks. What cannot be told counts as changed, so a page never shows old facts as new. */
export function changedIn(
  parts: readonly Part[],
  before: Look | null,
  now: Look | null,
): boolean {
  return parts.some((part) => {
    const was = before?.[part];
    return !was || was !== now?.[part];
  });
}
