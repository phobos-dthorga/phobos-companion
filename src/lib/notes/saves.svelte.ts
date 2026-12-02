/** Home reads the screen notes again whenever one is saved; this counts saves so it can tell. */
export const noteSaves = $state({ count: 0 });

/** The part of a page the person wants to ask a session about, its name in words, and the question it starts with. */
export interface AskedAbout {
  part: HTMLElement;
  name: string;
  question: string;
}

let about = $state.raw<AskedAbout | null>(null);

/** A part's own Ask a session button hands the part over here; the bar's note button, one for the whole window, takes it. */
export function askAbout(asked: AskedAbout): void {
  about = asked;
}

/** The part asked about and not yet taken, or null. */
export function askedAbout(): AskedAbout | null {
  return about;
}

/** The note button has it. */
export function taken(): void {
  about = null;
}
