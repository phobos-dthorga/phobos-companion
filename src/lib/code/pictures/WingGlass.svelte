<!-- What the open wing and the folded one are both made of (0.239.0): a strip's panes, its marks, a claw and a bone. -->
<script module lang="ts">
  import { n1 } from "../../shell/drawing";
  import {
    arrowsPath,
    crossPath,
    starPath,
    type Mark,
    type Pane,
    type Strip,
  } from "./wingGlass";
  import type { Claw } from "./wingShapes";

  export { boned, clawed, haloed, marked, panes };

  export const n2 = (value: number) => Math.round(value * 100) / 100;
  /** How much of its own light a pane lets through, over the deep colour under it. */
  export const solid = (level: number) => 0.1 + 0.9 * Math.pow(level, 0.95);
  /** Only the brighter panes glow past their lead. */
  export const glows = (pane: Pane) => !pane.clear && pane.level > 0.3;

  const joined = (parts: Pane[]) => parts.map((part) => part.d).join("");
</script>

{#snippet boned(one: {
  shape: string;
  shade: string;
  shine: string;
  rib?: boolean;
})}
  <path class="bone" class:rib={one.rib} d={one.shape} />
  {#if !one.rib}
    <path class="shade" d={one.shade} />
    <path class="shine" d={one.shine} />
  {/if}
{/snippet}

<!-- The outline of the file pointed at or shown, over a darker one so it is seen on any glass. -->
{#snippet haloed(d: string, filled: boolean)}
  <path class="halo under" {d} />
  <path class="halo" class:filled {d} />
{/snippet}

{#snippet clawed(one: Claw)}
  <path class="claw" d={one.d} />
  <path class="claw shaded" d={one.shaded} />
{/snippet}

{#snippet panes(strip: Strip, light: string, deep: string, named: string)}
  {@const clear = strip.lit.filter((pane) => pane.clear)}
  {@const coloured = strip.lit.filter((pane) => !pane.clear)}
  {#if clear.length > 0}
    <path class="clear" class:empty={!strip.file.binary} d={joined(clear)} />
  {/if}
  {#if coloured.length > 0}
    <path d={joined(coloured)} fill={deep} />
    {#each coloured as pane, i (i)}
      <path
        id={named && glows(pane) ? `${named}-${i}` : undefined}
        d={pane.d}
        fill={light}
        fill-opacity={n2(solid(pane.level))}
      />
      {#if pane.level > 0.45}
        <path class="hot" d={pane.d} opacity={n2((pane.level - 0.45) * 0.52)} />
      {/if}
    {/each}
  {/if}
  {#if strip.broken.length > 0}
    <path
      class="broken"
      class:whole={strip.file.change === "removed"}
      d={strip.broken.join("")}
    />
    {#if strip.cracks}<path class="crack" d={strip.cracks} />{/if}
  {/if}
{/snippet}

{#snippet marked(mark: Mark)}
  {#if mark.kind === "added"}
    <path class="star" d={starPath(mark)} />
  {:else if mark.kind === "renamed"}
    <path class="arrows under" d={arrowsPath(mark)} />
    <path class="arrows" d={arrowsPath(mark)} />
  {:else if mark.kind === "removed"}
    <path class="cross under" d={crossPath(mark)} />
    <path class="cross" d={crossPath(mark)} />
  {:else}
    {@const { x, y, r } = mark}
    <circle class="disc" cx={n1(x)} cy={n1(y)} r={n1(r)} />
    {#each r < 7 ? [0.36] : [0.62, 0.28] as size (size)}
      <circle class="ring" cx={n1(x)} cy={n1(y)} r={n1(r * size)} />
    {/each}
  {/if}
{/snippet}

<style>
  .hot {
    fill: oklch(from var(--colour-accent) 0.97 0.06 calc(h + 14));
  }
  .clear {
    fill: oklch(from var(--colour-comparison) 0.8 0.09 h);
  }
  .clear.empty {
    opacity: 0.34;
  }
  .broken {
    fill: color-mix(in oklab, var(--lead), var(--colour-risk) 13%);
    stroke: oklch(from var(--colour-risk) 0.58 0.12 h);
    stroke-width: 0.9;
    stroke-opacity: 0.75;
  }
  .broken.whole {
    fill: none;
    stroke-width: 1.4;
    stroke-opacity: 1;
    stroke-dasharray: 5 3;
  }
  .crack {
    fill: none;
    stroke: oklch(from var(--colour-risk) 0.7 0.13 h);
    stroke-width: 0.9;
    stroke-opacity: 0.8;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .bone {
    fill: oklch(from var(--colour-risk) 0.57 0.165 calc(h - 1));
    stroke: var(--hide-deep);
    stroke-width: 1.1;
    stroke-linejoin: round;
  }
  .bone.rib {
    fill: oklch(from var(--colour-risk) 0.4 0.12 h);
  }
  .shine {
    fill: var(--hide-light);
    opacity: 0.8;
  }
  .shade {
    fill: var(--hide-deep);
    opacity: 0.5;
  }
  .claw {
    fill: var(--cream);
    stroke: var(--hide-deep);
    stroke-width: 0.9;
    stroke-linejoin: round;
  }
  .claw.shaded {
    fill: oklch(from var(--colour-accent) 0.7 0.085 calc(h - 14));
    stroke: none;
  }
  .star {
    fill: var(--cream);
    stroke: var(--lead);
    stroke-width: 1.4;
    stroke-linejoin: round;
  }
  .arrows,
  .cross {
    fill: none;
    stroke: var(--cream);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .cross {
    stroke: var(--colour-risk);
    stroke-width: 2.6;
  }
  .arrows.under,
  .cross.under {
    stroke: var(--lead);
    stroke-width: 6;
  }
  .disc {
    fill: oklch(from var(--colour-comparison) 0.84 0.1 h);
    stroke: var(--lead);
    stroke-width: 2;
  }
  .ring {
    fill: none;
    stroke: var(--lead);
    stroke-width: 1.5;
  }
  .halo {
    fill: none;
    stroke: var(--cream);
    stroke-width: 2.6;
    stroke-linejoin: round;
  }
  .halo.filled {
    fill: oklch(from var(--colour-accent) 0.97 0.05 h / 0.36);
  }
  .halo.under {
    stroke: var(--lead);
    stroke-width: 6;
  }
</style>
