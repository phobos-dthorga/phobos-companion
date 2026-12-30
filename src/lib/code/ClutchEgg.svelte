<script lang="ts">
  import type { Egg } from "./clutchEgg";
  import { COLOURS } from "./clutchLooks";

  /**
   * One version's egg (0.241.0), the marks inside an SVG: for the nest, for the nests further back, and small at the head of the
   * version's own panel. `id` keeps its gradients apart from every other egg's. A stark theme gets the same bands, flat.
   */
  let { egg, id }: { egg: Egg; id: string } = $props();
</script>

<g
  class="egg"
  class:hatching={egg.cracks !== null}
  style:--fine={Math.min(1.15, Math.max(0.3, egg.height / 230)).toFixed(2)}
>
  <defs>
    <clipPath id={`${id}-shell`}><path d={egg.outline} /></clipPath>
    <radialGradient id={`${id}-round`} cx="0.36" cy="0.27" r="0.82">
      <stop class="sun" offset="0" />
      <stop class="day" offset="0.34" />
      <stop class="dusk" offset="0.68" />
      <stop class="dark" offset="1" />
    </radialGradient>
    <linearGradient id={`${id}-embers`} x1="0" y1="0" x2="0" y2="1">
      <stop class="none" offset="0.62" />
      <stop class="warm" offset="1" />
    </linearGradient>
    <radialGradient id={`${id}-within`} cx="0.5" cy="0.5" r="0.56">
      <stop class="heart" offset="0" />
      <stop class="heat" offset="0.5" />
      <stop class="none" offset="1" />
    </radialGradient>
    <radialGradient id={`${id}-glint`}>
      <stop class="shine" offset="0" />
      <stop class="no-shine" offset="1" />
    </radialGradient>
  </defs>
  <g clip-path={`url(#${id}-shell)`}>
    <path class="bare" class:smooth={egg.bands.length === 0} d={egg.outline} />
    {#each egg.bands as band, i (i)}
      <g class="band" style:--look={COLOURS[band.look.colour]}>
        {#each band.layers as layer, k (k)}<path
            class={layer.kind}
            d={layer.d}
          />{/each}
      </g>
    {/each}
    {#each egg.seams as seam, i (i)}
      {@const wide = egg.groove * (seam.section ? 1.5 : 1)}
      <path class="groove" d={seam.d} stroke-width={wide} />
      <path
        class="cord"
        class:section={seam.section}
        d={seam.d}
        stroke-width={wide * (seam.section ? 0.42 : 0.3)}
      />
    {/each}
    {#if egg.cracks}
      <path class="within" d={egg.outline} fill={`url(#${id}-within)`} />
    {/if}
    <path class="light" d={egg.outline} fill={`url(#${id}-round)`} />
    <path class="light" d={egg.outline} fill={`url(#${id}-embers)`} />
    <path class="rim" d={egg.outline} />
    <ellipse
      class="light"
      cx={egg.width * 0.33}
      cy={egg.height * 0.24}
      rx={egg.width * 0.17}
      ry={egg.height * 0.1}
      transform={`rotate(-32 ${egg.width * 0.33} ${egg.height * 0.24})`}
      fill={`url(#${id}-glint)`}
    />
    {#if egg.cracks}
      <g class="cracks">
        <path class="halo" d={egg.cracks.d} />
        <path class="hot" d={egg.cracks.d} />
        <path class="fine" d={egg.cracks.fine} />
        <path class="core" d={egg.cracks.d} />
      </g>
    {/if}
  </g>
  <path class="edge-of-it" d={egg.outline} />
</g>

<style>
  .egg {
    --dark: oklch(from var(--colour-canvas) min(0.11, calc(l * 0.55)) c h);
    --fire: oklch(from var(--colour-accent) 0.86 0.15 h);
    --white-hot: oklch(from var(--colour-accent) 0.97 0.06 h);
  }
  .bare {
    fill: var(--dark);
  }
  /* No entries, so no scales: a smooth pale shell. */
  .bare.smooth {
    fill: oklch(from var(--colour-text-muted) 0.6 c h);
  }
  .under {
    fill: oklch(from var(--look) 0.27 calc(c * 0.55) h);
  }
  .t0 {
    fill: oklch(from var(--look) 0.5 calc(c * 0.98) h);
  }
  .t1 {
    fill: oklch(from var(--look) 0.58 calc(c * 1.02) h);
  }
  .t2 {
    fill: oklch(from var(--look) 0.66 calc(c * 0.98) h);
  }
  .lit {
    fill: oklch(from var(--look) 0.9 calc(c * 0.8) h);
    opacity: 0.34;
  }
  .dim {
    fill: oklch(from var(--look) 0.22 calc(c * 0.7) h);
    opacity: 0.42;
  }
  .edge,
  .line,
  .ring {
    fill: none;
    stroke-width: 1.3;
    stroke-linejoin: round;
  }
  .edge {
    stroke: oklch(from var(--look) 0.9 calc(c * 0.7) h);
    opacity: 0.6;
  }
  .line {
    stroke: oklch(from var(--look) 0.24 calc(c * 0.7) h);
    opacity: 0.75;
  }
  .ring {
    stroke: oklch(from var(--look) 0.8 c h);
    stroke-width: 2.1;
  }
  .groove {
    fill: none;
    stroke: var(--dark);
    opacity: 0.8;
  }
  .cord {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.6 0.07 h);
    opacity: 0.85;
  }
  .cord.section {
    stroke: oklch(from var(--colour-accent) 0.85 0.12 h);
    opacity: 1;
  }
  .sun {
    stop-color: var(--colour-text);
    stop-opacity: 0.36;
  }
  .day {
    stop-color: var(--colour-text);
    stop-opacity: 0;
  }
  .dusk {
    stop-color: var(--dark);
    stop-opacity: 0.3;
  }
  .dark {
    stop-color: var(--dark);
    stop-opacity: 0.92;
  }
  .none {
    stop-color: var(--fire);
    stop-opacity: 0;
  }
  .warm {
    stop-color: oklch(from var(--colour-accent) 0.72 0.15 calc(h - 14));
    stop-opacity: 0.3;
  }
  .heart {
    stop-color: var(--white-hot);
    stop-opacity: 0.5;
  }
  .heat {
    stop-color: var(--fire);
    stop-opacity: 0.3;
  }
  .shine {
    stop-color: var(--colour-text);
    stop-opacity: 0.75;
  }
  .no-shine {
    stop-color: var(--colour-text);
    stop-opacity: 0;
  }
  /* The cavern's cool light along one side, so the shell stands out from the dark behind it. */
  .rim {
    fill: none;
    stroke: oklch(from var(--colour-band-3, var(--colour-series-1)) 0.72 0.1 h);
    stroke-width: calc(3.5px * var(--fine));
    opacity: 0.4;
  }
  .edge-of-it {
    fill: none;
    stroke: var(--dark);
    stroke-width: 1.2;
  }
  /* About to hatch: what lights it is inside, so the light comes out between the scales too. */
  .hatching .under,
  .hatching .bare {
    fill: var(--fire);
  }
  .hatching .groove {
    stroke: var(--fire);
  }
  .hatching .dusk {
    stop-opacity: 0.12;
  }
  .hatching .dark {
    stop-opacity: 0.7;
  }
  .cracks path {
    fill: none;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .halo {
    stroke: var(--fire);
    stroke-width: calc(11px * var(--fine));
    opacity: 0.32;
  }
  .hot {
    stroke: var(--fire);
    stroke-width: calc(5px * var(--fine));
  }
  .fine {
    stroke: var(--white-hot);
    stroke-width: calc(1.3px * var(--fine));
  }
  .core {
    stroke: var(--white-hot);
    stroke-width: calc(2.2px * var(--fine));
  }
  .within {
    animation: breathe 4.6s ease-in-out infinite alternate;
  }
  @keyframes breathe {
    from {
      opacity: 0.55;
    }
    to {
      opacity: 1;
    }
  }

  /* A stark theme keeps its plainness: the same bands and patterns, flat, with an outline and no light on them. */
  :global(:root[data-stark]) .light,
  :global(:root[data-stark]) .rim,
  :global(:root[data-stark]) .within,
  :global(:root[data-stark]) .halo,
  :global(:root[data-stark]) .lit,
  :global(:root[data-stark]) .dim {
    display: none;
  }
  :global(:root[data-stark]) :is(.t0, .t1, .t2) {
    fill: var(--look);
  }
  :global(:root[data-stark]) :is(.under, .bare, .bare.smooth) {
    fill: var(--colour-canvas);
  }
  :global(:root[data-stark]) .ring {
    stroke: var(--colour-canvas);
  }
  :global(:root[data-stark]) :is(.line, .edge) {
    stroke: var(--colour-canvas);
    opacity: 1;
  }
  :global(:root[data-stark]) .groove {
    stroke: var(--colour-canvas);
    opacity: 1;
  }
  :global(:root[data-stark]) .cord,
  :global(:root[data-stark]) .cord.section {
    stroke: var(--colour-text);
    opacity: 1;
  }
  :global(:root[data-stark]) .cracks :is(.hot, .core, .fine) {
    stroke: var(--colour-text);
  }
  :global(:root[data-stark]) .edge-of-it {
    stroke: var(--colour-text);
    stroke-width: 2;
  }
</style>
