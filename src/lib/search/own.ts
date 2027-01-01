import type { EditorPlace } from "../editors/types";
import { place, type Place } from "../navigation/place";
import type {
  Context,
  KitSource,
  OpenedPart,
  OwnTarget,
  SourceState,
} from "./types";

/**
 * The person's own records on the Search page (0.253.0; `docs/search.md`, "Our own records"): which sources they are, where a match
 * opens, and how far its reading panel shows. Nothing here asks the host.
 */

export const OWN_SOURCES = ["records", "answers", "notes", "chats"] as const;

/** The two that are read only while the person switched them on; their words are covered in a picture and left out of what an AI is given. */
const PRIVATE: readonly string[] = ["notes", "chats"];

/** The view that holds every match in them, beside the game's own `all`. */
export const OWN_VIEW = "records";

/** Entries the reading panel starts with on each side, those one press adds, and the most the tool kit gives at once. */
export const START = { before: 2, after: 4 };
export const STEP = 20;
export const MOST = 100;

export function isOwn(source: string): boolean {
  return (OWN_SOURCES as readonly string[]).includes(source);
}

export function isPrivate(source: string): boolean {
  return PRIVATE.includes(source);
}

/** Whether the person's own records are shown in a context: they belong to no page and no game. */
export function ownIn(context: Context): boolean {
  return context === "records" || context === "everywhere";
}

/** Those to show as counts: what has matches, and what is there but not indexed yet. */
export function ownCounted(sources: KitSource[]): KitSource[] {
  return sources.filter((s) => s.available && (!s.built || s.count > 0));
}

/** Those the person has not switched on, each with a way to its switch. */
export function ownOff<T extends KitSource | SourceState>(sources: T[]): T[] {
  return sources.filter((s) => s.off);
}

/**
 * Where a match opens on a page of its own: a card that still stands on Decisions, a changelog entry on Changes, at the code behind it.
 * Null where it opens in the reading panel. A changelog entry needs its whole words (`text`), since those find its commit.
 */
export function ownPlace(
  target: OwnTarget,
  game: string | null,
  text: string | null,
): Place | null {
  if (target.kind === "card" && target.standing)
    return place("decisions", game, {
      decision: `${target.repository}/${target.id}`,
    });
  if (target.kind === "entry" && text !== null) {
    const { repository, changelog, product, version, section, lead } = target;
    return {
      ...place("changes", target.game ?? game, { repository, changelog }),
      dialog: {
        kind: "code",
        request: {
          repository,
          changelog,
          product,
          entry: { version, section, text, lead },
        },
      },
    };
  }
  return null;
}

/** Whether a match leaves this page when it is pressed, so its whole words are read first. */
export function leavesPage(target: OwnTarget): boolean {
  return target.kind === "entry" || (target.kind === "card" && target.standing);
}

/** A section of a file, for the person's own editor. */
export function ownEditor(
  target: OwnTarget,
  game: string | null,
): EditorPlace | null {
  const at = target.kind === "doc" ? (target.game ?? game) : null;
  return target.kind === "doc" && at
    ? {
        game: at,
        repository: target.repository,
        file: target.path,
        line: target.line,
      }
    : null;
}

/** What the reading panel asks for next on one side: more of it, or, once it holds all it may, the same from its outermost entry. */
export function further(
  side: "before" | "after",
  shown: { before: number; after: number },
  items: OpenedPart[],
): { shown: { before: number; after: number }; spot: number | null } {
  if (shown[side] + STEP <= MOST)
    return { shown: { ...shown, [side]: shown[side] + STEP }, spot: null };
  const end = side === "before" ? items[0] : items[items.length - 1];
  return { shown: { before: STEP, after: STEP }, spot: end?.spot ?? null };
}

/** The words that say where a match stands: a key and what goes into it. Times are left for the page to write. */
export function whereWords(target: OwnTarget): {
  key: string;
  facts: Record<string, string | number>;
  when: string | null;
} {
  switch (target.kind) {
    case "doc":
      return {
        key: "own-search-where-doc",
        facts: { path: target.path, line: target.line },
        when: null,
      };
    case "entry":
      return {
        key: "own-search-where-entry",
        facts: { product: target.product, version: target.version },
        when: null,
      };
    case "card":
      return target.at
        ? { key: "own-search-where-answered", facts: {}, when: target.at }
        : {
            key: target.standing
              ? "own-search-where-waiting"
              : "own-search-where-gone",
            facts: {},
            when: null,
          };
    case "handoff":
      return {
        key: target.taken
          ? "own-search-where-taken"
          : "own-search-where-queued",
        facts: {},
        when: target.taken ?? target.at,
      };
    case "note":
      return {
        key: "own-search-where-note",
        facts: { title: target.title },
        when: target.at,
      };
    case "chat":
      return {
        key: target.title
          ? "own-search-where-chat"
          : "own-search-where-chat-unnamed",
        facts: { title: target.title },
        when: target.at,
      };
  }
}
