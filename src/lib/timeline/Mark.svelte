<script lang="ts">
  import { lookOf } from "./presentation";
  import { markOf } from "./marks";

  /** One kind's mark, for a list or the key. The words beside it say what it is. */
  let { kind, small = false }: { kind: string; small?: boolean } = $props();
</script>

<svg
  class="mark"
  class:small
  style:--ink={`var(--colour-${lookOf(kind).tone})`}
  viewBox="0 0 38 38"
  aria-hidden="true"
>
  <use href={`#timeline-mark-${markOf(kind)}`} />
</svg>

<style>
  .mark {
    flex: none;
    width: 2.1rem;
    height: 2.1rem;
  }
  .small {
    width: 1.5rem;
    height: 1.5rem;
  }
</style>
