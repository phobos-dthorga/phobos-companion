/**
 * The Pictures tab's readings (0.177.0; phobos-modkit 1.249.0's `workshop-cards check`, `draw --preview` and `accept`): a mod's
 * Workshop page pictures, card by card, with what has moved since each was drawn. Presentation only: the host runs the kit.
 */
import type { PressResult } from "./types";

/** One finding of the kit's check, by kind (phobos-modkit `docs/workshop-cards.md`, "check"). */
export type PictureFinding = { kind: string; detail: string };

/** A grid's or facts card's words as text under its picture on the page (0.179.0, kit 1.252.0): the lines its card makes, the
 * lines the page has there (null when it has none), and whether they match. */
export type PictureText = {
  wanted: string[];
  onPage: string[] | null;
  state: "same" | "differs" | "missing" | "no-picture" | "no-page";
};

/** One card's picture: its file in the repository, what moved, and the picture previewed for it, if any. */
export type PictureCard = {
  card: string | null;
  layout: string | null;
  title: string | null;
  file: string;
  drawn: string | null;
  stale: boolean;
  findings: PictureFinding[];
  preview: string | null;
  /** The picture as it is now, as a whole path the host named (null when there is none yet). */
  current: string | null;
  /** Its words as text on the page; null for a layout with none (header, section, shot), or a kit before 1.252.0. */
  text?: PictureText | null;
};

export type PictureList = {
  list: string;
  changelog: string | null;
  cards: PictureCard[];
  typedFigures: number;
  untrackedWords: number;
};

export type PictureCheck = {
  ok: boolean;
  lists: PictureList[];
  totals: {
    pictures: number;
    stale: number;
    emptyTiles: number;
    typedFigures: number;
    textToWrite?: number;
    untrackedWords: number;
  };
};

/** Where a tile with no picture is in its night run (0.180.0, kit 1.253.0 `workshop-cards gaps`; declined: 0.188.0, kit 1.262.0,
 * every try turned down on the Picks page). */
export type NightState = "gap" | "waiting" | "tried" | "declined" | "arrived";

/** The states a tile may be sent to the night queue in: never asked, or every try turned down (0.188.0). */
export const ASKABLE: readonly NightState[] = ["gap", "declined"];

/** One grid tile with no picture, and the night request that names it, if any. */
export type NightTile = {
  card: string;
  index: number;
  label: string;
  line: string;
  state: NightState;
  request: string | null;
  entry: string | null;
  subject: string | null;
  shipsAs: string | null;
  tries: number;
  /** The first twelve tries, as paths in the repository (kit 1.256.0), and as whole paths the host named (0.182.0). */
  tryFiles?: string[];
  tryWhole?: string[];
  /** The Picks page's id for the tries, once the repository offers them there; null until then. */
  pick?: string | null;
  /** The owner's words when they turned every try down (kit 1.262.0); null when they gave none. */
  declinedWords?: string | null;
  references: string[];
};

/** The tiles with no picture in a mod's card list, and where a request would be written. */
export type NightReading = {
  list: string;
  /** The game's night settings file, or null when the repository has none (then nothing can be sent). */
  settings: string | null;
  nextNight: number | null;
  nextFile: string | null;
  tiles: NightTile[];
  counts: Record<NightState, number>;
};

/** The host's answer: the card list the mod's page names (null when it has none), the kit's check of it, and its tiles with no
 * picture (null when the kit could not say). */
export type PicturesReading = {
  list: string | null;
  check: PictureCheck | null;
  gaps?: NightReading | null;
};

/** A press (Draw, Accept): the kit's word on it, then the fresh reading. */
export type PicturesPress = { press: PressResult; reading: PicturesReading };

/** What the night request said it wrote (kit 1.253.0 `request`). */
export type NightWritten = {
  night: number;
  file: string;
  added: string[];
};

/** Send to the night queue: the kit's word, the fresh reading and what was written. */
export type NightPress = PicturesPress & { written: Partial<NightWritten> };

/** The shortest subject the kit takes, and the longest (kit 1.253.0). */
export const MIN_SUBJECT = 8;
export const MAX_SUBJECT = 300;

/** The words key for each night state, written out whole so the words test finds every key. */
export const NIGHT_WORDS: Record<NightState, string> = {
  gap: "publish-pictures-night-gap",
  waiting: "publish-pictures-night-waiting",
  tried: "publish-pictures-night-tried",
  declined: "publish-pictures-night-declined",
  arrived: "publish-pictures-night-arrived",
};

/** Whether a tile may be sent to the night queue: a gap, or a tile whose every try was turned down. */
export function askable(tile: { state: NightState }): boolean {
  return ASKABLE.includes(tile.state);
}

/** The tiles in one state. */
export function inState(
  reading: PicturesReading | null,
  state: NightState,
): NightTile[] {
  return reading?.gaps?.tiles.filter((tile) => tile.state === state) ?? [];
}

/** A tile's key for the window's subjects: its card and label. */
export function tileKey(tile: { card: string; label: string }): string {
  return `${tile.card}\u0000${tile.label}`;
}

