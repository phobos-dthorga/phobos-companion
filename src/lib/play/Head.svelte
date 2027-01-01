<script lang="ts">
  import {
    headShapes,
    type HeadEye,
    type HeadMouth,
  } from "../sessions/levelDragon";

  /** The dragon's head alone, for the small surprises (0.256.0). The words beside it say what it does. */
  let { eye, mouth }: { eye: HeadEye; mouth: HeadMouth } = $props();
  const shapes = $derived(headShapes(eye, mouth));
</script>

<svg class="head dragon-colours" viewBox="-88 -74 176 122" aria-hidden="true">
  {#each shapes as shape, i (i)}
    {#if shape.round}
      <ellipse
        class={shape.is}
        cx={shape.round[0]}
        cy={shape.round[1]}
        rx={shape.round[2]}
        ry={shape.round[3]}
      />
    {:else}
      <path class={shape.is} d={shape.d} />
    {/if}
  {/each}
</svg>

<style>
  .head {
    display: block;
    width: 100%;
    height: auto;
  }
  .crest {
    fill: var(--crest);
  }
  .streak {
    fill: var(--gold);
  }
  .streak.green {
    fill: var(--colour-success);
  }
  .horn {
    fill: var(--cream);
  }
  .horn.back {
    fill: oklch(from var(--cream) calc(l - 0.14) c h);
  }
  .rings {
    fill: none;
    stroke: oklch(from var(--cream) calc(l - 0.24) calc(c + 0.03) h);
    stroke-width: 2;
  }
  .skull {
    fill: var(--hide);
  }
  .jaw {
    fill: oklch(from var(--hide) calc(l - 0.18) c h);
  }
  .mouth {
    fill: oklch(from var(--hide) 0.28 0.09 h);
  }
  .belly {
    fill: oklch(from var(--colour-risk) 0.72 0.13 h);
  }
  .cheek {
    fill: var(--hide-deep);
  }
  .brow-light {
    fill: var(--hide-light);
  }
  .teeth,
  .glint {
    fill: var(--colour-text);
  }
  .dark {
    fill: var(--night);
  }
  .iris {
    fill: var(--colour-accent);
  }
  .brow,
  .ear {
    fill: none;
    stroke: oklch(from var(--hide) 0.34 0.12 h);
    stroke-width: 3.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .brow.fine,
  .ear {
    stroke-width: 2.4;
  }
</style>
