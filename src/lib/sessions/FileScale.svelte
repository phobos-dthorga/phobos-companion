<script lang="ts">
  /**
   * A changed file as one of the dragon's scales (0.236.0): filled for one session's, a dashed outline for nobody's, and two halves
   * with a line between them for two sessions'.
   */
  let { whose }: { whose: string } = $props();
  const EDGE = "M1 4Q8.5 -1 16 4V12Q16 18 8.5 22Q1 18 1 12Z";
</script>

<svg viewBox="0 0 17 23" aria-hidden="true" class={whose}>
  <path class="edge" d={EDGE} />
  {#if whose === "two"}
    <path class="half" d="M8.5 1.5Q14 1.8 16 4V12Q16 18 8.5 22Z" />
    <path class="between" d="M8.5 1.5V22" />
  {/if}
</svg>

<style>
  svg {
    flex: none;
    width: 17px;
    height: 23px;
  }
  .edge {
    fill: none;
    stroke: var(--colour-text-muted);
    stroke-width: 1.4;
    stroke-dasharray: 2.5 2;
  }
  .one .edge {
    fill: var(--colour-observed);
    stroke: none;
  }
  .two .edge {
    fill: var(--colour-comparison);
    stroke: none;
  }
  .half {
    fill: var(--colour-accent);
  }
  .between {
    stroke: var(--colour-canvas);
    stroke-width: 1.6;
  }
</style>
