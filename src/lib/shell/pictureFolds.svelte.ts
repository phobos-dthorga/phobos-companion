/**
 * The large picture a page opens on (0.245.0; the owner's answer of 31 Dec 2026 to the card `cw-pages-fold`: "Let the user decide in
 * settings, maybe?"): the clutch on Changes and the chart on the Timeline. Settings, Look and keys, says how each starts, and a button on
 * the page folds it or opens it at any time. Kept in the window's own storage, as the text size is; storage missing or refused means
 * open, as before.
 */
export type PictureStart = "open" | "folded" | "as-left";

/** The pages that open on one. */
export type PicturePage = "changes" | "timeline";

export const PICTURE_STARTS: PictureStart[] = ["open", "folded", "as-left"];

/** Each choice's button words, written out so the catalogue check can find them. */
export const PICTURE_START_WORDS: Record<PictureStart, string> = {
  open: "large-picture-start-open",
  folded: "large-picture-start-folded",
  "as-left": "large-picture-start-as-left",
};

const START = "companion.large-picture.start";
const LEFT = "companion.large-picture.folded.";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage full or refused: the choice lasts until the window closes.
  }
}

const startFrom = (text: string | null): PictureStart =>
  PICTURE_STARTS.find((one) => one === text) ?? "open";

const pictures = $state<{
  start: PictureStart;
  /** What a press on a page last did, until that page is opened afresh. */
  pressed: Partial<Record<PicturePage, boolean>>;
}>({ start: startFrom(read(START)), pressed: {} });

export function pictureStart(): PictureStart {
  return pictures.start;
}

/** A choice in Settings holds for a page kept in memory too, so what was pressed there is let go. */
export function choosePictureStart(start: PictureStart): void {
  pictures.start = start;
  pictures.pressed = {};
  write(START, start);
}

export function isFolded(page: PicturePage): boolean {
  if (pictures.start === "as-left")
    return pictures.pressed[page] ?? read(LEFT + page) === "yes";
  return pictures.pressed[page] ?? pictures.start === "folded";
}

export function foldPicture(page: PicturePage, folded: boolean): void {
  pictures.pressed[page] = folded;
  write(LEFT + page, folded ? "yes" : "no");
}

/** A page opened afresh starts as Settings says. */
export function pictureOpened(page: PicturePage): void {
  delete pictures.pressed[page];
}