/** Whether a subject is one the kit would take: long enough, short enough, and not the tile's own label. */
export function subjectFits(subject: string, label: string): boolean {
  const said = subject.trim().replace(/\s+/g, " ");
  return (
    said.length >= MIN_SUBJECT &&
    said.length <= MAX_SUBJECT &&
    said.toLowerCase().replace(/[ .]+$/, "") !== label.toLowerCase()
  );
}

/** Whether a declined tile's new subject is only its old one again, which the kit refuses (1.262.0). */
export function sameAsDeclined(subject: string, tile: NightTile): boolean {
  const tidy = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();
  return (
    tile.state === "declined" && tidy(subject) === tidy(tile.subject ?? "")
  );
}

/** The askable tiles with a subject that fits, as the host takes them: only these are sent. */
export function sendable(
  reading: PicturesReading | null,
  subjects: Record<string, string>,
): { card: string; label: string; subject: string }[] {
  return (reading?.gaps?.tiles ?? [])
    .filter(askable)
    .filter((tile) => subjectFits(subjects[tileKey(tile)] ?? "", tile.label))
    .filter((tile) => !sameAsDeclined(subjects[tileKey(tile)] ?? "", tile))
    .map((tile) => ({
      card: tile.card,
      label: tile.label,
      subject: (subjects[tileKey(tile)] ?? "").trim().replace(/\s+/g, " "),
    }));
}

/** Findings that only hint a card may want work; the rest mean the picture would change if drawn again (kit's `HINTS`). */
export const HINTS = new Set([
  "versions-since",
  "empty-tile",
  "text-differs",
  "text-missing",
  "not-on-page",
  "lead-too-long",
]);

/** The words key for each finding's kind (written out whole, so the words test finds every key); a kind the kit adds later has none
 * and shows its own name. */
const KIND_WORDS: Record<string, string> = {
  "never-drawn": "publish-pictures-kind-never-drawn",
  "no-record": "publish-pictures-kind-no-record",
  "edited-after-drawing": "publish-pictures-kind-edited-after-drawing",
  "source-missing": "publish-pictures-kind-source-missing",
  "source-changed": "publish-pictures-kind-source-changed",
  "sources-differ": "publish-pictures-kind-sources-differ",
  "words-changed": "publish-pictures-kind-words-changed",
  "count-differs": "publish-pictures-kind-count-differs",
  "no-card": "publish-pictures-kind-no-card",
  "empty-tile": "publish-pictures-kind-empty-tile",
  "versions-since": "publish-pictures-kind-versions-since",
  "text-differs": "publish-pictures-kind-text-differs",
  "text-missing": "publish-pictures-kind-text-missing",
  "not-on-page": "publish-pictures-kind-not-on-page",
  "lead-too-long": "publish-pictures-kind-lead-too-long",
};
export function findingWords(kind: string): string | null {
  return Object.hasOwn(KIND_WORDS, kind) ? KIND_WORDS[kind] : null;
}

/** Every card of a reading, in the list's order. */
export function cardsOf(reading: PicturesReading | null): PictureCard[] {
  return reading?.check?.lists.flatMap((list) => list.cards) ?? [];
}

/** The cards with a preview that Accept may put in place: named cards only (a picture no card names has nothing to accept). */
export function previewed(reading: PicturesReading | null): string[] {
  return cardsOf(reading)
    .filter((card) => card.card !== null && card.preview !== null)
    .map((card) => card.card as string);
}

/** A card's findings split into what makes it out of date and what only hints. */
export function split(card: PictureCard): {
  stale: PictureFinding[];
  hints: PictureFinding[];
} {
  return {
    stale: card.findings.filter((finding) => !HINTS.has(finding.kind)),
    hints: card.findings.filter((finding) => HINTS.has(finding.kind)),
  };
}

/** The cards whose words the page lacks or has otherwise, which Write the text would write. */
export function textToWrite(reading: PicturesReading | null): string[] {
  return cardsOf(reading)
    .filter(
      (card) =>
        card.card !== null &&
        (card.text?.state === "differs" || card.text?.state === "missing"),
    )
    .map((card) => card.card as string);
}

/** One line of the text under a picture, read for showing: a heading, a bullet with its bold lead, or any other line as it is. */
export type TextLine =
  | { kind: "heading"; words: string }
  | { kind: "bullet"; lead: string; rest: string }
  | { kind: "other"; words: string };

const HEADING = /^\[h3\](.*)\[\/h3\]$/;
const BULLET = /^\[\*\]\[b\](.*?)\[\/b\]\s*(.*)$/;
const LIST_TAG = /^\[\/?list\]$/;

/** The page's lines as the window shows them: list tags dropped, a heading and each bullet's bold lead taken out of their tags. */
export function readable(lines: string[]): TextLine[] {
  const shown: TextLine[] = [];
  for (const line of lines) {
    const heading = HEADING.exec(line);
    const bullet = BULLET.exec(line);
    if (LIST_TAG.test(line.trim())) continue;
    if (heading) shown.push({ kind: "heading", words: heading[1] });
    else if (bullet)
      shown.push({ kind: "bullet", lead: bullet[1], rest: bullet[2] });
    else shown.push({ kind: "other", words: line });
  }
  return shown;
}
