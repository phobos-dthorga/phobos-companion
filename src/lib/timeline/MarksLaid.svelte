<script lang="ts">
  import { laid } from "./marks";
  import { lookOf } from "./presentation";

  /** Hundreds of marks on the chart's water, a drawing for each piece of each kind (0.242.0), each kind in its own colour. */
  let {
    marks,
    size,
  }: {
    marks: readonly { kind: string; x: number; y: number }[];
    /** Times a mark's own size. */
    size: number;
  } = $props();
  const kinds = $derived(laid(marks, size));
</script>

{#each kinds as one (one.kind)}
  <g
    class="timeline-mark"
    style:--ink={`var(--colour-${lookOf(one.kind).tone})`}
  >
    <g class="round">
      {#each one.round as piece, i (i)}
        <path class:line={piece.open} stroke-width={piece.line} d={piece.d} />
      {/each}
    </g>
    {#each one.pieces as piece, i (i)}
      <path
        class={piece.as}
        class:line={piece.line !== null}
        stroke-width={piece.line}
        d={piece.d}
      />
    {/each}
  </g>
{/each}
