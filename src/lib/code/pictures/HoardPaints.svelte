<script lang="ts">
  import type { GemColour } from "./hoard";

  /**
   * The paints of the hoard (0.239.0), the marks inside an SVG: every gradient more than one part of the picture is filled with, named
   * after the picture's own `id` so that two pictures on a page never share one. Their colours come from its custom properties.
   */
  let { id }: { id: string } = $props();

  /** Seven tones of a cut stone, dark to bright: how light where the light enters and where it leaves, how rich, and how far its hue is bent, which is a stone's fire. */
  const TONES = [
    { enters: 0.31, leaves: 0.2, rich: 0.95, bent: 12 },
    { enters: 0.41, leaves: 0.29, rich: 1.15, bent: 8 },
    { enters: 0.52, leaves: 0.4, rich: 1.3, bent: 2 },
    { enters: 0.64, leaves: 0.5, rich: 1.35, bent: -4 },
    { enters: 0.76, leaves: 0.61, rich: 1.15, bent: -10 },
    { enters: 0.87, leaves: 0.75, rich: 0.75, bent: -16 },
    { enters: 0.98, leaves: 0.91, rich: 0.22, bent: -20 },
  ];
  const COLOURS: GemColour[] = ["code", "data", "words", "other", "gone"];
</script>

<defs>
  {#each COLOURS as colour (colour)}
    {#each TONES as tone, i (i)}
      <linearGradient
        id={`${id}-${colour}-${i}`}
        class="tone"
        style:--g={`var(--of-${colour})`}
        x1="0.12"
        y1="0.05"
        x2="0.8"
        y2="1"
        style:--enters={tone.enters}
        style:--leaves={tone.leaves}
        style:--rich={tone.rich}
        style:--bent={tone.bent}
      >
        <stop class="enters" offset="0" />
        <stop class="within" offset="0.55" />
        <stop class="leaves" offset="1" />
      </linearGradient>
    {/each}
    <radialGradient
      id={`${id}-fire-${colour}`}
      style:--g={`var(--of-${colour})`}
      cx="0.66"
      cy="0.74"
      r="0.52"
    >
      <stop class="fire" offset="0" />
      <stop class="fire warm" offset="0.5" />
      <stop class="fire out" offset="1" />
    </radialGradient>
    <radialGradient
      id={`${id}-halo-${colour}`}
      class="halo"
      style:--g={colour === "other" ? "var(--cream)" : `var(--of-${colour})`}
    >
      <stop offset="0" />
      <stop class="middle" offset="0.45" />
      <stop class="out" offset="1" />
    </radialGradient>
  {/each}
  <radialGradient
    id={`${id}-gold`}
    class="halo"
    style:--g="var(--colour-accent)"
  >
    <stop offset="0" />
    <stop class="middle" offset="0.45" />
    <stop class="out" offset="1" />
  </radialGradient>
  <radialGradient id={`${id}-pearl`} cx="0.36" cy="0.3" r="0.8">
    <stop class="pearl-light" offset="0" />
    <stop class="pearl-cream" offset="0.38" />
    <stop class="pearl-shade" offset="0.74" />
    <stop class="pearl-edge" offset="1" />
  </radialGradient>
  <radialGradient id={`${id}-sheen`} cx="0.34" cy="0.26" r="0.95">
    <stop class="sheen" offset="0" />
    <stop class="sheen out" offset="0.42" />
    <stop class="sheen dim" offset="1" />
  </radialGradient>
  <linearGradient id={`${id}-stone`} x1="0" y1="0" x2="0" y2="1">
    <stop class="stone-top" offset="0" />
    <stop class="stone-middle" offset="0.4" />
    <stop class="stone-foot" offset="1" />
  </linearGradient>
  <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
    <stop class="water out" offset="0" />
    <stop class="water" offset="1" />
  </linearGradient>
  <linearGradient id={`${id}-shaft`} x1="0" y1="0" x2="0" y2="1">
    <stop class="shaft-top" offset="0" />
    <stop class="shaft-foot" offset="1" />
  </linearGradient>
</defs>

<style>
  /* How a stone's facets are lit. */
  .tone .enters {
    stop-color: oklch(
      from var(--g) var(--enters) calc(c * var(--rich)) calc(h + var(--bent))
    );
  }
  .tone .within {
    stop-color: oklch(
      from var(--g) calc((var(--enters) + var(--leaves)) / 2)
        calc(c * var(--rich) * 1.08) h
    );
  }
  .tone .leaves {
    stop-color: oklch(
      from var(--g) var(--leaves) calc(c * var(--rich)) calc(h - var(--bent))
    );
  }
  .fire {
    stop-color: oklch(from var(--g) 0.88 calc(c * 1.1) calc(h - 14));
    stop-opacity: 0.5;
  }
  .fire.warm {
    stop-color: oklch(from var(--g) 0.74 calc(c * 1.3) h);
    stop-opacity: 0.2;
  }
  .fire.out {
    stop-color: var(--g);
    stop-opacity: 0;
  }
  .sheen {
    stop-color: var(--colour-text);
    stop-opacity: 0.24;
  }
  .sheen.out {
    stop-opacity: 0;
  }
  .sheen.dim {
    stop-color: var(--dark);
    stop-opacity: 0.42;
  }
  .pearl-light {
    stop-color: oklch(from var(--colour-text) 0.98 0.01 h);
  }
  .pearl-cream {
    stop-color: oklch(from var(--colour-accent) 0.88 0.05 h);
  }
  .pearl-shade {
    stop-color: oklch(from var(--colour-comparison) 0.68 0.08 h);
  }
  .pearl-edge {
    stop-color: oklch(from var(--colour-comparison) 0.42 0.08 h);
  }

  /* The light a gem gives: strong at its middle, gone at its edge. */
  .halo stop {
    stop-color: var(--g);
    stop-opacity: 0.42;
  }
  .halo .middle {
    stop-opacity: 0.15;
  }
  .halo .out {
    stop-opacity: 0;
  }

  .water {
    stop-color: var(--dark);
  }
  .water.out {
    stop-opacity: 0;
  }
  .stone-top {
    stop-color: oklch(from var(--colour-surface-soft) 0.36 c h);
  }
  .stone-middle {
    stop-color: oklch(from var(--colour-surface-raised) 0.24 c h);
  }
  .stone-foot {
    stop-color: oklch(from var(--colour-surface) 0.16 c h);
  }
  .shaft-top {
    stop-color: var(--gold);
    stop-opacity: 0.3;
  }
  .shaft-foot {
    stop-color: var(--gold);
    stop-opacity: 0.7;
  }
</style>
