<script lang="ts">
  import type { PictureProps } from "./types";
  import { openWing } from "./wing";
  import { foldedWing, raisedStrip } from "./wingFolded";
  import WingFolded from "./WingFolded.svelte";
  import { haloed } from "./WingGlass.svelte";
  import WingOpen from "./WingOpen.svelte";

  /**
   * A change as a dragon's stained-glass wing (0.239.0; the owner's pick of a mock-up, 30 Dec 2026): a folder is the skin between two
   * bones, a file a strip of glass, a place changed a pane in it, brighter the more lines it gained; what was removed is broken out of
   * its pane. Folded, the wing is closed over the code and the file shown slides out of it. What is pressed and what is lit lie in a layer
   * of their own, so a strip lights up under the pointer without the glass being painted again.
   */
  let {
    model,
    groupNames,
    groupFacts,
    width,
    height,
    folded,
    chosen,
    over,
    onopen,
    onover,
  }: PictureProps = $props();

  /**
   * What the drawing is worked out from, each on its own: the parent hands every prop over anew as the pointer moves, and the wing is
   * only worked out again when one of these is really another.
   */
  const change = $derived(model);
  const names = $derived(groupNames);
  const wide = $derived(width);
  const tall = $derived(height);
  const shut = $derived(folded);
  const open = $derived(shut ? null : openWing(change, names, wide, tall));
  const shown = $derived(chosen);
  const closed = $derived(shut ? foldedWing(change, wide, tall, shown) : null);
  const raised = $derived(closed ? raisedStrip(closed, shown) : null);
  const strips = $derived((open ?? closed)?.strips ?? []);
  const lit = $derived(
    over === null || over === raised?.file.path
      ? null
      : strips.find((strip) => strip.file.path === over)?.hit,
  );

  const fileAt = (event: Event) => {
    const piece = (event.target as Element).closest("[data-file]");
    return piece ? model.files[Number(piece.getAttribute("data-file"))] : null;
  };
  const press = (event: Event) => {
    const file = fileAt(event);
    if (file) onopen(file.index);
  };
</script>

<div class="wing">
  {#if open}
    <WingOpen wing={open} facts={groupFacts} />
  {:else if closed}
    <WingFolded wing={closed} {raised} />
  {/if}

  <!-- The list beside it is its equal for the keyboard and for reading aloud. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <svg
    class="touch"
    viewBox={`0 0 ${width} ${height}`}
    onclick={press}
    onpointerover={(event) => onover(fileAt(event)?.path ?? null)}
    onpointerleave={() => onover(null)}
  >
    {#each strips as strip (strip.file.index)}
      {#if strip.file.index !== raised?.file.index}
        <path class="hit" data-file={strip.file.index} d={strip.hit} />
      {/if}
    {/each}
    {#if raised}
      <path class="hit" data-file={raised.file.index} d={raised.hit} />
    {/if}
    {#if lit}{@render haloed(lit, true)}{/if}
  </svg>
</div>

<style>
  /* The dragon's and the glass's own colours, each worked out from a role of the theme, so a chosen theme colours them too. */
  .wing {
    --tail: var(--colour-band-3, var(--colour-series-1));
    --teal: var(--colour-band-2, var(--colour-observed));
    --green: var(--colour-band-1, var(--colour-series-3));
    --leaf: var(--colour-success);
    --amber: var(--colour-accent);
    --hide: oklch(from var(--colour-risk) 0.53 0.155 calc(h - 2));
    --hide-deep: oklch(from var(--colour-risk) 0.29 0.085 h);
    --hide-light: oklch(from var(--colour-risk) 0.74 0.13 calc(h + 12));
    --cream: oklch(from var(--colour-accent) 0.92 0.05 h);
    --night: var(--colour-canvas);
    --lead: oklch(from var(--night) calc(l - 0.055) calc(c * 0.8) h);
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }
  .wing :global(svg) {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .touch {
    will-change: transform;
  }
  .hit {
    fill: transparent;
    cursor: pointer;
    pointer-events: all;
  }
</style>
