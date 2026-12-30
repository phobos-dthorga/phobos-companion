<script lang="ts">
  import { drawEgg } from "./clutchEgg";
  import ClutchEgg from "./ClutchEgg.svelte";
  import type { Look } from "./clutchLooks";

  /** A section's mark (0.241.0): a small shell all in its look, for the key and for the headings, so the two are read together. */
  let {
    section = "",
    look = { pattern: "plain", colour: "stone" },
    hatching = false,
  }: { section?: string; look?: Look; hatching?: boolean } = $props();

  const id = $props.id();
  const egg = $derived(
    drawEgg({
      version: section,
      sections: [section],
      looks: new Map([[section, look]]),
      height: 34,
      rows: 3.4,
      hatching,
    }),
  );
</script>

<svg
  class="mark"
  viewBox={`-1 -1 ${egg.width + 2} ${egg.height + 2}`}
  aria-hidden="true"
>
  <ClutchEgg {egg} {id} />
</svg>

<style>
  .mark {
    flex: none;
    width: 27px;
    height: 36px;
  }
</style>
