import type { Attachment } from "svelte/attachments";

/**
 * A text a page's own editor holds (0.225.0; phobos-rimworld's CG33 to CG35). A page declares its editor once, on the element that
 * holds it, and then Something's off, Ask a session and Ask the AI carry what is being edited, not only what it looks like:
 *
 *     <div {@attach edits(() => ({ name, text, unsaved, repository, files, propose }))}>
 *
 * `files` are the files that hold it, which the owner may let a session change; `propose` takes a whole new text to show beside this
 * one. Leave either out where the page has none.
 */
export type Editing = {
  /** What it is, in words: "The Workshop page of Base". */
  name: string;
  text: string;
  unsaved: boolean;
  repository: string;
  files: string[];
  propose?: (proposal: { text: string; why: string; from: string }) => void;
};

/** The most characters of it that go with a note or a question; the host refuses more. */
export const SOURCE_MAX = 10_000;

/** What the host takes of it. */
export type SentEditing = {
  name: string;
  source: string;
  unsaved: boolean;
  cut: boolean;
};

const declared = new Map<HTMLElement, () => Editing | null>();

/** Declares the editor in this element, for as long as it is on a page. */
export function edits(read: () => Editing | null): Attachment<HTMLElement> {
  return (element) => {
    declared.set(element, read);
    return () => {
      declared.delete(element);
    };
  };
}

/** The editor in the part asked about, or around it, on the page in front; null where there is none. */
export function editedIn(part: HTMLElement): Editing | null {
  for (const [element, read] of declared) {
    if (!part.contains(element) && !element.contains(part)) continue;
    if (!element.checkVisibility()) continue;
    const editing = read();
    if (editing) return editing;
  }
  return null;
}

/** The text as it is sent: whole, or cut short and saying so. */
export function sentEditing(editing: Editing): SentEditing {
  const letters = Array.from(editing.text);
  const cut = letters.length > SOURCE_MAX;
  return {
    name: editing.name,
    source: cut ? letters.slice(0, SOURCE_MAX).join("") : editing.text,
    unsaved: editing.unsaved,
    cut,
  };
}
