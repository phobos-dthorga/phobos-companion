/**
 * How much colour the window wears (0.126.0; the owner's colour round of 29 Nov 2026: "All three as sub-choices", Medium the
 * default). The amount is one attribute on the page's root, `data-colour`, and `app.css` draws everything from it: Gentle the band
 * and each page's colour as lines; Medium tinted backgrounds as well (`--tint` from 0 % to 14 %, the share the theme checks hold
 * words to); Bold stronger still. Kept in the window's own storage, as the theme is; storage missing or refused means Medium.
 */
export type ColourAmount = "gentle" | "medium" | "bold";

export const COLOUR_AMOUNTS: ColourAmount[] = ["gentle", "medium", "bold"];

export const DEFAULT_AMOUNT: ColourAmount = "medium";

/** Each amount's button words and what it draws, written out so the catalogue check can find them. */
export const AMOUNT_WORDS: Record<
  ColourAmount,
  { name: string; what: string }
> = {
  gentle: {
    name: "themes-amount-gentle",
    what: "themes-amount-gentle-what",
  },
  medium: {
    name: "themes-amount-medium",
    what: "themes-amount-medium-what",
  },
  bold: { name: "themes-amount-bold", what: "themes-amount-bold-what" },
};

const KEY = "companion.theme.colour-amount";

/** An amount from storage, or the default for anything else. */
export function amountFrom(text: string | null | undefined): ColourAmount {
  return COLOUR_AMOUNTS.find((amount) => amount === text) ?? DEFAULT_AMOUNT;
}

export function keptColourAmount(): ColourAmount {
  try {
    return amountFrom(localStorage.getItem(KEY));
  } catch {
    return DEFAULT_AMOUNT;
  }
}

/** Draws the window at this amount. */
export function applyColourAmount(
  amount: ColourAmount,
  target: HTMLElement = document.documentElement,
): void {
  target.dataset.colour = amount;
}

/** Uses an amount: drawn now, and kept for the next start. */
export function useColourAmount(amount: ColourAmount): void {
  applyColourAmount(amount);
  try {
    localStorage.setItem(KEY, amount);
  } catch {
    // Storage full or refused: the amount lasts until the window closes.
  }
}
