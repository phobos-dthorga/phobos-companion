<script lang="ts">
  import type { MessageState } from "./speaking";

  /** A message as a scroll: sealed while it is kept, its seal broken once shown, unrolled once read. The words beside it say the same. */
  let { state }: { state: MessageState } = $props();
</script>

<svg viewBox="0 0 34 30" aria-hidden="true">
  {#if state === "read"}
    <path class="page" d="M5 6h20v17H5z" />
    <path class="ink" d="M8 11h13M8 15h13M8 19h8" />
    <path class="read" d="M3 3h24v4H3zM3 22h24v4H3z" />
  {:else}
    <path class="page" class:gone={state === "takenBack"} d="M3 9h28v12H3z" />
    <path class="roll" d="M1 7h5v16H1zM28 7h5v16h-5z" />
    {#if state === "kept"}
      <circle class="seal" cx="17" cy="15" r="6" />
    {:else if state === "shown"}
      <path class="broken" d="M16 9a6 6 0 0 0 0 12zM20 9v12a6 6 0 0 0 0-12z" />
    {/if}
  {/if}
</svg>

<style>
  svg {
    width: 34px;
    height: 30px;
  }
  .page {
    fill: var(--colour-text);
  }
  .gone {
    fill: none;
    stroke: var(--colour-text-muted);
    stroke-dasharray: 3 3;
  }
  .ink {
    stroke: var(--colour-line);
    stroke-width: 2;
  }
  .read {
    fill: var(--colour-success);
  }
  .roll {
    fill: var(--colour-comparison);
  }
  .seal {
    fill: var(--colour-accent);
    stroke: var(--colour-canvas);
  }
  .broken {
    fill: var(--colour-observed);
    stroke: var(--colour-canvas);
  }
</style>
