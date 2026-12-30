<script lang="ts">
  /**
   * One lantern with its place in the line (0.236.0): lit for the one that goes next, plain for the others, a dashed outline for one
   * that cannot go yet. The marks inside an SVG, for the picture and for the list beside it.
   */
  let { number, lit }: { number: number | null; lit: boolean } = $props();
  const gone = $derived(number === null);
</script>

<g class="mark" class:lit class:gone>
  <path class="hook" d="M20 0V6" />
  <path class="cap" d="M12 6H28V10H12ZM12 36H28V39H12Z" />
  <path class="paper" d="M12 10H28Q39 23 28 36H12Q1 23 12 10Z" />
  {#if !gone}<path class="rib" d="M16 10Q9 23 16 36M24 10Q31 23 24 36" />{/if}
  <path class="tassel" d="M20 39V46M17 39V44M23 39V44" />
  <text x="20" y="28.5" text-anchor="middle">{number ?? "–"}</text>
</g>

<style>
  .mark {
    --paper: oklch(from var(--colour-risk) 0.47 0.13 h);
    --edge: oklch(from var(--colour-risk) 0.68 0.12 h);
  }
  .hook,
  .rib,
  .tassel {
    fill: none;
    stroke: var(--colour-text);
    stroke-width: 1.4;
  }
  .cap {
    fill: var(--colour-text);
  }
  .paper {
    fill: var(--paper);
    stroke: var(--edge);
    stroke-width: 1.5;
  }
  .rib {
    stroke: var(--edge);
    opacity: 0.6;
  }
  .tassel {
    stroke: var(--colour-accent);
  }
  text {
    fill: var(--colour-text);
    font-family: var(--font-body);
    font-size: 15px;
    font-weight: 700;
  }
  .lit .paper {
    fill: var(--colour-accent);
    stroke: oklch(from var(--colour-accent) 0.92 0.08 h);
  }
  .lit .rib {
    stroke: var(--colour-canvas);
  }
  .lit text {
    fill: var(--colour-canvas);
  }
  .gone .paper {
    fill: var(--colour-canvas);
    stroke: var(--colour-text-muted);
    stroke-dasharray: 3 2.5;
  }
  .gone text {
    fill: var(--colour-text-muted);
  }
  /* A stark theme keeps its plainness: the lit one is the accent, the rest an outline. */
  :global(:root[data-stark]) .mark:not(.lit) .paper {
    fill: var(--colour-canvas);
    stroke: var(--colour-text);
  }
</style>
