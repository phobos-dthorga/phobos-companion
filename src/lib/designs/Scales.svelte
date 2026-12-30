<script lang="ts">
  import { SCALE, layScales, type Scale } from "./finding";

  /**
   * Slices drawn as a dragon's scales (0.234.0): one scale a slice, each row hanging over the one below. A built slice's scale is
   * filled with the band's colours, green into teal into blue along the tail, so a design fills with colour as it is built. Each state
   * has a shape of its own as well as a colour, and the counts at the top of the page are its key. Without a `label` it is a picture
   * beside words that already say the same.
   */
  let {
    scales,
    columns,
    label = null,
    fill = false,
    settle = false,
  }: {
    scales: Scale[];
    /** How many scales lie in a row. */
    columns: number;
    label?: string | null;
    /** As wide as the place it is in, rather than its own size. */
    fill?: boolean;
    /** The scales settle into place one after another when first drawn. */
    settle?: boolean;
  } = $props();

  const laid = $derived(layScales(scales.length, columns));
  const { width: w, height: h } = SCALE;

  /** A scale's edge, its lower half (a slice ready to build is half filled), and the ridge down it. */
  const EDGE = `M0.75 3.5Q${w / 2} -1.5 ${w - 0.75} 3.5V${h * 0.5}Q${w - 0.75} ${h * 0.78} ${w / 2} ${h - 0.75}Q0.75 ${h * 0.78} 0.75 ${h * 0.5}Z`;
  const HALF = `M0.75 ${h * 0.5}H${w - 0.75}Q${w - 0.75} ${h * 0.78} ${w / 2} ${h - 0.75}Q0.75 ${h * 0.78} 0.75 ${h * 0.5}Z`;
  const RIDGE = `M${w / 2} ${h * 0.42}V${h - 4}`;
  const GEM = `M${w / 2} 5L${w / 2 + 4} ${h / 2}L${w / 2} ${h - 5}L${w / 2 - 4} ${h / 2}Z`;
  const CALL = `M${w / 2} 5V10.5M${w / 2} 13.6V14`;

  /** The band's colour at a place along the tail: its first colour into its second, then into its third. */
  function tailColour(along: number): string {
    const [from, to, share] =
      along < 0.5
        ? ["var(--tail-1)", "var(--tail-2)", along * 2]
        : ["var(--tail-2)", "var(--tail-3)", along * 2 - 1];
    return `color-mix(in oklab, ${from}, ${to} ${Math.round(share * 100)}%)`;
  }

  /** The lowest row is drawn first, so each row lies over the one below it. */
  const drawn = $derived(
    scales.map((scale, n) => ({ scale, at: laid.places[n]! })).reverse(),
  );
</script>

<svg
  class:fill
  class:settle
  viewBox={`0 0 ${laid.width} ${laid.height}`}
  width={laid.width}
  height={laid.height}
  role={label ? "img" : undefined}
  aria-label={label ?? undefined}
  aria-hidden={label ? undefined : "true"}
>
  {#each drawn as { scale, at } (scale.key)}
    <g transform={`translate(${at.x} ${at.y})`}>
      <g
        class={`scale ${scale.state}`}
        class:dim={!scale.lit}
        style:--tail={tailColour(scale.along)}
        style:--wait={`${Math.round(scale.along * 500)}ms`}
      >
        <path class="edge" d={EDGE} />
        {#if scale.state === "ready"}<path class="half" d={HALF} />{/if}
        {#if scale.state === "built"}<path class="ridge" d={RIDGE} />{/if}
        {#if scale.state === "seen"}<path class="gem" d={GEM} />{/if}
        {#if scale.state === "needs"}<path class="call" d={CALL} />{/if}
      </g>
    </g>
  {/each}
</svg>

<style>
  svg {
    --tail-1: var(--colour-band-1, var(--colour-series-3));
    --tail-2: var(--colour-band-2, var(--colour-observed));
    --tail-3: var(--colour-band-3, var(--colour-series-1));
    display: block;
    flex: none;
    max-width: 100%;
    height: auto;
  }
  svg.fill {
    width: 100%;
  }
  .edge {
    fill: var(--colour-canvas);
    stroke: var(--colour-text-muted);
    stroke-width: 1.3;
  }
  .built .edge,
  .seen .edge {
    fill: var(--tail);
    stroke: var(--colour-canvas);
  }
  /* A stark theme keeps its plainness (0.183.0): one colour for what is built, its shape saying the rest. */
  :global(:root[data-stark]) .built .edge,
  :global(:root[data-stark]) .seen .edge {
    fill: var(--colour-success);
  }
  .ridge {
    stroke: var(--colour-canvas);
    stroke-width: 1.2;
    stroke-linecap: round;
    opacity: 0.55;
  }
  .gem {
    fill: var(--colour-text);
    stroke: var(--colour-canvas);
    stroke-width: 1;
  }
  .ready .edge {
    stroke: var(--tail-2);
    stroke-width: 1.6;
  }
  .half {
    fill: var(--tail-2);
  }
  .needs .edge {
    fill: var(--colour-accent);
    stroke: var(--colour-canvas);
  }
  .call {
    fill: none;
    stroke: var(--colour-canvas);
    stroke-width: 2.4;
    stroke-linecap: round;
  }
  .sketch .edge {
    stroke-dasharray: 2.2 2;
    stroke-width: 1.1;
  }
  .dim {
    opacity: 0.16;
  }
  .settle .scale {
    animation: settle 420ms ease-out var(--wait) backwards;
  }
  @keyframes settle {
    from {
      opacity: 0;
      transform: translateY(-7px);
    }
  }
</style>
