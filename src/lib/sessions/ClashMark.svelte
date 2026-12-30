<script lang="ts">
  import FileScale from "./FileScale.svelte";
  import type { Clash } from "./types";

  /**
   * How two pieces of work meet (0.237.0): two points against each other, one against a wall for `main`, and the scale of two
   * colours that Checkouts has for one file with two sessions' work. The words beside it say the same.
   */
  let { kind }: { kind: Clash["kind"] } = $props();
</script>

<span class="mark" aria-hidden="true">
  {#if kind === "shared"}
    <FileScale whose="two" />
  {:else}
    <svg viewBox="-12 -12 24 24">
      <path class="one" d="M-11 -8L-1.5 0L-11 8" />
      {#if kind === "main"}
        <path class="wall" d="M4 -10V10M9 -10V10" />
      {:else}
        <path class="other" d="M11 -8L1.5 0L11 8" />
      {/if}
    </svg>
  {/if}
</span>

<style>
  .mark {
    display: grid;
    flex: none;
    place-items: center;
    width: 24px;
    height: 24px;
  }
  svg {
    width: 24px;
    height: 24px;
  }
  path {
    fill: none;
    stroke: var(--colour-risk);
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .other {
    stroke: var(--colour-observed);
  }
  .wall {
    stroke: var(--colour-text-muted);
  }
</style>
