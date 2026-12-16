/**
 * A picture of the window to share (the owner's request, 19 Nov 2026): the whole window since 0.68.0 (the bar, the page list, the
 * page and its details), the page's parts scrolled out of view included, drawn into a PNG by html-to-image.
 * A long page comes in parts, top to bottom (0.187.0).
 */

/** Room below the page in the picture, for text that draws a touch taller in a picture than on screen. */
const PICTURE_SPARE_PX = 48;

/** The picture's name: the game, the page, and when, in the owner's own time, so pictures sort by when they were taken. */
export function pictureName(game: string, page: string, when: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  const day = `${when.getFullYear()}-${two(when.getMonth() + 1)}-${two(when.getDate())}`;
  const time = `${two(when.getHours())}.${two(when.getMinutes())}.${two(when.getSeconds())}`;
  return [game, page, day, time].filter(Boolean).join(" ");
}

/** How sharp the picture is: the screen's own, but never past twice, so a long page stays a size a message can carry. */
export function pictureScale(devicePixelRatio: number): number {
  return Math.min(2, Math.max(1, devicePixelRatio || 1));
}

/** The mark a progress bar, a placeholder or a globe still drawing carries while it is on the page (0.24.0). */
export const LOADING_MARK = "[data-picture-wait]";

/** How many looks in a row must find the page loaded before the picture is taken, so a page reading in stages is not caught
 * between two of them. */
export const SETTLED_LOOKS = 2;

/** Whether the page is still loading, so a picture taken now would show its loading and not the page. */
export function stillLoading(page: {
  querySelector(selector: string): unknown;
}): boolean {
  return page.querySelector(LOADING_MARK) !== null;
}

/** Counts looks that found the page loaded; one that finds it loading starts the count again. */
export function settledLooks(previous: number, loading: boolean): number {
  return loading ? 0 : previous + 1;
}

/**
 * Hides the person's home folder in the page's text before a picture another person may see (0.100.0, a report): each time it
 * shows, written with either slash, becomes "~". Returns a function that puts the text back.
 */
export function hideHome(
  element: HTMLElement,
  home: string | null,
): () => void {
  if (!home) return () => {};
  const forms = [home, home.replaceAll("\\", "/")].map((form) =>
    form.toLowerCase(),
  );
  const changed: { node: Text; text: string }[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    let hidden = text;
    for (const form of forms) {
      let at = hidden.toLowerCase().indexOf(form);
      while (at >= 0) {
        hidden = `${hidden.slice(0, at)}~${hidden.slice(at + form.length)}`;
        at = hidden.toLowerCase().indexOf(form);
      }
    }
    if (hidden !== text) {
      changed.push({ node: node as Text, text });
      node.textContent = hidden;
    }
  }
  return () => {
    for (const { node, text } of changed) node.textContent = text;
  };
}

/** Leaves out of the picture anything marked as not belonging in it (a picture's own notice, say). */
export function belongsInPicture(node: Node): boolean {
  return !(node instanceof HTMLElement && node.dataset.noPicture !== undefined);
}

/**
 * Opens out every box inside the element that can scroll (a wide table, the Timeline's day grid), so the picture holds all of
 * it; returns a function that puts each back as it was.
 */
export function openScrollingBoxes(element: HTMLElement): () => void {
  const changed: { box: HTMLElement; overflow: string; maxHeight: string }[] =
    [];
  for (const box of element.querySelectorAll<HTMLElement>("*")) {
    const style = getComputedStyle(box);
    const scrolls = /(auto|scroll)/.test(
      style.overflow + style.overflowX + style.overflowY,
    );
    // Every scrolling box, overflowing or not: the picture copies each box's measured size, and text drawn into the picture can
    // measure a touch larger, so even a box that fits on screen would show scroll bars in the picture.
    if (!scrolls) continue;
    changed.push({
      box,
      overflow: box.style.overflow,
      maxHeight: box.style.maxHeight,
    });
    box.style.overflow = "visible";
    box.style.maxHeight = "none";
  }
  return () => {
    for (const { box, overflow, maxHeight } of changed) {
      box.style.overflow = overflow;
      box.style.maxHeight = maxHeight;
    }
  };
}

/**
 * Keeps each button's words on one line while the picture is taken (0.194.1); returns a function that puts each back. The picture
 * copies each button's measured width and draws its words without the page's own font, a touch wider, and a panel lets words
 * break anywhere, so a button's one word split in the picture: the owner's screen note of 17 Dec 2026 showed Build as "Buil" over
 * "d". Its words may now run a pixel past its edge in the picture instead.
 */
export function keepButtonWordsWhole(
  buttons: Iterable<{ style: { whiteSpace: string } }>,
): () => void {
  const changed: { button: { style: { whiteSpace: string } }; was: string }[] =
    [];
  for (const button of buttons) {
    changed.push({ button, was: button.style.whiteSpace });
    button.style.whiteSpace = "nowrap";
  }
  return () => {
    for (const { button, was } of changed) button.style.whiteSpace = was;
  };
}

/**
 * What the picture shows where one of the page's pictures cannot be read (0.69.1): a grey box crossed through, so a gap is seen
 * rather than the whole picture failing, as it did on the Picks page with "[object Event]". Drawn only into the saved picture.
 */
export const UNREADABLE_PICTURE =
  "data:image/svg+xml;base64," +
  btoa(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
      '<rect width="64" height="64" fill="#808080" fill-opacity="0.35"/>' +
      '<path d="M0 0L64 64M64 0L0 64" stroke="#808080" stroke-width="3"/></svg>',
  );

