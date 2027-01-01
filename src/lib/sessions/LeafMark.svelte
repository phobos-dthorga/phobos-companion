<script lang="ts">
  /** A session on the family tree (0.251.0): an open leaf while it runs, gold while it waits for the person, folded once it has ended. */
  let { runs, waits = false }: { runs: boolean; waits?: boolean } = $props();
</script>

<svg viewBox="0 0 30 30" class:runs class:waits aria-hidden="true">
  {#if runs}
    <path class="blade" d="M3 27C2 12 12 3 27 3C28 18 18 28 3 27Z" />
    <path class="vein" d="M3 27L20 10M9 21V12M14 16V8M9 21H18M14 16H22" />
  {:else}
    <path class="shut" d="M4 26C6 17 14 8 26 5C23 15 15 23 4 26ZM4 26L26 5" />
  {/if}
</svg>

<style>
  svg {
    flex: none;
    width: 30px;
    height: 30px;
    fill: none;
    stroke-width: 1.7;
  }
  .blade {
    fill: var(--colour-success);
  }
  .waits .blade {
    fill: var(--colour-accent);
  }
  .vein {
    stroke: var(--colour-canvas);
    stroke-opacity: 0.6;
  }
  .shut {
    stroke: var(--colour-text-muted);
  }
</style>
