import { matches, type Candidate, type Kind } from "../navigation/goto";
import {
  PAGE_NAMES,
  place,
  type PageName,
  type Place,
} from "../navigation/place";
import { sideOf } from "../shell/pageGroups";
import type { Context, Group, OwnTarget, Spans, Target } from "./types";

/**
 * The Search page's own arithmetic (0.160.0; `docs/search.md`): which sources a context holds, where the search starts, a match's
 * words cut into marked and plain pieces, and where a match opens. Nothing here asks the host.
 */

/** The contexts, in the order the chips show them. */
export const CONTEXTS: Context[] = [
  "page",
  "play",
  "code",
  "help",
  "records",
  "everywhere",
];

/** Each context's words on its chip. */
export const CONTEXT_WORDS: Record<Context, string> = {
  page: "search-context-page",
  play: "search-context-play",
  code: "search-context-code",
  help: "search-context-help",
  records: "search-context-records",
  everywhere: "search-context-everywhere",
};

/** A quarter of a second after the last key, the words are asked (the design's figure). */
export const ASK_AFTER_MS = 250;

/** Matches a page shows, as the tool kit's first page size. */
export const PER_PAGE = 25;

/** The longest words the host takes, as the kit's own limit. */
export const MAX_WORDS = 300;

/** The kit's sources, the page each one's matches open on (for This page), and the snapshot's. */
export const KIT_SOURCES = [
  "data",
  "save",
  "log",
  "settings",
  "recordings",
] as const;
export const SNAPSHOT = "snapshot";
const SOURCE_PAGE: Record<string, PageName> = {
  data: "reports",
  save: "saves",
  log: "logs",
  settings: "mods",
  recordings: "performance",
  [SNAPSHOT]: "explorer",
};

/** Go to anything's own kinds (`goto.ts`), each in the context it belongs to. */
const KIND_CONTEXT: Partial<Record<Kind, Context>> = {
  mod: "play",
  watch: "play",
  recording: "play",
  code: "code",
  commit: "code",
  version: "code",
  entry: "code",
  test: "code",
  fact: "code",
  guide: "help",
  report: "help",
  page: "help",
  action: "help",
  setting: "help",
};

/** The kinds of Go to anything that are things to search, in the order they are listed: never an address or a look-up offer. */
export const OWN_KINDS: Kind[] = [
  "mod",
  "watch",
  "recording",
  "code",
  "commit",
  "version",
  "entry",
  "test",
  "fact",
  "guide",
  "report",
  "page",
  "action",
  "setting",
];

/** Where a new search starts: the part of the program the person came from (the owner's choice); everywhere when unknown. */
export function startingContext(from: string | undefined): Context {
  if (!(PAGE_NAMES as readonly string[]).includes(from ?? ""))
    return "everywhere";
  if (from === "home") return "play";
  const side = sideOf(from as PageName);
  return side === "games" ? "play" : side === "code" ? "code" : "help";
}

/** A context named in an address, or where it starts. */
export function contextFrom(
  text: string | undefined,
  from: string | undefined,
): Context {
  return (CONTEXTS as string[]).includes(text ?? "")
    ? (text as Context)
    : startingContext(from);
}

/** Whether a source of the tool kit (or the snapshot) is searched in a context. */
export function sourceIn(
  id: string,
  context: Context,
  from: string | undefined,
): boolean {
  if (context === "everywhere" || context === "play") return true;
  if (context === "page") return SOURCE_PAGE[id] === from;
  return false;
}

/** Whether one of Go to anything's things is searched in a context. */
export function candidateIn(
  candidate: Candidate,
  context: Context,
  from: string | undefined,
): boolean {
  if (context === "everywhere") return true;
  if (context === "page") return candidate.place.page === from;
  return KIND_CONTEXT[candidate.kind] === context;
}

