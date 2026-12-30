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

/** What a picture shows in place of a value the person asked to see (`data-secret`): a password read off the screen is one thing,
 * and one in a picture that may be sent is another. */
export const SECRET_IN_PICTURE = "•••";

/** Covers every such value while a picture is drawn (0.220.0); returns a function that puts each back. */
export function hideSecrets(element: ParentNode): () => void {
  // The very nodes go back, not only their words: the page still holds them, and changes them when the value is hidden again.
  const shown = [...element.querySelectorAll<HTMLElement>("[data-secret]")].map(
    (one) => ({ one, held: [...one.childNodes] }),
  );
  for (const { one } of shown) one.replaceChildren(SECRET_IN_PICTURE);
  return () => {
    for (const { one, held } of shown) one.replaceChildren(...held);
  };
}

/** Leaves out of the picture anything marked as not belonging in it (a picture's own notice, say). */
export function belongsInPicture(node: Node): boolean {
  return !(node instanceof HTMLElement && node.dataset.noPicture !== undefined);
}

/**
 * Opens out every box inside the element that can scroll (a wide table, the Timeline's day grid), so the picture holds all of
 * it; returns a function that puts each back as it was. The element is marked meanwhile, for a box held by more than its own
 * height: the details beside the page let theirs go under `[data-opened-out]` (App.svelte, DetailsBox).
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
  element.dataset.openedOut = "";
  return () => {
    delete element.dataset.openedOut;
    for (const { box, overflow, maxHeight } of changed) {
      box.style.overflow = overflow;
      box.style.maxHeight = maxHeight;
    }
  };
}

/** Whether some of these lines of words sit wholly below others: the words run over more than one line. */
export function onSeveralLines(
  lines: Iterable<{ top: number; bottom: number }>,
): boolean {
  let highestBottom = Infinity;
  let lowestTop = -Infinity;
  for (const { top, bottom } of lines) {
    highestBottom = Math.min(highestBottom, bottom);
    lowestTop = Math.max(lowestTop, top);
  }
  return lowestTop >= highestBottom - 1;
}

/**
 * Whether any block of words in a button runs over more than one line on screen. Each block is looked at alone, so a button with
 * a name above a short line of words, each whole, counts as not wrapping.
 */
export function wordsWrap(button: HTMLElement): boolean {
  const blocks = new Map<Element, DOMRect[]>();
  const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) continue;
    let block = node.parentElement ?? button;
    while (
      block !== button &&
      block.parentElement &&
      getComputedStyle(block).display === "inline"
    )
      block = block.parentElement;
    range.selectNodeContents(node);
    const lines = blocks.get(block) ?? [];
    lines.push(...range.getClientRects());
    blocks.set(block, lines);
  }
  return [...blocks.values()].some(onSeveralLines);
}

/**
 * Keeps each button's words on one line while the picture is taken (0.194.1), and since 0.234.1 every other line of words that is
 * whole on screen (`oneLiners`); returns a function that puts each back. The picture
 * copies each button's measured width and draws its words without the page's own font, a touch wider, and a panel lets words
 * break anywhere, so a button's one word split in the picture: the owner's screen note of 17 Dec 2026 showed Build as "Buil" over
 * "d". Its words may now run a pixel past its edge in the picture instead.
 *
 * A button whose words wrap on screen is left to wrap (0.215.1): held to one line, a changelog entry in the Follow along panel ran
 * far past the panel and made the whole picture wider than the window.
 */
export function keepWordsWhole<B extends { style: { whiteSpace: string } }>(
  buttons: Iterable<B>,
  wraps: (button: B) => boolean,
): () => void {
  const changed: { button: B; was: string }[] = [];
  // All are looked at before any is changed: one button's change can move the words of the next.
  for (const button of [...buttons].filter((one) => !wraps(one))) {
    changed.push({ button, was: button.style.whiteSpace });
    button.style.whiteSpace = "nowrap";
  }
  return () => {
    for (const { button, was } of changed) button.style.whiteSpace = was;
  };
}

