<script lang="ts">
  import { SHAPES, type Mark } from "./marks";

  /** One mark of the night, as the sky, the list and the key draw it. The words beside it say what it is. */
  let { mark }: { mark: Mark } = $props();
</script>

<svg class="mark" viewBox="-12 -12 24 24" aria-hidden="true">
  <g data-mark={mark}>
    {#if SHAPES[mark].fill}<path class="fill" d={SHAPES[mark].fill} />{/if}
    {#if SHAPES[mark].line}<path class="line" d={SHAPES[mark].line} />{/if}
  </g>
</svg>

<style>
  .mark {
    flex: none;
    width: 1.4rem;
    height: 1.4rem;
  }
  [data-mark] {
    --ink: var(--colour-text-muted);
  }
  [data-mark="landed"],
  [data-mark="elsewhere"] {
    --ink: var(--colour-accent);
  }
  [data-mark="failed"] {
    --ink: var(--colour-risk);
  }
  [data-mark="turned"] {
    --ink: var(--colour-comparison);
  }
  [data-mark="message"],
  [data-mark="stop"] {
    --ink: var(--colour-observed);
  }
  .fill {
    fill: var(--ink);
  }
  .line {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
