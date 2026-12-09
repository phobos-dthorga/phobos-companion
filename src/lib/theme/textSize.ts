/**
 * How big the words are (0.168.0; later.md's T8, the owner's "Agreed" of 9 Dec 2026): 100 to 200 %, in five round steps, beside
 * How much colour. The size is the page root's font size, so every size written in rem grows with it: words, and the room
 * around them. A control's least height stays 44 px, so controls never shrink. Charts and diagrams, which draw their own words,
 * read the same scale as they draw. Kept in the window's own storage, as the colour amount is; storage missing or refused means
 * 100 %.
 */
export type TextSize = 100 | 125 | 150 | 175 | 200;

export const TEXT_SIZES: TextSize[] = [100, 125, 150, 175, 200];

export const DEFAULT_SIZE: TextSize = 100;

const KEY = "companion.theme.text-size";

/** A size from storage, or the default for anything else. */
export function sizeFrom(text: string | null | undefined): TextSize {
  return TEXT_SIZES.find((size) => String(size) === text) ?? DEFAULT_SIZE;
}

export function keptTextSize(): TextSize {
  try {
    return sizeFrom(localStorage.getItem(KEY));
  } catch {
    return DEFAULT_SIZE;
  }
}

/** Draws the window's words at this size. */
export function applyTextSize(
  size: TextSize,
  target: HTMLElement = document.documentElement,
): void {
  target.style.fontSize = size === DEFAULT_SIZE ? "" : `${size}%`;
  target.dataset.textSize = String(size);
}

/** Uses a size: drawn now, and kept for the next start. */
export function useTextSize(size: TextSize): void {
  applyTextSize(size);
  try {
    localStorage.setItem(KEY, String(size));
  } catch {
    // Storage full or refused: the size lasts until the window closes.
  }
}

/** The size in use as a multiple of 1, for what draws its own words (charts, diagrams); 1 where there is no page. */
export function textScale(
  target: HTMLElement | undefined = globalThis.document?.documentElement,
): number {
  return sizeFrom(target?.dataset.textSize) / 100;
}

/** A pixel size of words, at the size in use. */
export function scaledPx(px: number, scale: number = textScale()): number {
  return Math.round(px * scale);
}
