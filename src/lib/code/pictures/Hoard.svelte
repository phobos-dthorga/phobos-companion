<script lang="ts">
  import { n1 } from "../../shell/drawing";
  import { textScale } from "../../theme/textSize";
  import {
    foldedHoard,
    openHoard,
    type NamedStone,
    type PlacedGem,
  } from "./hoard";
  import HoardDragon from "./HoardDragon.svelte";
  import { stretchedDragon } from "./hoardDragon";
  import HoardGem from "./HoardGem.svelte";
  import HoardHead from "./HoardHead.svelte";
  import HoardMarks from "./HoardMarks.svelte";
  import HoardPaints from "./HoardPaints.svelte";
  import type { PictureProps } from "./types";

  /**
   * A change to the code as a dragon's hoard (0.239.0): every file a gem as large as its lines are many, piled by folder, the dragon
   * round them. Folded, the same hoard lies low over the code, with the gem of the file shown held up in the light. What each part means
   * and where it lies is worked out in hoard.ts; every colour comes from the theme's roles.
   */
  let {
    model,
    groupNames,
    groupFacts,
    width,
    height,
    folded,
    chosen,
    over,
    onopen,
    onover,
  }: PictureProps = $props();
  const id = $props.id();

  /** A text's width in the display face its names are written in, their letters a little apart. */
  const SPACED = 0.02;
  const measure = (() => {
    const pen = document.createElement("canvas").getContext("2d");
    const face = getComputedStyle(document.documentElement).getPropertyValue(
      "--font-display",
    );
    return (text: string, size: number) => {
      if (!pen) return text.length * size * 0.6;
      pen.font = `600 ${size}px ${face || "serif"}`;
      return pen.measureText(text).width + text.length * size * SPACED;
    };
  })();

  let svg = $state<SVGSVGElement>();

  // Each on its own, so that pointing at a file, which hands every prop down afresh, never works the picture out again.
  const change = $derived(model);
  const names = $derived(groupNames);
  const shown = $derived(chosen);
  const wide = $derived(width);
  const high = $derived(height);
  const slim = $derived(folded);

  /** Folding is told a moment before the stage's new height is: until both agree there is nothing worth working out. */
  const SLIM_UNDER = 200;
  const asked = $derived.by(() => {
    if (!svg || slim !== high < SLIM_UNDER) return null;
    // The totals over it go from a block to a line in a narrow window; ChangePicture's style says which.
    const totals = getComputedStyle(svg).getPropertyValue("--totals").trim();
    return {
      model: change,
      names,
      width: wide,
      height: high,
      totalsInLine: totals === "line",
      letters: textScale(),
      measure,
    };
  });
  const open = $derived(asked && !slim ? openHoard(asked) : null);
  const stretched = $derived(slim ? stretchedDragon(wide) : null);
  const strip = $derived(asked && slim ? foldedHoard(asked, shown) : null);

  /** The gem pointed at, whose edge is drawn again over all the others, so that it shows whole in a crowded pile. */
  const lit = $derived.by(() => {
    if (over === null) return null;
    if (strip?.held?.part.path === over) return strip.held;
    const gems = (open ?? strip)?.gems;
    return gems?.find((gem) => gem.part.path === over) ?? null;
  });

  /** The file a place in the picture stands for: its gem, or the room round a small one. */
  function fileAt(event: Event): number | null {
    const place = (event.target as Element).closest("[data-file], [data-near]");
    const { file, near } = (place as SVGElement | null)?.dataset ?? {};
    const index = file ?? near;
    return index === undefined ? null : Number(index);
  }
  function pressed(event: MouseEvent) {
    const index = fileAt(event);
    if (index !== null) onopen(index);
  }
  function pointed(event: PointerEvent) {
    const index = fileAt(event);
    const path =
      change.files.find((file) => file.index === index)?.path ?? null;
    if (path !== over) onover(path);
  }
</script>

