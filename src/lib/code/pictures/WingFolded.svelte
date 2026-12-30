<script lang="ts">
  import { n1 } from "../../shell/drawing";
  import type { FoldedWing, RaisedStrip } from "./wingFolded";
  import { boned, clawed, haloed, marked, n2, panes } from "./WingGlass.svelte";
  import { each, stepOf, STEPS, toneAt } from "./wingTones";

  /** The wing closed over the code (0.239.0), all but what is pressed, with the file shown slid out of it. */
  let { wing, raised }: { wing: FoldedWing; raised: RaisedStrip | null } =
    $props();

  const id = $props.id();
  const url = (name: string) => `url(#${id}-${name})`;
  const { width, height } = $derived(wing);

  /** Neighbouring strips are never quite one colour: each takes one of three shades of its place. */
  const foldStep = (tone: number, i: number) =>
    stepOf(tone * 0.84 + ((i % 3) - 1) * 0.06);
</script>

<svg class="picture" viewBox={`0 0 ${width} ${height}`}>
  <defs>
    {#each each(wing.strips.map( (strip, i) => foldStep(strip.tone, i) )) as step (step)}
      <g
        style:--tone={toneAt(step / STEPS)}
        style:--tone-up={toneAt((step / STEPS + 1) / 2)}
      >
        {#each ["light", "deep"] as glass (glass)}
          <linearGradient
            id={`${id}-${glass}-${step}`}
            class={glass}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="26"
            x2="0"
            y2="82"
          >
            <stop class="flame" offset="0" />
            <stop class="gold" offset=".21" />
            <stop class="up" offset=".41" />
            <stop class="own" offset=".62" />
            <stop class="foot" offset="1" />
          </linearGradient>
        {/each}
      </g>
    {/each}
    <linearGradient id={`${id}-night`}>
      <stop class="night-mid" offset="0" />
      <stop class="night-near" offset=".6" />
      <stop class="night-far" offset="1" />
    </linearGradient>
    <linearGradient id={`${id}-arm`} x2="0" y2="1">
      <stop class="arm-mid" offset="0" />
      <stop class="arm-deep" offset="1" />
    </linearGradient>
    <filter
      id={`${id}-wide`}
      filterUnits="userSpaceOnUse"
      x="0"
      y="0"
      {width}
      {height}
    >
      <feGaussianBlur stdDeviation="9" />
    </filter>
  </defs>
  <rect {width} {height} fill={url("night")} />
  <g filter={url("wide")} opacity=".6">
    {#each wing.strips as strip, i (strip.file.index)}
      {#if strip.share > 0.2}
        <path
          d={strip.hit}
          fill={url(`light-${foldStep(strip.tone, i)}`)}
          opacity={n2(strip.share)}
        />
      {/if}
    {/each}
  </g>
  <g opacity={raised ? 0.8 : 1}>
    {#each wing.skins as skin (skin.group)}
      <path class="skin" d={skin.d} />
    {/each}
    {#each wing.strips as strip, i (strip.file.index)}
      {@const step = foldStep(strip.tone, i)}
      {@render panes(strip, url(`light-${step}`), url(`deep-${step}`), "")}
    {/each}
  </g>
  {#each wing.fingers as finger, i (i)}
    {@render clawed(finger.claw)}
    {@render boned(finger)}
  {/each}
  {@render clawed(wing.arm.tip)}
  <path d={wing.arm.shape} fill={url("arm")} />
  <path class="shade" d={wing.arm.shade} />
  <path class="scale" d={wing.arm.scales} />
  <path class="shine" d={wing.arm.shine} />
  {#each wing.strips as strip (strip.file.index)}
    {#each strip.marks as mark (mark.kind)}{@render marked(mark)}{/each}
  {/each}
  {#if raised}
    {@const step = foldStep(raised.tone, raised.run)}
    {#key raised.file.index}
      <g class="raised">
        <path class="skin" d={raised.hit} />
        {@render panes(raised, url(`light-${step}`), url(`deep-${step}`), "")}
        {@render haloed(raised.hit, false)}
        {#each raised.marks as mark (mark.kind)}{@render marked(mark)}{/each}
        {@render clawed(raised.pointer)}
      </g>
    {/key}
  {/if}
</svg>

<style>
  .night-near {
    stop-color: color-mix(
      in oklab,
      var(--colour-surface-soft),
      var(--colour-comparison) 14%
    );
  }
  .night-mid {
    stop-color: var(--colour-surface);
  }
  .night-far {
    stop-color: var(--night);
  }
  .light .flame {
    stop-color: oklch(from var(--amber) 0.76 0.165 calc(h - 14));
  }
  .light .gold {
    stop-color: oklch(from var(--amber) 0.87 0.15 h);
  }
  .light .up {
    stop-color: oklch(from var(--tone-up) 0.84 0.15 h);
  }
  .light .own {
    stop-color: oklch(from var(--tone) 0.82 0.15 h);
  }
  .light .foot {
    stop-color: oklch(from var(--tone) 0.66 0.15 h);
  }
  .deep .flame {
    stop-color: oklch(from var(--amber) 0.44 0.115 calc(h - 26));
  }
  .deep .gold {
    stop-color: oklch(from var(--amber) 0.49 0.115 calc(h - 4));
  }
  .deep .up {
    stop-color: oklch(from var(--tone-up) 0.47 0.115 h);
  }
  .deep .own {
    stop-color: oklch(from var(--tone) 0.45 0.115 h);
  }
  .deep .foot {
    stop-color: oklch(from var(--tone) 0.42 0.115 h);
  }
  .skin {
    fill: var(--lead);
  }
  .arm-mid {
    stop-color: oklch(from var(--colour-risk) 0.57 0.165 h);
  }
  .arm-deep {
    stop-color: oklch(from var(--colour-risk) 0.47 0.145 h);
  }
  .shine {
    fill: var(--hide-light);
    opacity: 0.8;
  }
  .shade {
    fill: var(--hide-deep);
    opacity: 0.5;
  }
  .scale {
    fill: none;
    stroke: var(--hide-deep);
    opacity: 0.6;
  }

  @media (prefers-reduced-motion: no-preference) {
    .raised {
      animation: rise 260ms ease-out backwards;
    }
  }
  @keyframes rise {
    from {
      transform: translateY(16px);
      opacity: 0;
    }
  }
</style>
