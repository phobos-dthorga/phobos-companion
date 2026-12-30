<script lang="ts">
  import { n1 } from "../../shell/drawing";
  import type { Creature, Scales } from "./hoardBody";
  import type { Fin, Limb, Wing } from "./hoardDragon";

  /**
   * The dragon that lies round the hoard, without its head (0.239.0), the marks inside an SVG: its body, and while the picture is open
   * its legs and the wing folded over its back, lit from below by the hoard. Its colours come from the picture's own custom properties.
   */
  let {
    creature,
    fin,
    legs,
    id,
    lit,
  }: {
    creature: Creature;
    fin: Fin;
    /** Its hind leg, its foreleg and its wing; none where it is stretched out. */
    legs?: { rear: Limb; fore: Limb; wing: Wing; unit: number };
    id: string;
    /** Where the light on the wing comes from, and how far it reaches. */
    lit?: { x: number; y: number; reach: number };
  } = $props();

  /** The tail's colours from the fin on, then the dragon's own hide. */
  const ALONG: readonly (readonly [number, string])[] = [
    [0, "--fin"],
    [0.09, "--teal"],
    [0.2, "--green"],
    [0.29, "--rust"],
    [0.4, "--hide"],
    [1, "--hide"],
  ];
  function colourAt(along: number): string {
    const next = Math.max(
      1,
      ALONG.findIndex(([from]) => from >= along),
    );
    const [from, first] = ALONG[next - 1]!;
    const [to, second] = ALONG[next]!;
    const share = Math.round(((along - from) / (to - from)) * 100);
    return `color-mix(in oklab, var(${first}), var(${second}) ${share}%)`;
  }
</script>