/**
 * The boxes with words of their own that a picture could break where the screen does not: a tag in a round border said "3" over
 * "ready" (0.234.1). Words inside a sentence go with their sentence, and words that keep their own spaces are left as they are.
 */
export function oneLiners(element: HTMLElement): HTMLElement[] {
  return [...element.querySelectorAll<HTMLElement>("*")].filter((one) => {
    if (!(one instanceof HTMLElement)) return false;
    if (one instanceof HTMLButtonElement) return true;
    const words = [...one.childNodes].some(
      (node) => node instanceof Text && node.data.trim() !== "",
    );
    if (!words) return false;
    const style = getComputedStyle(one);
    return style.display !== "inline" && style.whiteSpace === "normal";
  });
}

/** What a stylesheet can say about how a drawing's shapes and words look; html-to-image copies none of it. */
export const SHAPE_LOOKS = [
  "display",
  "visibility",
  "opacity",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "paint-order",
  "vector-effect",
  "stop-color",
  "stop-opacity",
  "transform",
  "transform-box",
  "transform-origin",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "font-variant-numeric",
  "letter-spacing",
  "text-anchor",
  "dominant-baseline",
];

/** The part of an element's own style this file reads and writes, so its rules are tested without a page. */
type OwnStyle = Pick<
  CSSStyleDeclaration,
  "getPropertyValue" | "getPropertyPriority" | "setProperty" | "removeProperty"
>;

/**
 * Writes onto each shape of a drawing the looks the page's styles give it, while the picture is taken (0.234.1); returns a function
 * that puts each back. html-to-image copies an SVG whole but not how the styles paint what is inside it, and a shape told no colour
 * is black: every scale on Designs, the meters at the foot of the window and the connection drawings came out so.
 */
export function paintShapes<S extends { style: OwnStyle }>(
  shapes: Iterable<S>,
  looks: (shape: S) => Pick<CSSStyleDeclaration, "getPropertyValue">,
): () => void {
  // All are read before any is written, so the page is laid out once and not once for each shape.
  const painted = [...shapes].map((shape) => {
    const seen = looks(shape);
    return {
      shape,
      looks: SHAPE_LOOKS.map((name) => ({
        name,
        value: seen.getPropertyValue(name),
        was: shape.style.getPropertyValue(name),
        priority: shape.style.getPropertyPriority(name),
      })),
    };
  });
  for (const { shape, looks } of painted)
    for (const { name, value } of looks)
      if (value) shape.style.setProperty(name, value);
  return () => {
    for (const { shape, looks } of painted)
      for (const { name, was, priority } of looks)
        if (was) shape.style.setProperty(name, was, priority);
        else shape.style.removeProperty(name);
  };
}

/**
 * Keeps an empty box's hint in the hint's own colour while the picture is taken (0.234.1); returns a function that puts each back.
 * The picture copies the box's colour for typed words, which wins over the hint's, so "Filter" read as if it had been typed.
 */
export function keepHintsFaint(element: HTMLElement): () => void {
  const changed = [
    ...element.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input:placeholder-shown, textarea:placeholder-shown",
    ),
  ].map((box) => ({
    box,
    was: box.style.webkitTextFillColor,
    hint: getComputedStyle(box, "::placeholder").color,
  }));
  for (const { box, hint } of changed) box.style.webkitTextFillColor = hint;
  return () => {
    for (const { box, was } of changed) box.style.webkitTextFillColor = was;
  };
}

/** Every shape inside the element's drawings; a drawing's own outer element is copied with its looks already. */
function shapesIn(element: HTMLElement): SVGElement[] {
  return [...element.querySelectorAll("svg *")].filter(
    (one): one is SVGElement => one instanceof SVGElement,
  );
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

/** A rectangle in the window's own pixels (CSS pixels, before the screen's sharpness). */
export type Box = { left: number; top: number; width: number; height: number };

/** Where two boxes overlap, or null where they don't. */
export function overlap(a: Box, b: Box): Box | null {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.left + a.width, b.left + b.width);
  const bottom = Math.min(a.top + a.height, b.top + b.height);
  if (right <= left || bottom <= top) return null;
  return { left, top, width: right - left, height: bottom - top };
}

