<script lang="ts">
  import { MARKS } from "./marks";

  /**
   * Every mark's drawing once (0.242.0), for the page to use by name: the chart alone may show a thousand. Behind each lies its own
   * outline in the dark of the night, so it stands out on any water.
   */
</script>

<svg class="shapes" width="0" height="0" aria-hidden="true">
  {#each MARKS as [name, shapes] (name)}
    <symbol
      class="timeline-mark"
      id={`timeline-mark-${name}`}
      viewBox="-19 -19 38 38"
    >
      <g class="round">
        {#each shapes as shape, i (i)}
          {#if shape.as !== "beam"}<path
              class:line={shape.line}
              stroke-width={(shape.line ?? 0) + 4}
              d={shape.d}
            />{/if}
        {/each}
      </g>
      {#each shapes as shape, i (i)}
        <path
          class={shape.as}
          class:line={shape.line}
          stroke-width={shape.line}
          d={shape.d}
        />
      {/each}
    </symbol>
  {/each}
</svg>

<style>
  .shapes {
    position: absolute;
  }
  /* The chart lays its marks itself (MarksLaid.svelte), of the same materials. */
  :global {
    .timeline-mark path {
      fill: var(--made);
    }
    .timeline-mark .line {
      fill: none;
      stroke: var(--made);
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .timeline-mark .round {
      --made: var(--mark-night);
      opacity: 0.72;
    }
    .timeline-mark .round path {
      stroke: var(--made);
      stroke-linejoin: round;
      stroke-linecap: round;
    }
    .timeline-mark .ink {
      --made: var(--ink);
    }
    .timeline-mark .pale {
      --made: var(--mark-pale);
    }
    .timeline-mark .gold {
      --made: var(--mark-gold);
    }
    .timeline-mark .wood {
      --made: var(--mark-wood);
    }
    .timeline-mark .night {
      --made: var(--mark-night);
    }
    .timeline-mark .beam {
      --made: var(--mark-gold);
      opacity: 0.42;
    }
  }
</style>
