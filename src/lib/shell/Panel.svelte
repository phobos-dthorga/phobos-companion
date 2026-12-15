<script lang="ts">
  import type { Snippet } from "svelte";

  /**
   * A panel: the one frame every page's panels share (0.189.0; app.css `.panel`). It gives the section its heading and opening
   * words, so a new panel writes only what is its own. A panel that already has its own markup may put `class="panel"` on its
   * section instead; neither draws a frame of its own.
   */
  let {
    id,
    title,
    lead = null,
    children,
  }: {
    /** The section's id, which `reveal` and a place's `panel` focus key look for. */
    id: string;
    title: string;
    /** The panel's opening words, if it has any. */
    lead?: string | null;
    children: Snippet;
  } = $props();
</script>

<section {id} class="panel" aria-labelledby={`${id}-title`}>
  <h2 id={`${id}-title`}>{title}</h2>
  {#if lead}<p class="small">{lead}</p>{/if}
  {@render children()}
</section>
