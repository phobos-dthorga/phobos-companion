import { getContext, setContext, untrack } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import { together } from "./limits";

/**
 * What is missing from the answers on a page, gathered from its parts so the page says it once, above them all, rather than each
 * part for itself (0.228.0). The page calls `gatherLimits` and shows `all` with `LimitsNote`; it and every part inside it that shows
 * an answer about how code connects calls `tellLimits`. Both are called while a component is being made, as any Svelte context.
 */
type Board = SvelteMap<object, readonly string[]>;

const KEY = Symbol("limits");

export function gatherLimits(): { readonly all: string[] } {
  const board: Board = new SvelteMap();
  setContext(KEY, board);
  const all = $derived(together(board.values()));
  return {
    get all() {
      return all;
    },
  };
}

/** Says what is missing from this part's answers, for as long as the part is there. */
export function tellLimits(
  read: () => Iterable<readonly string[] | undefined>,
): void {
  const board = getContext<Board | undefined>(KEY);
  if (!board) return;
  const part = {};
  $effect(() => {
    const limits = together(read());
    untrack(() => board.set(part, limits));
    return () => {
      board.delete(part);
    };
  });
}