/** The part of a box the person can see: inside the window and every box around it that cuts off what overflows. */
export function visiblePart(box: Box, clips: Box[]): Box | null {
  let seen: Box | null = box;
  for (const clip of clips) {
    if (!seen) return null;
    seen = overlap(seen, clip);
  }
  return seen;
}

/**
 * A plugin's page in the picture (0.194.2; the owner's screen note of 17 Dec 2026, where the bench came out blank): the page sits
 * in a locked frame html-to-image cannot read, so its place is taken from the engine's own picture of the window. `from` is the
 * frame's visible part on screen, in the window's pixels; `to` is where that part goes in the drawing; `whole` is the frame's whole
 * place in the drawing, crossed through wherever the window's picture does not reach.
 */
export type FramePaste = { from: Box | null; to: Box | null; whole: Box };

/** Where a frame's visible part goes, from where the frame is on screen and where it is in the drawing. */
export function framePaste(
  onScreen: Box,
  visible: Box | null,
  inDrawing: { left: number; top: number },
): FramePaste {
  const whole = {
    ...inDrawing,
    width: onScreen.width,
    height: onScreen.height,
  };
  if (!visible) return { from: null, to: null, whole };
  return {
    from: visible,
    to: {
      left: inDrawing.left + visible.left - onScreen.left,
      top: inDrawing.top + visible.top - onScreen.top,
      width: visible.width,
      height: visible.height,
    },
    whole,
  };
}

/** How many of the window picture's pixels make one of the window's own: the screen's sharpness, as the engine drew it. */
export function viewRatio(pictureWidth: number, windowWidth: number): number {
  return windowWidth > 0 && pictureWidth > 0 ? pictureWidth / windowWidth : 1;
}

/** The engine's picture of the window as it shows (`picture_of_view`), or null where it cannot be had. */
export type ViewPicture = () => Promise<Uint8Array | null>;

function boxOf(rect: DOMRect): Box {
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

/** The boxes around an element that cut off what overflows them, and the window itself. */
function clipsAround(element: HTMLElement): Box[] {
  const clips: Box[] = [
    { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight },
  ];
  for (let box = element.parentElement; box; box = box.parentElement) {
    const style = getComputedStyle(box);
    if (/(auto|scroll|hidden|clip)/.test(style.overflowX + style.overflowY))
      clips.push(boxOf(box.getBoundingClientRect()));
  }
  return clips;
}

/** Scrolls each frame wholly into view where it is not and fits, and returns a function that scrolls everything back. */
async function bringIntoView(frames: HTMLElement[]): Promise<() => void> {
  const scrolled = new Map<Element, { top: number; left: number }>();
  for (const frame of frames) {
    const box = boxOf(frame.getBoundingClientRect());
    const seen = visiblePart(box, clipsAround(frame));
    const whole =
      seen !== null && seen.width >= box.width && seen.height >= box.height;
    if (whole) continue;
    for (let at = frame.parentElement; at; at = at.parentElement)
      if (!scrolled.has(at))
        scrolled.set(at, { top: at.scrollTop, left: at.scrollLeft });
    frame.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  if (scrolled.size > 0)
    await new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done)),
    );
  return () => {
    for (const [box, { top, left }] of scrolled) {
      box.scrollTop = top;
      box.scrollLeft = left;
    }
  };
}

