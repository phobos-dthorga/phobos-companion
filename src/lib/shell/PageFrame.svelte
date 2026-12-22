<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import type { PageName } from "../navigation/place";
  import { providePage } from "./thisPage.svelte";

  /**
   * One page of the window (phobos-rimworld's slice sp-s2.1): it tells everything inside which page it is in (`thisPage()`), and
   * takes the page **out of the document** while it is hidden. A hidden page is therefore in no picture, no search by words or id,
   * no reading by a screen reader, no key's way and no layout, whoever looks; nothing has to know that hidden pages exist. Its boxes
   * keep how far they were scrolled. `onholding` hears whether it holds unsaved work or a running job, so it is never let go.
   */
  let {
    page,
    game,
    shown = true,
    onholding,
    children,
  }: {
    page: PageName;
    game: string | null;
    shown?: boolean;
    onholding?: (holding: boolean) => void;
    children: Snippet;
  } = $props();

  const own = providePage({
    page: () => page,
    game: () => game,
    shown: () => shown,
  });
  const holding = $derived(own.holding());
  $effect(() => {
    const now = holding;
    untrack(() => onholding?.(now));
  });

  let slot: HTMLElement;
  let body: HTMLElement | null = null;
  let scrolled: { box: Element; top: number; left: number }[] = [];

  // Before the page's own effects, so on return its parts find themselves back in the document and can be measured.
  $effect.pre(() => {
    const show = shown;
    if (!body) return;
    if (!show && body.parentNode) {
      scrolled = [...body.querySelectorAll("*")]
        .filter((box) => box.scrollTop !== 0 || box.scrollLeft !== 0)
        .map((box) => ({ box, top: box.scrollTop, left: box.scrollLeft }));
      body.remove();
    } else if (show && !body.parentNode) {
      slot.append(body);
      for (const { box, top, left } of scrolled) {
        box.scrollTop = top;
        box.scrollLeft = left;
      }
      scrolled = [];
    }
  });

  /** A page that is hidden from the first starts out of the document. */
  function made(element: HTMLElement) {
    body = element;
    if (!shown) element.remove();
  }
</script>

<div bind:this={slot}>
  <div data-page={page} use:made>{@render children()}</div>
</div>