{#snippet scaled(scales: Scales, warm: string)}
  {#each scales as { tone, d } (tone)}
    <path class={`scales s${tone}`} {d} />
  {/each}
  <path class="warm" d={warm} />
{/snippet}

{#snippet leg(limb: Limb, name: string)}
  <!-- It grows out of the body with no edge of its own. -->
  <linearGradient
    id={`${id}-root-${name}`}
    gradientUnits="userSpaceOnUse"
    x1={n1(limb.root[0])}
    y1={n1(limb.root[1])}
    x2={n1(limb.knee[0])}
    y2={n1(limb.knee[1])}
  >
    <stop class="unseen" offset="0" />
    <stop class="seen" offset="0.9" />
  </linearGradient>
  <mask id={`${id}-grows-${name}`} maskUnits="userSpaceOnUse">
    <rect width="100%" height="100%" fill={`url(#${id}-root-${name})`} />
  </mask>
  <g class="leg" mask={`url(#${id}-grows-${name})`}>
    <path class="hide" d={limb.shape} />
    {@render scaled(limb.scales, limb.warm)}
    <path class="tucked" d={limb.back} />
    {#each limb.toes as toe (toe.claw)}
      <path class="claw" d={toe.claw} />
      <circle
        cx={n1(toe.x)}
        cy={n1(toe.y)}
        r={n1(toe.r)}
        fill={`url(#${id}-toe)`}
      />
    {/each}
    <path class="lit-edge" d={limb.front} />
  </g>
{/snippet}

{#each creature.mane as tuft (tuft.d)}
  <path class={`tuft ${tuft.colour}`} d={tuft.d} />
{/each}
<path class="hide" d={creature.hide} />
{#each creature.tail as piece (piece.along)}
  <path style:fill={colourAt(piece.along)} d={piece.d} />
{/each}
<path class="belly" d={creature.belly} />
<path class="plates" d={creature.plates} />
{@render scaled(creature.scales, creature.warm)}
<path class="under" d={creature.under} />
<g
  class="fin"
  transform={`translate(${n1(fin.x)} ${n1(fin.y)}) rotate(${fin.turn}) scale(${fin.scale.toFixed(3)})`}
>
  <path
    d="M-5 12C-12 0 -20 -10 -22 -28Q-13 -22 -8 -30Q-3 -40 2 -46Q4 -34 12 -32Q20 -33 30 -37C27 -16 14 0 6 13Z"
  />
  <path
    class="rays"
    d="M-1 8Q-12 -8 -20 -25M0 6Q-1 -20 2 -42M2 8Q16 -12 28 -34"
  />
</g>

{#if legs && lit}
  {@const { wing, unit } = legs}
  <defs>
    <radialGradient id={`${id}-toe`} cx="0.5" cy="0.3" r="0.75">
      <stop class="toe-top" offset="0" />
      <stop class="toe-end" offset="1" />
    </radialGradient>
    <radialGradient
      id={`${id}-wing`}
      gradientUnits="userSpaceOnUse"
      cx={n1(lit.x)}
      cy={n1(lit.y)}
      r={n1(lit.reach)}
    >
      <stop class="near-light" offset="0" />
      <stop class="in-light" offset="0.34" />
      <stop class="off-light" offset="0.68" />
      <stop class="no-light" offset="1" />
    </radialGradient>
    <clipPath id={`${id}-skin`}><path d={wing.skin} /></clipPath>
  </defs>
  {@render leg(legs.rear, "rear")}
  <path fill={`url(#${id}-wing)`} d={wing.skin} />
  <g clip-path={`url(#${id}-skin)`}>
    {#each wing.folds.slice(0, 2) as fold, i (i)}
      <path class="fold" class:second={i === 1} d={fold} />
    {/each}
    <path class="veins" d={wing.veins} />
    <path class="hem" d={wing.hem} />
    {#each wing.fingers as finger (finger)}
      {#each wing.shadows as far (far)}
        <path
          class="shadow"
          stroke-width={n1(far * 2.6)}
          transform={`translate(${n1(far)} ${n1(far)})`}
          d={finger}
        />
      {/each}
    {/each}
  </g>
  {#each wing.fingers as finger (finger)}
    <path class="bone" d={finger} />
    <path class="bone-lit" transform="translate(-.8 -1.2)" d={finger} />
  {/each}
  <path class="bone arm" d={wing.arm} />
  <path
    class="bone-lit arm"
    transform={`translate(${n1(-3 * unit)} 0)`}
    d={wing.arm}
  />
  <path class="claw" d={wing.claw} />
  {@render leg(legs.fore, "fore")}
{/if}

<style>
  .hide {
    fill: var(--hide);
  }
  .tuft.far {
    fill: oklch(from var(--mane) 0.3 0.12 h);
  }
  .tuft.near {
    fill: oklch(from var(--mane) 0.43 0.15 h);
  }
  .tuft.gold {
    fill: oklch(from var(--colour-accent) 0.62 0.11 h);
  }
  .tuft.leaf {
    fill: oklch(from var(--colour-success) 0.52 0.1 h);
  }
  .belly {
    fill: oklch(from var(--colour-accent) 0.6 0.07 h);
    opacity: 0.3;
  }
  .plates {
    fill: none;
    stroke: var(--dark);
    stroke-width: 1.4;
    opacity: 0.4;
  }

  /* The hide's own colour shows through its scales: darker where they turn away, lighter where they face the light. */
  .scales {
    fill: var(--dark);
    stroke: var(--dark);
    stroke-width: 0.8;
    stroke-opacity: 0.42;
  }
  .s0 {
    fill-opacity: 0.62;
  }
  .s1 {
    fill-opacity: 0.44;
  }
  .s2 {
    fill-opacity: 0.24;
  }
  .s3 {
    fill-opacity: 0.06;
  }
  .s4,
  .s5,
  .s6 {
    fill: var(--lit);
  }
  .s4 {
    fill-opacity: 0.08;
  }
  .s5 {
    fill-opacity: 0.18;
  }
  .s6 {
    fill-opacity: 0.31;
  }
  .warm {
    fill: oklch(from var(--colour-accent) 0.72 0.15 h);
    opacity: 0.14;
  }
  .under,
  .lit-edge {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.8 0.14 h);
    stroke-width: 1.8;
    opacity: 0.55;
  }

  .fin {
    fill: var(--fin);
    stroke: oklch(from var(--fin) 0.75 0.1 h);
    stroke-width: 1.2;
  }
  .rays {
    fill: none;
    stroke: oklch(from var(--fin) 0.8 0.1 h);
    stroke-linecap: round;
    opacity: 0.8;
  }

  mask {
    mask-type: alpha;
  }
  .unseen {
    stop-color: var(--colour-text);
    stop-opacity: 0;
  }
  .seen {
    stop-color: var(--colour-text);
  }
  .tucked {
    fill: none;
    stroke: var(--dark);
    stroke-width: 5;
    stroke-linecap: round;
    opacity: 0.45;
  }
  .leg .lit-edge {
    stroke: oklch(from var(--colour-accent) 0.74 0.14 calc(h - 12));
    stroke-width: 2;
    opacity: 0.6;
  }
  .claw {
    fill: var(--cream);
  }
  .toe-top {
    stop-color: oklch(from var(--colour-risk) 0.5 0.15 h);
  }
  .toe-end {
    stop-color: oklch(from var(--colour-risk) 0.28 0.09 h);
  }

  .near-light {
    stop-color: oklch(from var(--colour-accent) 0.76 0.15 h);
  }
  .in-light {
    stop-color: oklch(from var(--colour-accent) 0.58 0.14 calc(h - 9));
  }
  .off-light {
    stop-color: oklch(from var(--colour-accent) 0.4 0.11 calc(h - 20));
  }
  .no-light {
    stop-color: oklch(from var(--colour-risk) 0.24 0.07 h);
  }
  .fold {
    fill: var(--dark);
    opacity: 0.2;
  }
  .fold.second {
    opacity: 0.08;
  }
  .veins,
  .hem,
  .shadow,
  .bone,
  .bone-lit {
    fill: none;
    stroke-linecap: round;
  }
  .veins {
    stroke: oklch(from var(--colour-risk) 0.34 0.1 calc(h + 6));
    stroke-width: 1.1;
    opacity: 0.38;
  }
  .hem {
    stroke: oklch(from var(--colour-accent) 0.78 0.13 h);
    stroke-width: 1.6;
    opacity: 0.55;
  }
  .shadow {
    stroke: oklch(from var(--colour-risk) 0.16 0.05 h);
    opacity: 0.13;
  }
  .bone {
    stroke: oklch(from var(--colour-risk) 0.3 0.09 h);
    stroke-width: 6;
  }
  .bone.arm {
    stroke: oklch(from var(--colour-risk) 0.42 0.12 h);
    stroke-width: 14;
  }
  .bone-lit {
    stroke: oklch(from var(--colour-risk) 0.62 0.14 calc(h + 12));
    stroke-width: 1.6;
    opacity: 0.55;
  }
  .bone-lit.arm {
    stroke: oklch(from var(--colour-risk) 0.66 0.14 calc(h + 8));
    stroke-width: 3.5;
    opacity: 0.5;
  }
</style>
