<script lang="ts">
  import type { PlacedGem } from "./hoard";
  import { n1 } from "../../shell/drawing";
  import type { Holding } from "./hoardGem";

  /**
   * One file as one piece of the hoard (0.239.0): a cut stone, a pearl or an empty setting, the marks inside an SVG. `id` names the
   * picture's own gradients; every other colour is worked out here from the colour of its kind and the theme's roles.
   */
  let {
    gem,
    id,
    over,
    holding = null,
    late = null,
  }: {
    gem: PlacedGem;
    id: string;
    /** Pointed at, here or in the list. */
    over: boolean;
    /** The gold it is held in while its file is shown. */
    holding?: Holding | null;
    /** How long after the picture opens this one falls into its place, in milliseconds; null where it lies there already. */
    late?: number | null;
  } = $props();

  const piece = $derived(gem.piece);
</script>

<g
  class="gem"
  style:--g={`var(--of-${gem.colour})`}
  data-file={gem.part.index}
  transform={`translate(${n1(gem.x)} ${n1(gem.y)})`}
>
  {#if holding}
    <circle class="aura" r={n1(gem.size * 1.8)} fill={`url(#${id}-gold)`} />
  {/if}
  <g
    class="body"
    class:over
    class:waking={late !== null}
    style:--late={late === null ? null : `${late}ms`}
  >
    {#if piece.shape === "stone"}
      {@const [x, y] = [gem.size * 0.07 + 1, gem.size * 0.12 + 1.5]}
      <path
        class="cast"
        transform={`translate(${n1(Math.min(5, x))} ${n1(Math.min(7, y))})`}
        d={piece.edge}
      />
      <path class="heart" d={piece.edge} />
      {#each piece.lit as { tone, d } (tone)}
        <path class="lit" fill={`url(#${id}-${gem.colour}-${tone})`} {d} />
      {/each}
      <path fill={`url(#${id}-fire-${gem.colour})`} d={piece.edge} />
      {#each piece.dark as { tone, d } (tone)}
        <path class={`dark d${tone}`} {d} />
      {/each}
      {#if piece.cracks}
        {#if piece.glows}<path class="ember" d={piece.cracks} />{/if}
        <path class="crack" class:small={piece.small} d={piece.cracks} />
      {/if}
      {#if piece.grooves}<path class="groove" d={piece.grooves} />{/if}
      <path class="girdle" fill={`url(#${id}-sheen)`} d={piece.edge} />
      <path class="table" d={piece.table} />
      <path class="shine" d={piece.shine} />
      <path class="rim" d={piece.rim} />
    {:else if piece.shape === "pearl"}
      {@const r = piece.size}
      <circle
        class="cast"
        cx={n1(r * 0.08 + 1)}
        cy={n1(r * 0.13 + 1.5)}
        r={n1(r)}
      />
      <circle class="pearl" fill={`url(#${id}-pearl)`} r={n1(r)} />
      <path
        class="glow-below"
        d={`M${n1(r * -0.66)} ${n1(r * 0.48)}A${n1(r * 0.84)} ${n1(r * 0.84)} 0 0 0 ${n1(r * 0.66)} ${n1(r * 0.48)}`}
      />
      <ellipse
        class="lustre"
        transform={`translate(${n1(r * -0.32)} ${n1(r * -0.41)}) rotate(-38)`}
        rx={n1(r * 0.32)}
        ry={n1(r * 0.19)}
      />
    {:else}
      <path class="outside" d={piece.outside} />
      <path class="band" d={piece.band} />
      <path class="lost" d={piece.hollow} />
      <path class="seat" d={piece.seat} />
      <path class="claws" d={piece.claws} />
    {/if}
  </g>
  {#if holding}
    <path class="bezel" d={holding.band} />
    <path class="claws" d={holding.claws} />
  {/if}
</g>

<style>
  .gem {
    cursor: pointer;
  }
  .aura,
  .cast,
  .bezel {
    pointer-events: none;
  }

  /* What was added: bright facets, with light let in between them. */
  .cast {
    fill: var(--dark);
    stroke: var(--dark);
    stroke-width: 3;
    stroke-linejoin: round;
    opacity: 0.42;
  }
  .heart {
    fill: oklch(from var(--g) 0.3 calc(c * 0.8) h);
  }
  .lit {
    stroke: oklch(from var(--g) 0.93 0.05 h);
    stroke-width: 0.5;
    stroke-opacity: 0.28;
    stroke-linejoin: round;
  }

  /* What was removed: burnt dark, and cracked through to the embers. */
  .dark {
    stroke: oklch(from var(--colour-risk) 0.55 0.12 h);
    stroke-width: 0.5;
    stroke-opacity: 0.4;
  }
  .d0 {
    fill: oklch(from var(--colour-risk) 0.13 0.045 calc(h - 8));
  }
  .d1 {
    fill: oklch(from var(--colour-risk) 0.19 0.07 calc(h - 8));
  }
  .d2 {
    fill: oklch(from var(--colour-risk) 0.27 0.095 calc(h - 6));
  }
  .d3 {
    fill: oklch(from var(--colour-risk) 0.38 0.12 calc(h - 4));
  }
  .crack,
  .ember {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .crack {
    stroke: oklch(from var(--colour-risk) 0.74 0.16 calc(h + 6));
    stroke-width: 1.2;
  }
  .crack.small {
    stroke-width: 0.85;
  }
  .ember {
    stroke: oklch(from var(--colour-risk) 0.55 0.2 h);
    stroke-width: 4.5;
    opacity: 0.28;
  }

  /* The stone's own edges and the light on it. */
  .groove,
  .table,
  .rim {
    fill: none;
  }
  .groove {
    stroke: var(--dark);
    stroke-width: 1.6;
  }
  .girdle {
    stroke: var(--dark);
    stroke-width: 1.4;
    stroke-linejoin: round;
  }
  .table {
    stroke: oklch(from var(--g) 0.94 0.04 h);
    stroke-width: 0.7;
    stroke-opacity: 0.55;
  }
  .shine {
    fill: var(--colour-text);
    opacity: 0.16;
  }
  .rim {
    stroke: oklch(from var(--g) 0.97 0.03 h);
    stroke-width: 1.2;
    stroke-linecap: round;
    stroke-opacity: 0.62;
  }

  .pearl {
    stroke: var(--dark);
    stroke-width: 1;
  }
  .lustre {
    fill: var(--colour-text);
    opacity: 0.85;
  }
  .glow-below {
    fill: none;
    stroke: oklch(from var(--colour-comparison) 0.8 0.08 h);
    stroke-width: 1.4;
    stroke-linecap: round;
    opacity: 0.7;
  }

  /* A setting with no stone in it, and the gold that holds the one in hand. */
  .outside {
    fill: var(--dark);
    fill-opacity: 0.8;
  }
  .band {
    fill: oklch(from var(--colour-accent) 0.48 0.08 h);
    fill-rule: evenodd;
    stroke: oklch(from var(--colour-accent) 0.7 0.1 h);
    stroke-width: 0.8;
  }
  .lost {
    fill: var(--dark);
    fill-opacity: 0.35;
    stroke: var(--colour-risk);
    stroke-width: 1.4;
    stroke-dasharray: 3 3;
  }
  .seat {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.84 0.11 h);
    stroke-width: 1.2;
  }
  .claws {
    fill: var(--gold);
  }
  .bezel {
    fill: var(--gold);
    fill-rule: evenodd;
    stroke: var(--dark);
    stroke-width: 0.8;
  }

  /* Pointed at, it stands out from the pile; Hoard.svelte draws its edge again over the others. */
  .over {
    transform: scale(1.14);
    filter: drop-shadow(0 0 7px var(--gold));
  }

  /* Each gem falls the last little way into its place, from the tail's end of the hoard to the head's. */
  @media (prefers-reduced-motion: no-preference) {
    .body {
      transition: transform 0.14s ease-out;
    }
    .waking {
      animation: hoard-wake 420ms cubic-bezier(0.2, 0.9, 0.3, 1.15) var(--late)
        backwards;
    }
  }
  @keyframes hoard-wake {
    from {
      opacity: 0;
      transform: translateY(-26px) scale(0.7);
    }
  }
</style>
