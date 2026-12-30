<script lang="ts">
  import { n1 } from "../../shell/drawing";
  import type { Mark } from "./hoard";

  /**
   * What shows a file of the hoard is new, or has a new name (0.239.0), the marks inside an SVG: a star that goes on glinting, and a
   * jeweller's tag. Over every gem, so a neighbour never hides one. `id` names the picture's own gradients.
   */
  let {
    marks,
    id,
    low = false,
  }: {
    marks: readonly Mark[];
    id: string;
    /** In the slim strip: small, and still. */
    low?: boolean;
  } = $props();

  /**
   * How long a star keeps one size, in milliseconds, and how many it has from large to small. Each star begins at another of them, but all
   * change at the same moment: the whole picture is painted again for every change, so many stars must cost no more than one.
   */
  const BEAT = 400;
  const BEATS = 9;
</script>

<g class="marks" class:low>
  {#each marks as mark, i (i)}
    <g transform={`translate(${n1(mark.x)} ${n1(mark.y)})`}>
      {#if mark.kind === "star"}
        <circle r={n1(mark.size * 0.95)} fill={`url(#${id}-gold)`} />
        <path
          class="star"
          style:--wait={`${-BEAT * (Math.round(mark.x * 37 + mark.y * 11) % BEATS)}ms`}
          d={mark.d}
        />
      {:else}
        <g transform="rotate(-14)">
          <path class="card" d={mark.tag.card} />
          <path class="writing" d={mark.tag.writing} />
          <circle class="hole" r={n1(mark.tag.hole)} />
        </g>
      {/if}
    </g>
  {/each}
</g>

<style>
  .marks {
    pointer-events: none;
  }
  .star {
    fill: oklch(from var(--colour-accent) 0.985 0.03 h);
    stroke: var(--dark);
    stroke-width: 0.8;
    stroke-opacity: 0.4;
  }
  .low .star {
    stroke: none;
  }
  .card {
    fill: var(--cream);
    stroke: var(--dark);
    stroke-width: 1.2;
    stroke-linejoin: round;
  }
  .writing {
    fill: none;
    stroke: oklch(from var(--cream) 0.42 0.05 h);
    stroke-width: 1.2;
    stroke-linecap: round;
  }
  .hole {
    fill: var(--dark);
    stroke: var(--gold);
    stroke-width: 1;
  }
  @media (prefers-reduced-motion: no-preference) {
    /* BEATS steps of BEAT each. */
    .marks:not(.low) .star {
      transform-box: fill-box;
      transform-origin: center;
      animation: hoard-twinkle 3600ms steps(9, jump-both) var(--wait) infinite
        alternate;
    }
  }
  @keyframes hoard-twinkle {
    to {
      transform: scale(0.72);
      opacity: 0.7;
    }
  }
</style>