/** The engine's picture of the window, and where each frame is in it, taken before the page is opened out for the drawing. */
async function frameShots(
  frames: HTMLElement[],
  view: ViewPicture,
): Promise<{
  image: HTMLImageElement;
  ratio: number;
  seen: (Box | null)[];
  onScreen: Box[];
} | null> {
  const scrollBack = await bringIntoView(frames);
  try {
    const onScreen = frames.map((frame) =>
      boxOf(frame.getBoundingClientRect()),
    );
    const seen = frames.map((frame, at) =>
      visiblePart(onScreen[at], clipsAround(frame)),
    );
    const windowWidth = window.innerWidth;
    const bytes = await view().catch(() => null);
    if (!bytes || bytes.length === 0) return null;
    const url = URL.createObjectURL(
      new Blob([new Uint8Array(bytes)], { type: "image/png" }),
    );
    try {
      const image = await loadDrawing(url);
      return {
        image,
        ratio: viewRatio(image.naturalWidth, windowWidth),
        seen,
        onScreen,
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  } finally {
    scrollBack();
  }
}

/** Lays each frame's part of the window's picture into a part of the drawing, crossing through what it does not reach. */
function pasteFrames(
  context: CanvasRenderingContext2D,
  pastes: FramePaste[],
  view: { image: HTMLImageElement; ratio: number } | null,
  slice: Slice,
  scale: number,
) {
  for (const paste of pastes) {
    const at = (box: Box) =>
      [
        box.left * scale,
        (box.top - slice.top) * scale,
        box.width * scale,
        box.height * scale,
      ] as const;
    const [x, y, w, h] = at(paste.whole);
    context.save();
    context.fillStyle = "rgba(128, 128, 128, 0.35)";
    context.fillRect(x, y, w, h);
    context.strokeStyle = "#808080";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + w, y + h);
    context.moveTo(x + w, y);
    context.lineTo(x, y + h);
    context.stroke();
    context.restore();
    if (!view || !paste.from || !paste.to) continue;
    const k = view.ratio;
    context.drawImage(
      view.image,
      paste.from.left * k,
      paste.from.top * k,
      paste.from.width * k,
      paste.from.height * k,
      ...at(paste.to),
    );
  }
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
  pastes: FramePaste[] = [],
  view: { image: HTMLImageElement; ratio: number } | null = null,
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
  pasteFrames(context, pastes, view, slice, scale);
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
 *
 * A plugin's page in a frame (0.194.2) is taken from `view`, the engine's picture of the window as it shows, before the page is
 * opened out, and laid in at the frame's place; without `view`, or where the window's picture does not reach, the frame's place is
 * crossed through, so a gap is seen rather than a blank that looks like an empty page.
 */
export async function capture(
  element: HTMLElement,
  view: ViewPicture | null = null,
): Promise<Uint8Array[]> {
  const { toSvg } = await import("html-to-image");
  const background = getComputedStyle(document.body).backgroundColor;
  const frames = [...element.querySelectorAll<HTMLElement>("iframe")];
  const shots =
    frames.length > 0 && view ? await frameShots(frames, view) : null;
  const putSecretsBack = hideSecrets(element);
  const putBoxesBack = openScrollingBoxes(element);
  const putWordsBack = keepWordsWhole(oneLiners(element), wordsWrap);
  const putShapesBack = paintShapes(shapesIn(element), (shape) =>
    getComputedStyle(shape),
  );
  const putHintsBack = keepHintsFaint(element);
  const putBack = () => {
    putHintsBack();
    putShapesBack();
    putWordsBack();
    putBoxesBack();
    putSecretsBack();
  };
  const width = element.scrollWidth;
  const height = element.scrollHeight + PICTURE_SPARE_PX;
  let pastes: FramePaste[] = [];
  let drawing: string;
  try {
    // Where each frame lands in the drawing, measured with the page opened out as it is drawn.
    const outer = element.getBoundingClientRect();
    pastes = frames.map((frame, at) => {
      const box = boxOf(frame.getBoundingClientRect());
      const inDrawing = {
        left: box.left - outer.left + element.scrollLeft,
        top: box.top - outer.top + element.scrollTop,
      };
      const onScreen = shots?.onScreen[at] ?? box;
      return framePaste(
        { ...onScreen, width: box.width, height: box.height },
        shots?.seen[at] ?? null,
        inDrawing,
      );
    });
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
    parts.push(
      await drawPart(image, slice, width, scale, background, pastes, shots),
    );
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