{#snippet halos(
  gems: readonly PlacedGem[],
  times: number,
  more: number,
  waking = false,
)}
  <g class="light" class:waking>
    {#each gems as gem (gem.file)}
      <circle
        cx={n1(gem.x)}
        cy={n1(gem.y)}
        r={n1(gem.size * times + more)}
        fill={`url(#${id}-halo-${gem.colour})`}
      />
    {/each}
  </g>
{/snippet}

<!-- The light each gem lays on something flat: the stone under it, the wet floor. -->
{#snippet pools(
  gems: readonly PlacedGem[],
  y: number,
  times: number,
  more: number,
  deep: number,
)}
  {#each gems as gem (gem.file)}
    <ellipse
      cx={n1(gem.x)}
      cy={y}
      rx={n1(gem.size * times + more)}
      ry={deep}
      fill={`url(#${id}-halo-${gem.colour})`}
    />
  {/each}
{/snippet}

{#snippet named({ slab, lines, group }: NamedStone, held: boolean)}
  <g class="stone" class:held>
    <title>{names[group]}: {groupFacts[group]}</title>
    <path fill={`url(#${id}-stone)`} class="face" d={slab.face} />
    <path class="top" d={slab.top} />
    {#each slab.hewn as d, i (i)}<path class={`hewn h${i}`} {d} />{/each}
    <path class="lip" d={slab.lip} />
    {#each lines as line (line.y)}
      <text x={n1(slab.x)} y={n1(line.y)} text-anchor="middle">{line.text}</text
      >
    {/each}
  </g>
{/snippet}

<!-- Room round a small gem that answers for it too: under every gem, so that none loses any of its own. -->
{#snippet answers(gems: readonly PlacedGem[])}
  {#each gems.filter((gem) => gem.answers > gem.size + 1) as gem (gem.file)}
    <circle
      class="near"
      data-near={gem.part.index}
      cx={n1(gem.x)}
      cy={n1(gem.y)}
      r={n1(gem.answers)}
    />
  {/each}
{/snippet}

{#snippet ring({ x, y, piece }: PlacedGem, held: boolean)}
  <g class="ring" class:held transform={`translate(${n1(x)} ${n1(y)})`}>
    {#if piece.shape === "pearl"}
      <circle r={n1(piece.size)} />
    {:else}
      <path d={piece.shape === "stone" ? piece.edge : piece.outside} />
    {/if}
  </g>
{/snippet}

<!-- The list beside it is its equal for the keyboard and for reading aloud; it is hidden from both by what shows it. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<svg
  bind:this={svg}
  class="hoard"
  class:folded
  viewBox={`0 0 ${width} ${height}`}
  style:--name-size={`${(open ?? strip)?.nameSize ?? 13}px`}
  onclick={pressed}
  onpointerover={pointed}
  onpointerleave={() => onover(null)}
>
  <HoardPaints {id} />

  {#if open}
    {@const { floor, heart, dragon, gems } = open}
    <circle
      class="light room"
      cx={n1(heart)}
      cy={n1(floor * 0.8)}
      r={n1(width * 0.46)}
      fill={`url(#${id}-gold)`}
    />
    <g class="wall">
      {#each open.wall as face (face.d)}
        <path
          class={`w${face.tone}`}
          style:--g={`var(--of-${face.colour})`}
          d={face.d}
        />
      {/each}
    </g>
    {#each open.teeth as teeth, i (i)}
      <path class="roof" class:near-roof={i === 1} d={teeth} />
    {/each}
    <HoardDragon
      {id}
      creature={dragon.creature}
      fin={dragon.fin}
      legs={dragon}
      lit={{
        x: heart,
        y: floor * 0.92,
        reach: Math.max(floor * 1.15, width * 0.42),
      }}
    />
    <circle
      class="light on-hide"
      cx={n1(heart)}
      cy={n1(floor * 0.9)}
      r={n1(floor * 0.95)}
      fill={`url(#${id}-gold)`}
    />
    <HoardHead {id} head={dragon.head} />
    <rect y={height - 60} {width} height="60" fill={`url(#${id}-water)`} />
    <g class="light on-water">{@render pools(gems, height - 28, 3, 12, 22)}</g>
    {#each open.ripples as ripple, i (i)}
      <path
        class="ripple"
        style:--g={`var(--of-${ripple.colour})`}
        d={ripple.d}
      />
    {/each}
    {#each open.stones as stone (stone.group)}
      {@render named(stone, false)}
    {/each}
    {#key change}
      <g class="light on-stone">
        {@render pools(gems, floor + 1, 1.5, 4, 9)}
      </g>
      {@render halos(gems, 2.1, 10, true)}
      {@render answers(gems)}
      {#each gems as gem (gem.file)}
        <HoardGem
          {gem}
          {id}
          over={over === gem.part.path}
          late={Math.round((gem.x / width) * 420)}
        />
      {/each}
      <g class="motes">
        {#each open.motes as mote, i (i)}
          <circle
            cx={n1(mote.x)}
            cy={n1(mote.y)}
            r={n1(mote.r)}
            opacity={n1(mote.faint)}
          />
        {/each}
      </g>
      <g class="waking last"><HoardMarks {id} marks={open.marks} /></g>
    {/key}
    {#if lit}{@render ring(lit, false)}{/if}
  {:else if strip && stretched}
    {@const { floor, held, gems } = strip}
    <g class="behind">
      <HoardDragon {id} creature={stretched.creature} fin={stretched.fin} />
    </g>
    <HoardHead {id} head={stretched.head} />
    {#if held}
      <path class="shaft" fill={`url(#${id}-shaft)`} d={held.shaft} />
    {/if}
    {@render halos(held ? [...gems, held] : gems, 1.7, 4)}
    {#each strip.stones as stone (stone.group)}
      {@render named(stone, stone.group === held?.group)}
    {/each}
    {@render answers(gems)}
    <g class="others">
      {#each gems as gem (gem.file)}
        <HoardGem {gem} {id} over={over === gem.part.path} />
      {/each}
    </g>
    {#if held}
      <HoardGem gem={held} {id} over={false} holding={held.holding} />
      <!-- On the stone below it, pointing up at it. -->
      <path class="pointer" d={`M${n1(held.x)} ${n1(floor - 5)}l7 10h-14z`} />
    {/if}
    <HoardMarks {id} marks={strip.marks} low />
    {#if lit}{@render ring(lit, lit === held)}{/if}
  {/if}
</svg>

<style>
  /* The hoard's own colours, each worked out from a role of the theme, so a chosen theme colours it too. */
  .hoard {
    --fin: var(--colour-band-3, var(--colour-series-1));
    --teal: var(--colour-band-2, var(--colour-observed));
    --green: var(--colour-band-1, var(--colour-series-3));
    --of-code: color-mix(in oklab, var(--green), var(--colour-success) 42%);
    --of-data: var(--fin);
    --of-words: var(--teal);
    --of-other: oklch(from var(--colour-accent) 0.8 0.14 calc(h + 6));
    --of-gone: var(--colour-risk);
    --hide: oklch(from var(--colour-risk) 0.37 0.125 h);
    --lit: oklch(from var(--colour-risk) 0.74 0.17 calc(h + 8));
    --rust: color-mix(in oklab, var(--hide), var(--green) 42%);
    --mane: oklch(from var(--colour-comparison) 0.42 0.14 h);
    --gold: oklch(from var(--colour-accent) 0.86 0.13 calc(h + 12));
    --cream: oklch(from var(--colour-accent) 0.88 0.05 h);
    --dark: oklch(from var(--colour-canvas) calc(l - 0.05) c h);
    display: block;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      color-mix(in oklab, var(--colour-canvas), var(--colour-surface) 40%),
      var(--colour-canvas) 60%,
      var(--dark)
    );
  }

  /* The light the gems give, laid over whatever is behind it. */
  .light {
    mix-blend-mode: screen;
    pointer-events: none;
  }
  .room {
    opacity: 0.55;
  }
  .on-hide {
    opacity: 0.5;
  }
  .on-water {
    opacity: 0.32;
  }
  .on-stone {
    opacity: 0.8;
  }

  /* The cave. */
  .wall path {
    fill: var(--g);
    stroke: var(--dark);
    stroke-width: 0.7;
    stroke-opacity: 0.35;
  }
  .w1 {
    fill-opacity: 0.035;
  }
  .w2 {
    fill-opacity: 0.07;
  }
  .w3 {
    fill-opacity: 0.115;
  }
  .w4 {
    fill-opacity: 0.17;
  }
  .w5 {
    fill-opacity: 0.24;
  }
  .roof {
    fill: color-mix(
      in oklab,
      var(--colour-canvas),
      var(--colour-surface-soft) 34%
    );
  }
  .near-roof {
    fill: color-mix(in oklab, var(--dark), var(--colour-surface) 40%);
  }
  .ripple {
    fill: none;
    stroke: oklch(from var(--g) 0.7 c h);
    stroke-width: 1.2;
    stroke-linecap: round;
    opacity: 0.3;
  }
  .motes {
    fill: var(--gold);
    pointer-events: none;
  }

  /* The stones the piles lie on, with their names. */
  .top {
    fill: oklch(from var(--colour-surface-soft) 0.3 c h);
  }
  .lip {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.72 0.08 h);
    stroke-width: 1.2;
    opacity: 0.7;
  }
  .hewn {
    fill: var(--dark);
    opacity: 0.22;
  }
  .hewn.h0 {
    fill: var(--colour-line);
    opacity: 0.2;
  }
  .hewn.h2 {
    opacity: 0.34;
  }
  text {
    fill: var(--colour-text);
    font: 600 var(--name-size) var(--font-display);
    letter-spacing: 0.02em;
    paint-order: stroke;
    stroke: var(--dark);
    stroke-width: 3px;
    stroke-linejoin: round;
  }
  .held .face {
    fill: oklch(from var(--colour-accent) 0.36 0.07 h);
  }
  .held .lip {
    stroke: var(--gold);
    stroke-width: 2.4;
    opacity: 1;
  }

  .near {
    fill: transparent;
    cursor: pointer;
  }
  .ring,
  .shaft,
  .pointer {
    pointer-events: none;
  }
  /* As much larger as the gem it goes round, in HoardGem.svelte; the one in hand stays in its setting. */
  .ring * {
    fill: none;
    stroke: var(--colour-text);
    stroke-width: 2.2;
    stroke-linejoin: round;
    transform: scale(1.14);
  }
  .ring.held * {
    transform: none;
  }
  /* Folded away: the dragon and the other gems stand back from the one in hand. */
  .behind {
    opacity: 0.62;
  }
  .others {
    filter: brightness(0.8) saturate(0.92);
  }
  .folded text {
    stroke-width: 2.5px;
  }
  .pointer {
    fill: var(--gold);
    stroke: var(--dark);
    stroke-width: 1.4;
    stroke-linejoin: round;
  }

  /* It lights up once as it opens. */
  @media (prefers-reduced-motion: no-preference) {
    .waking {
      animation: hoard-glow 850ms ease-out backwards;
    }
    .waking.last {
      animation: hoard-glow 260ms ease-out 600ms backwards;
    }
  }
  @keyframes hoard-glow {
    from {
      opacity: 0;
    }
  }
</style>
