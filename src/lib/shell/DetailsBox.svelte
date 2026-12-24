<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "../i18n/runtime";

  /**
   * What the panel on the right holds (0.218.0; phobos-rimworld's slice cg-s3, the owner's card of 23 Dec 2026: "Stays in view").
   * Beside the page it stays in view as the page scrolls, is never taller than the window, and scrolls by itself, so a long
   * history in it no longer makes a short page long. Under the page, in a narrow window or at big text, it is as tall as it is.
   */
  let { children }: { children: Snippet } = $props();

  let box = $state<HTMLElement>();
  let inside = $state<HTMLElement>();
  /** There is more than shows, so the box takes the keyboard's focus; a box that shows all of it is no stop on the way. */
  let more = $state(false);

  $effect(() => {
    const [outer, inner] = [box, inside];
    if (!outer || !inner) return;
    const sizes = new ResizeObserver(() => {
      more = outer.scrollHeight > outer.clientHeight + 1;
    });
    sizes.observe(outer);
    sizes.observe(inner);
    return () => sizes.disconnect();
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (more than shows is scrolled with the keys) -->
<div
  bind:this={box}
  class="details"
  role={more ? "group" : undefined}
  aria-label={more ? t("details-box") : undefined}
  tabindex={more ? 0 : undefined}
>
  <div bind:this={inside}>{@render children()}</div>
</div>

<style>
  .details {
    position: sticky;
    top: 0;
    box-sizing: border-box;
    max-height: 100vh;
    padding: 24px 20px;
    overflow-y: auto;
    overflow-wrap: break-word;
  }

  .details:focus-visible {
    outline-offset: -3px;
  }

  /* A picture holds all of it, wherever the page was scrolled. */
  :global([data-opened-out]) .details {
    position: static;
  }

  @container window (max-width: 60rem) {
    .details {
      position: static;
      max-height: none;
      overflow-y: visible;
    }
  }
</style>