/** A failure as words: a picture that would not load reaches here as a bare event, which says nothing as text. */
export function problemText(problem: unknown, unreadable: string): string {
  if (typeof Event !== "undefined" && problem instanceof Event)
    return unreadable;
  return problem instanceof Error ? problem.message : String(problem);
}

/** A picture's part is about as tall as it is wide, at least this many pixels of the page (0.187.0). */
export const PART_MIN_PX = 900;

/** The tallest or widest canvas a picture is drawn on: html-to-image's own limit, past which it shrinks the whole picture. */
export const CANVAS_LIMIT_PX = 16384;

/** The most parts one picture is cut into, so a runaway page cannot fill the disk. */
export const MAX_PARTS = 40;

/** One part of a picture: where it starts down the page and how tall it is, in the page's own pixels. */
export type Slice = { top: number; height: number };

/**
 * Where a picture of a page `height` tall and `width` wide is cut (0.187.0; the owner, 15 Dec 2026: one picture of the Mods page
 * was 16,123 pixels tall, unreadable once anything fitted it to a window). Each part is about as tall as the page is wide, or
 * PART_MIN_PX where that is more: between two-thirds and half as much again of that, the parts as even as they can be so the last
 * is no sliver, none past the canvas limit, and never more than MAX_PARTS; a page short enough is one part, as before.
 */
export function pictureSlices(
  height: number,
  width: number,
  scale: number,
): Slice[] {
  const whole = Math.max(1, Math.ceil(height));
  const most = Math.floor(CANVAS_LIMIT_PX / Math.max(1, scale));
  const target = Math.max(PART_MIN_PX, Math.min(Math.ceil(width), most));
  const count = Math.min(
    MAX_PARTS,
    Math.max(1, Math.round(whole / target), Math.ceil(whole / most)),
  );
  const each = Math.ceil(whole / count);
  const slices: Slice[] = [];
  for (let top = 0; top < whole; top += each)
    slices.push({ top, height: Math.min(each, whole - top) });
  return slices;
}

/** How sharp the parts are: the screen's own, but lowered where a part would pass the canvas limit (a page wider than tall). */
export function partScale(
  scale: number,
  width: number,
  tallest: number,
): number {
  const widest = Math.max(width, tallest, 1);
  return Math.min(scale, CANVAS_LIMIT_PX / widest);
}

/** The parts sent as one body, with their byte sizes for the `x-picture-parts` header (0.187.0); the host splits them again. */
export function joinParts(parts: Uint8Array[]): {
  body: Uint8Array;
  sizes: string;
} {
  const body = new Uint8Array(
    parts.reduce((sum, part) => sum + part.length, 0),
  );
  let at = 0;
  for (const part of parts) {
    body.set(part, at);
    at += part.length;
  }
  return { body, sizes: parts.map((part) => part.length).join(",") };
}

/** Loads the page's drawing as an image, as html-to-image does, decoded and a frame later so it is whole when drawn. */
function loadDrawing(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const ready = () => requestAnimationFrame(() => resolve(image));
    image.onload = () => void image.decode().then(ready, ready);
    image.onerror = reject;
    image.decoding = "async";
    image.src = url;
  });
}

/** One part of the drawing as PNG bytes, on the page's own background. */
async function drawPart(
  image: HTMLImageElement,
  slice: Slice,
  width: number,
  scale: number,
  background: string,
): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(slice.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("the page could not be drawn");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    image,
    0,
    slice.top,
    width,
    slice.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  const blob = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, "image/png"),
  );
  if (!blob) throw new Error("the page could not be drawn");
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Draws an element whole, scrolled parts included, as PNG bytes: one picture, or a long page's parts top to bottom (0.187.0).
 * The page is drawn once, as html-to-image's SVG, and each part is cut from that drawing at full sharpness: before, html-to-image
 * shrank a page past 16,384 pixels whole to fit its one canvas.
 */
export async function capture(element: HTMLElement): Promise<Uint8Array[]> {
  const { toSvg } = await import("html-to-image");
  const background = getComputedStyle(document.body).backgroundColor;
  const putBoxesBack = openScrollingBoxes(element);
  const putButtonsBack = keepButtonWordsWhole(
    element.querySelectorAll<HTMLElement>("button"),
  );
  const putBack = () => {
    putButtonsBack();
    putBoxesBack();
  };
  const width = element.scrollWidth;
  const height = element.scrollHeight + PICTURE_SPARE_PX;
  let drawing: string;
  try {
    drawing = await toSvg(element, {
      backgroundColor: background,
      width,
      height,
      skipFonts: true,
      // One picture that cannot be read leaves a crossed box, never a failed picture of the whole page.
      imagePlaceholder: UNREADABLE_PICTURE,
      onImageErrorHandler: () => undefined,
      filter: belongsInPicture,
      style: { margin: "0", maxHeight: "none", overflow: "visible" },
    });
  } finally {
    putBack();
  }
  const image = await loadDrawing(drawing);
  const slices = pictureSlices(
    height,
    width,
    pictureScale(window.devicePixelRatio),
  );
  const tallest = Math.max(...slices.map((slice) => slice.height));
  const scale = partScale(
    pictureScale(window.devicePixelRatio),
    width,
    tallest,
  );
  const parts: Uint8Array[] = [];
  for (const slice of slices)
    parts.push(await drawPart(image, slice, width, scale, background));
  return parts;
}

/** Puts the picture on the clipboard, ready to paste; false when the window refuses. Only a picture in one part is copied. */
export async function copyPicture(bytes: Uint8Array): Promise<boolean> {
  try {
    const blob = new Blob([new Uint8Array(bytes)], { type: "image/png" });
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    return false;
  }
}