/** Whether a kind of Go to anything belongs to a context, so a kind outside it is never said to have found nothing. */
export function kindIn(kind: Kind, context: Context): boolean {
  return context === "everywhere" || KIND_CONTEXT[kind] === context;
}

/** One of Go to anything's kinds, with its matches counted by group (a repository or a product), biggest first. */
export type OwnSource = {
  kind: Kind;
  count: number;
  groups: Group[];
  matches: Candidate[];
};

/** Go to anything's things matching the words, by kind, then by group: every kind, even with none (said once, at the foot). */
export function ownSources(
  candidates: Candidate[],
  words: string,
): OwnSource[] {
  const text = plainWords(words);
  return OWN_KINDS.map((kind) => {
    const found = text
      ? candidates.filter((c) => c.kind === kind && matches(c, text))
      : [];
    const counted = new Map<string, number>();
    for (const c of found)
      counted.set(c.group ?? "", (counted.get(c.group ?? "") ?? 0) + 1);
    const groups = [...counted.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return { kind, count: found.length, groups, matches: found };
  });
}

/** The words without the tool kit's filters, for matching Go to anything's things, which have no mods or kinds to filter by. */
export function plainWords(words: string): string {
  return words
    .replace(/\b(?:mod|repo|kind|in|id|def):(?:"[^"]*"|\S+)/gi, " ")
    .replace(/"/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/** Whether the words carry a filter, so Go to anything's things (which none of them fit) are left out. */
export function hasFilter(words: string): boolean {
  return /\b(?:mod|repo|kind|in|id|def):(?:"[^"]*"|\S+)/i.test(words);
}

/** Text cut into pieces at its marks, so the words found show in place with the page's own marks, never as markup. */
export function pieces(
  text: string,
  spans: Spans | undefined,
): { text: string; marked: boolean }[] {
  const found: { text: string; marked: boolean }[] = [];
  let at = 0;
  for (const [start, end] of [...(spans ?? [])].sort((a, b) => a[0] - b[0])) {
    const from = Math.max(at, Math.min(start, text.length));
    const to = Math.max(from, Math.min(end, text.length));
    if (from > at) found.push({ text: text.slice(at, from), marked: false });
    if (to > from) found.push({ text: text.slice(from, to), marked: true });
    at = to;
  }
  if (at < text.length) found.push({ text: text.slice(at), marked: false });
  return found;
}

/** Where a match of the tool kit opens; null for a setting, which opens in the person's editor instead. */
export function placeOfTarget(
  game: string,
  target: Target | OwnTarget,
): Place | null {
  switch (target.kind) {
    case "def":
      return place("reports", game, {
        tab: "lookup",
        name: target.name,
        look: target.patched ? "patched" : "who",
      });
    case "save":
      return place(
        "saves",
        game,
        target.thing
          ? { save: target.save, thing: target.thing }
          : { save: target.save, search: target.search ?? "" },
      );
    case "log":
      return place("logs", game, { signature: target.signature });
    case "recording":
      // A method in a kept recording (0.182.0): the Performance page, on that recording, at who called the method.
      return place("performance", game, {
        recording: target.recording,
        look: "callers",
        text: target.method,
      });
    default:
      return null;
  }
}

/** Where a kind in the held snapshot opens: the Explorer on that kind, filtered by a description's words when one is given. */
export function snapshotPlace(
  game: string,
  type: string,
  match?: string,
): Place {
  return place(
    "explorer",
    game,
    match
      ? { view: "kind", kind: type, match: match.slice(0, 80) }
      : { view: "kind", kind: type },
  );
}

/** A group's name as shown: none is "no mod" in the page's words. */
export function groupShown(name: string, none: string): string {
  return name || none;
}

/** A positive whole page number from an address; 1 when it is none. */
export function pageNumber(text: string | undefined): number {
  const value = Number.parseInt(text ?? "", 10);
  return Number.isFinite(value) && value > 0 ? Math.min(value, 10000) : 1;
}
