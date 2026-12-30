<svelte:options namespace="svg" />

<script lang="ts">
  import { n1 } from "../../shell/drawing";
  import { floorCopy, type RoseWindow } from "./rose";
  import { glassOf } from "./roseColours";
  import type { Lancet } from "./roseHall";

  /**
   * The hall behind the rose window (0.239.0): its wall, vault, floor and tall windows, where `roseHall.ts` says. The glass it throws on
   * the floor, and the blurs, are the rose's own, under the same `id`.
   */
  let { drawn, id }: { drawn: RoseWindow; id: string } = $props();
  const hall = $derived(drawn.hall);
  const rose = $derived(drawn.rose);
  const width = $derived(drawn.width);
  const deep = $derived(drawn.height - hall.ground);
  const ref = (name: string) => `url(#${id}-${name})`;

  /** The glass that lights the pillars on one side: the two petals reaching furthest that way. */
  function besideGlass(away: -1 | 1): [string, string] {
    const [near, next] = [...rose.petals].sort(
      (a, b) => away * (Math.cos(b.middle) - Math.cos(a.middle)),
    );
    const first = glassOf(near!.group, near!.along);
    return [first, next ? glassOf(next.group, next.along) : first];
  }
</script>

{#snippet pillarLight(name: string, away: -1 | 1)}
  {@const [near, next] = besideGlass(away)}
  <linearGradient
    id={`${id}-${name}`}
    x1={away < 0 ? 0 : 1}
    x2={away < 0 ? 1 : 0}
    style:--near={near}
    style:--next={next}
  >
    <stop class="pillar-dark" offset="0" />
    <stop class="pillar" offset="0.45" />
    <stop class="pillar-lit" offset="0.86" />
    <stop class="pillar-edge" offset="1" />
  </linearGradient>
{/snippet}

<!-- A tall window's glass, in its frame's opening. -->
{#snippet tallGlass(lancet: Lancet)}
  {@const name = `${id}-${lancet.side}`}
  <clipPath id={`${name}-head`}><path d={lancet.headClip} /></clipPath>
  <g
    clip-path={`url(#${name}-head)`}
    style:--glass={lancet.lights[0]
      ? glassOf(lancet.lights[0].group)
      : "var(--deep)"}
  >
    {#each lancet.head as piece, i (i)}<path
        class="unlit"
        style:--l={piece.light}
        d={piece.d}
      />{/each}
  </g>
  {#each lancet.lights as light, i (light.group)}
    <clipPath id={`${name}-${i}`}
      ><rect
        x={n1(light.x)}
        y={n1(light.y)}
        width={n1(light.width)}
        height={n1(light.lit)}
      /></clipPath
    >
    <g clip-path={`url(#${name}-${i})`} style:--glass={glassOf(light.group)}>
      {#each light.glass as piece, k (k)}<path
          class="quarry"
          class:clear={light.clear}
          style={`--l:${piece.light};--t:${piece.turn}`}
          d={piece.d}
        />{/each}
    </g>
  {/each}
{/snippet}

<defs>
  {@render pillarLight("pillar-left", -1)}
  {@render pillarLight("pillar-right", 1)}
  <linearGradient id={`${id}-floor`} x1="0" x2="0" y1="0" y2="1">
    <stop class="floor" offset="0" />
    <stop class="night" offset="1" />
  </linearGradient>
  <clipPath id={`${id}-ground`}
    ><rect y={n1(hall.ground)} {width} height={n1(deep + 2)} /></clipPath
  >
  <!-- Drawn twice, each time in a stroke of its own, so it has none here. -->
  <path id={`${id}-courses`} d={hall.courses} />
</defs>
<use class="course" href={`#${id}-courses`} />
<use
  class="course bright"
  transform="translate(1 1.4)"
  href={`#${id}-courses`}
/>
<path class="stone-glint" d={hall.glints} />
<path class="rib" stroke-width={n1(rose.radius * 0.05)} d={hall.ribs} />
<path class="rib bright" stroke-width={n1(rose.radius * 0.012)} d={hall.ribs} />
<rect y={n1(hall.ground)} {width} height={n1(deep)} fill={ref("floor")} />
<g clip-path={ref("ground")}>
  <g
    class="glow"
    filter={ref("soft-floor")}
    opacity="0.95"
    transform={floorCopy(drawn)}><use href={`#${id}-glass`} /></g
  >
  <path class="tiles" d={hall.tiles} />
</g>
<path class="skirting" d={`M0 ${n1(hall.ground)}H${width}`} />
{#each hall.shafts as shaft (shaft.side)}
  {@const fill = ref(`pillar-${shaft.side}`)}
  {#each shaft.bars as bar, i (i)}<rect
      x={n1(bar.x)}
      y={n1(shaft.top)}
      width={n1(bar.width)}
      height={n1(shaft.base - shaft.top)}
      {fill}
    />{/each}
  <path class="cap" d={shaft.caps} {fill} />
{/each}
{#each hall.lancets as lancet (lancet.side)}
  {@const [outer, roll, groove, frame] = lancet.stones}
  <path class="frame" d={outer} />
  <path class="frame roll" d={roll} />
  <path class="frame groove" d={groove} />
  <path class="frame opening" d={frame} />
  <path class="sill" d={lancet.sill} />
{/each}
<g id={`${id}-tall`}>
  {#each hall.lancets as lancet (lancet.side)}{@render tallGlass(lancet)}{/each}
</g>
{#each hall.lancets as lancet (lancet.side)}
  {#each lancet.lights as light (light.group)}
    {#if light.height > light.lit}
      <rect
        class="dark"
        style:--l="0.195"
        x={n1(light.x)}
        y={n1(light.y + light.lit)}
        width={n1(light.width)}
        height={n1(light.height - light.lit)}
      />
      <path class="crack" d={light.cracks} />
    {/if}
    <rect
      class="lead"
      stroke-width="2.4"
      x={n1(light.x)}
      y={n1(light.y)}
      width={n1(light.width)}
      height={n1(light.height)}
    />
  {/each}
  <path class="bars" d={lancet.bars} />
{/each}
<!-- Always here, so that windows which gain their room later do not open again. -->
<g class="glow screen">
  {#if hall.lancets.length > 0}
    <use href={`#${id}-tall`} filter={ref("soft")} opacity="0.34" />
    <use href={`#${id}-tall`} filter={ref("wide")} opacity="0.5" />
    <g filter={ref("wide")} opacity="0.2">
      {#each hall.lancets as lancet (lancet.side)}
        {#each lancet.lights as light (light.group)}<path
            style:fill={glassOf(light.group)}
            d={light.fall}
          />{/each}
      {/each}
    </g>
  {/if}
</g>

<style>
  .screen {
    mix-blend-mode: screen;
  }

  /* What was lost, as in the rose's own panes. */
  .dark {
    fill: oklch(from var(--colour-risk) var(--l) 0.1 h);
  }
  .crack {
    fill: none;
    stroke: oklch(from var(--colour-risk) 0.58 0.16 h);
    stroke-width: 1;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .lead {
    fill: none;
    stroke: var(--leading);
    stroke-linejoin: round;
  }

  .course {
    fill: none;
    stroke: var(--night);
    stroke-opacity: 0.5;
    stroke-width: 1.6;
  }
  .course.bright {
    stroke: color-mix(in oklab, var(--stone-lit), var(--colour-band-3) 24%);
    stroke-opacity: 0.26;
    stroke-width: 0.8;
  }
  .stone-glint {
    fill: var(--stone-lit);
    fill-opacity: 0.13;
  }
  .rib {
    fill: none;
    stroke: color-mix(in oklab, var(--night), var(--stone) 70%);
  }
  .rib.bright {
    stroke: color-mix(in oklab, var(--stone), var(--colour-band-3) 24%);
  }
  .tiles {
    fill: none;
    stroke: var(--night);
    stroke-opacity: 0.55;
    stroke-width: 1.2;
  }
  .skirting {
    stroke: var(--night);
    stroke-opacity: 0.8;
    stroke-width: 3;
  }
  .cap {
    stroke: var(--night);
    stroke-width: 1;
  }
  .frame {
    fill: color-mix(in oklab, var(--stone), var(--night) 45%);
    stroke: var(--night);
    stroke-width: 2.4;
  }
  .frame.roll {
    fill: none;
    stroke: color-mix(in oklab, var(--stone-lit), var(--colour-band-3) 18%);
    stroke-width: 2.2;
  }
  .frame.groove {
    fill: none;
    stroke-width: 3;
  }
  .frame.opening {
    fill: var(--leading);
    stroke: color-mix(in oklab, var(--stone-lit), var(--colour-accent) 22%);
  }
  .sill {
    fill: color-mix(in oklab, var(--stone-lit), var(--stone) 40%);
    stroke: var(--night);
    stroke-width: 1.5;
  }
  .unlit {
    fill: oklch(from var(--glass) var(--l) 0.075 h);
    stroke: var(--leading);
    stroke-width: 1.5;
  }
  .quarry {
    fill: oklch(from var(--glass) var(--l) 0.165 calc(h + var(--t)));
    stroke: var(--leading);
    stroke-width: 1.1;
  }
  .quarry.clear {
    fill: color-mix(
      in oklab,
      var(--colour-text) 34%,
      color-mix(in oklab, var(--glass), var(--colour-canvas) 48%)
    );
  }
  .bars {
    fill: none;
    stroke: color-mix(in oklab, var(--stone-lit), var(--colour-accent) 30%);
    stroke-width: 1.8;
  }
  .night {
    stop-color: var(--night);
  }
  .floor {
    stop-color: color-mix(
      in oklab,
      var(--colour-surface),
      var(--colour-band-3) 16%
    );
  }
  .pillar-dark {
    stop-color: var(--night);
  }
  .pillar {
    stop-color: color-mix(in oklab, var(--night), var(--stone) 80%);
  }
  .pillar-lit {
    stop-color: color-mix(in oklab, var(--stone-lit), var(--near) 38%);
  }
  .pillar-edge {
    stop-color: color-mix(in oklab, var(--stone), var(--next) 20%);
  }

  @media (prefers-reduced-motion: no-preference) {
    .glow {
      animation: glow 900ms ease-out backwards;
    }
  }
  @keyframes glow {
    from {
      opacity: 0;
    }
  }
</style>
