<script lang="ts">
  import { n1 } from "../../shell/drawing";
  import { textScale } from "../../theme/textSize";
  import { drawRose, type RoseWindow } from "./rose";
  import { glassOf, hideAt } from "./roseColours";
  import { drawFrieze, standForward, type Frieze } from "./roseFrieze";
  import RoseHall from "./RoseHall.svelte";
  import RoseHead from "./RoseHead.svelte";
  import type { Pane } from "./rosePanes";
  import type { PictureProps } from "./types";

  /**
   * A change as a rose window with a dragon round it (0.239.0): `rose.ts` says where everything lies, and this gives it its colours,
   * every one from a role of the theme; the hall behind it is `RoseHall.svelte`. Folded, the same panes stand in a row along the dragon's back. The glass is drawn once and
   * used again for its glow, its shine and its light on the floor. One element a file answers the pointer; the rest is decoration.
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
  const ref = (name: string) => `url(#${id}-${name})`;

  // Pointing at a file hands every prop down afresh, so each is taken on its own first: laying the picture out is the slow part, and
  // is done again only when the change, the room or the folding is another.
  const change = $derived(model);
  const words = $derived(groupNames);
  const facts = $derived(groupFacts);
  const wide = $derived(width);
  const high = $derived(height);
  const strip = $derived(folded);
  const shown = $derived(chosen);

  let svg = $state<SVGSVGElement>();
  // The page's totals go from a block to a line by a rule of its style; ChangePicture's style says which.
  const totalsInLine = $derived.by(() => {
    void [wide, high];
    if (!svg) return null;
    return getComputedStyle(svg).getPropertyValue("--totals").trim() === "line";
  });
  const scene = $derived(
    strip || totalsInLine === null
      ? null
      : drawRose(
          change,
          { names: words, facts },
          { width: wide, height: high, totalsInLine, letters: textScale() },
        ),
  );
  const frieze = $derived(strip ? drawFrieze(change, wide, high) : null);
  const standing = $derived(
    frieze ? standForward(change, frieze, shown) : null,
  );

  const panes = $derived<Pane[]>(
    scene
      ? scene.rose.petals.flatMap((petal) => petal.panes)
      : (frieze?.arches.map((arch) => arch.pane) ?? []),
  );
  const outlines = $derived(new Map(panes.map((pane) => [pane.path, pane.d])));
  const pointedAt = $derived.by(() => {
    if (over === null) return null;
    if (standing?.pane.path === over) return standing.pane.d;
    return outlines.get(over) ?? null;
  });
  const plateOver = $derived(
    scene?.dragon.plates.find((plate) => plate.path === over),
  );

  const fileAt = (event: Event): number | null => {
    const found = (event.target as Element).closest("[data-file]");
    return found ? Number(found.getAttribute("data-file")) : null;
  };
  function pointed(event: Event) {
    const index = fileAt(event);
    const path = index === null ? null : (change.files[index]?.path ?? null);
    if (path !== over) onover(path);
  }
  function pressed(event: Event) {
    const index = fileAt(event);
    if (index !== null) onopen(index);
  }
</script>

<!-- One pane's glass: what is drawn again for every glow. -->
{#snippet glass(pane: Pane, colour: string)}
  <g style:--glass={colour} stroke-width={pane.lead.edge}>
    {#each pane.lit as piece, i (i)}<path
        class="lit"
        class:clear={piece.clear}
        style={piece.clear
          ? undefined
          : `--l:${piece.light};--c:${piece.strength};--t:${piece.turn}`}
        d={piece.d}
      />{/each}
  </g>
{/snippet}

<!-- What lies over one pane's glass: what was lost, the lead, and its marks. -->
{#snippet leading(pane: Pane, pressable: boolean)}
  {#each pane.dark as piece, i (i)}<path
      class="dark"
      style:--l={piece.light}
      d={piece.d}
    />{/each}
  {#if pane.cracks}<path class="crack" d={pane.cracks} />{/if}
  {#if pane.growth}<path class="growth" d={pane.growth} />{/if}
  {#if pane.leads}<path
      class="lead"
      stroke-width={pane.lead.within}
      d={pane.leads}
    />{/if}
  <path
    class="lead"
    class:press={pressable}
    id={pressable ? `${id}-pane-${pane.index}` : undefined}
    data-file={pressable ? pane.index : undefined}
    stroke-width={pane.lead.round}
    d={pane.d}
  />
  {#each pane.marks as mark, i (i)}
    <g transform={mark.place}>
      {#if mark.kind === "gone"}
        <path class="crack" d={mark.rays} />
        <path class="hole" d={mark.d} />
      {:else if mark.kind === "media"}
        <circle class="spun" r={n1(mark.radius)} />
        <circle class="spun" r={n1(mark.radius * 0.64)} />
        <circle class="spun pip" r={n1(mark.radius * 0.26)} />
      {:else}
        <path class={mark.kind} d={mark.d} />
      {/if}
    </g>
  {/each}
{/snippet}

<!-- The bright heart of the glass: its edges taken in, blurred, and half as bright again. -->
{#snippet heartOfGlass(edge: number, blur: number)}
  <feMorphology operator="erode" radius={n1(edge)} />
  <feGaussianBlur stdDeviation={n1(blur)} />
  <feComponentTransfer>
    <feFuncR type="linear" slope="1.5" />
    <feFuncG type="linear" slope="1.5" />
    <feFuncB type="linear" slope="1.5" />
  </feComponentTransfer>
{/snippet}

{#snippet dragonOf({ dragon, rose, glows }: RoseWindow)}
  {@const { radius } = rose}
  {#each dragon.plates as plate (plate.path)}<path
      class="plate"
      style:--glass={glassOf(plate.group)}
      d={plate.d}
    />{/each}
  {#each dragon.hide as piece, i (i)}<path
      style:fill={hideAt(piece.along)}
      d={piece.d}
    />{/each}
  <path class="scales" d={dragon.scales} />
  {#each dragon.fin as blade, i (i)}<path
      class="fin"
      class:middle={i === 2}
      d={blade}
    />{/each}
  <path class="fin-rays" d={dragon.finRays} />
  <path
    class="shade"
    stroke-width={n1(radius * 0.026)}
    filter={ref("faint")}
    d={dragon.shade}
  />
  <path
    class="shine"
    stroke-width={n1(radius * 0.012)}
    filter={ref("faint")}
    d={dragon.shine}
  />
  <g class="screen" filter={ref("faint")} stroke-width={n1(radius * 0.02)}>
    {#each rose.petals as petal, i (i)}<path
        class="side-light"
        style:--glass={glassOf(petal.group, petal.along)}
        stroke-opacity={(0.35 + 0.5 * petal.gained).toFixed(2)}
        d={glows[i]}
      />{/each}
  </g>
  <RoseHead place={dragon.head} />
{/snippet}

{#snippet whole(drawn: RoseWindow)}
  {@const { rose, sun, eye } = drawn}
  {@const { radius, hub, petals } = rose}
  {@const [cx, cy] = rose.centre}
  {@const rayReach = Math.max(width * 0.52, radius * 2.2)}
  <defs>
    <radialGradient
      id={`${id}-air`}
      gradientUnits="userSpaceOnUse"
      {cx}
      {cy}
      r={n1(Math.max(width * 0.56, radius * 2))}
      gradientTransform={`translate(0 ${n1(cy * 0.35)}) scale(1 0.65)`}
    >
      <stop class="air" offset="0" />
      <stop class="air far" offset="0.42" />
      <stop class="air night" offset="1" />
    </radialGradient>
    {#each petals as petal, i (i)}
      <radialGradient
        id={`${id}-ray-${i}`}
        gradientUnits="userSpaceOnUse"
        {cx}
        {cy}
        r={n1(rayReach)}
        style:--glass={glassOf(petal.group, petal.along)}
      >
        <stop
          class="ray"
          offset={((radius / rayReach) * 0.9).toFixed(3)}
          stop-opacity={(0.72 * (0.35 + 0.65 * petal.gained)).toFixed(2)}
        />
        <stop class="ray far" offset="0.62" stop-opacity="0.17" />
        <stop class="ray far" offset="1" stop-opacity="0" />
      </radialGradient>
    {/each}
    <radialGradient
      id={`${id}-stone`}
      gradientUnits="userSpaceOnUse"
      cx={sun[0]}
      cy={sun[1]}
      r={n1(radius * 1.5)}
    >
      <stop class="stone-lit" offset="0" />
      <stop class="stone" offset="0.55" />
      <stop class="stone-dark" offset="1" />
    </radialGradient>
    <radialGradient
      id={`${id}-sun`}
      gradientUnits="userSpaceOnUse"
      cx={sun[0]}
      cy={sun[1]}
      r={n1(radius * 1.05)}
    >
      <stop class="cream" offset="0" stop-opacity="0.4" />
      <stop class="cream" offset="0.5" stop-opacity="0.1" />
      <stop class="cream" offset="1" stop-opacity="0" />
    </radialGradient>
    <radialGradient
      id={`${id}-corners`}
      gradientUnits="userSpaceOnUse"
      {cx}
      {cy}
      r={n1(width * 0.54)}
    >
      <stop class="air night" offset="0.55" stop-opacity="0" />
      <stop class="air night" offset="1" stop-opacity="0.72" />
    </radialGradient>
    <radialGradient id={`${id}-gaze`}>
      <stop class="gold" offset="0" stop-opacity="0.42" />
      <stop class="gold" offset="0.5" stop-opacity="0.2" />
      <stop class="gold" offset="1" stop-opacity="0" />
    </radialGradient>
    <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation={n1(radius * 0.028)} />
    </filter>
    <filter id={`${id}-wide`} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation={n1(radius * 0.13)} />
    </filter>
    <filter
      id={`${id}-soft-floor`}
      x="-10%"
      y="-10%"
      width="120%"
      height="120%"
    >
      <feGaussianBlur stdDeviation={n1(radius * 0.034)} />
    </filter>
    <filter id={`${id}-faint`} x="-5%" y="-5%" width="110%" height="110%">
      <feGaussianBlur stdDeviation="2.2" />
    </filter>
    <filter id={`${id}-core`} x="-2%" y="-2%" width="104%" height="104%">
      {@render heartOfGlass(Math.max(1, radius * 0.011), radius * 0.026)}
    </filter>
    <!-- The streaks and seeds of old glass, in greys, laid over its colours. -->
    <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.022 0.075"
        numOctaves="4"
        seed="8"
      />
      <feColorMatrix
        values="3.4 0 0 0 -1.2  3.4 0 0 0 -1.2  3.4 0 0 0 -1.2  0 0 0 0 1"
      />
    </filter>
    <clipPath id={`${id}-panes`}
      >{#each panes as pane (pane.path)}<use
          href={`#${id}-pane-${pane.index}`}
        />{/each}</clipPath
    >
    <!-- Drawn three times, each in a stroke of its own, so it has none here. -->
    <path id={`${id}-tracery`} d={drawn.tracery} />
    <g id={`${id}-glass`}>
      {#each petals as petal, i (i)}
        <g
          class="petal"
          style:--wait={`${Math.round((i / petals.length) * 430)}ms`}
        >
          {#each petal.panes as pane (pane.path)}{@render glass(
              pane,
              glassOf(petal.group, petal.along),
            )}{/each}
        </g>
      {/each}
    </g>
  </defs>

  <rect {width} {height} fill={ref("air")} />
  <RoseHall {drawn} {id} />
  <g class="glow screen" filter={ref("soft-floor")}>
    {#each drawn.rays as ray, i (i)}<path
        d={ray.d}
        fill={ref(`ray-${ray.petal}`)}
        opacity={ray.strength}
      />{/each}
  </g>
  {#each drawn.motes as mote, i (i)}<circle
      class="mote"
      cx={n1(mote.x)}
      cy={n1(mote.y)}
      r={n1(mote.r)}
      opacity={mote.faint}
    />{/each}
  <rect {width} {height} fill={ref("corners")} />

  <circle {cx} {cy} r={n1(radius * 1.05)} fill={ref("stone")} />
  {#each drawn.fields as field (field.group)}
    <path class="field" style:--glass={glassOf(field.group)} d={field.d} />
    <path class="field-leads" d={field.leads} />
  {/each}
  <path class="spoke" stroke-width={n1(radius * 0.05)} d={drawn.spokes} />
  <path
    class="spoke bright"
    stroke-width={n1(radius * 0.022)}
    d={drawn.spokes}
  />
  <path class="spoke" stroke-width="4" d={drawn.stems} />
  <path class="spoke pale" stroke-width="1.4" d={drawn.stems} />
  <use
    class="tracery backed"
    stroke-width={n1(radius * 0.04)}
    href={`#${id}-tracery`}
  />
  <use
    class="tracery bright"
    stroke-width={n1(radius * 0.026)}
    href={`#${id}-tracery`}
  />
  <use
    class="tracery"
    stroke-width={n1(radius * 0.012)}
    href={`#${id}-tracery`}
  />

  <use href={`#${id}-glass`} />
  <rect
    class="grain"
    clip-path={ref("panes")}
    x={n1(cx - radius)}
    y={n1(cy - radius)}
    width={n1(radius * 2)}
    height={n1(radius * 2)}
    filter={ref("grain")}
  />
  <use
    class="glow screen"
    href={`#${id}-glass`}
    filter={ref("core")}
    opacity="0.62"
  />
  <use
    class="glow screen"
    href={`#${id}-glass`}
    filter={ref("soft")}
    opacity="0.42"
  />
  {#each panes as pane (pane.path)}{@render leading(pane, true)}{/each}

  <circle
    class="eye-rim"
    {cx}
    {cy}
    r={n1(hub * 1.02)}
    stroke-width={n1(radius * 0.018)}
  />
  <g id={`${id}-eye`}>
    {#each eye.iris as piece, i (i)}<path
        class="iris-piece"
        style={`--l:${piece.light};--t:${piece.turn}`}
        d={piece.d}
      />{/each}
  </g>
  <g class="glow">
    <use
      class="screen"
      href={`#${id}-glass`}
      filter={ref("soft")}
      opacity="0.2"
    />
    <use
      class="screen"
      href={`#${id}-glass`}
      filter={ref("wide")}
      opacity="0.42"
    />
    <use
      class="screen"
      href={`#${id}-eye`}
      filter={ref("wide")}
      opacity="0.7"
    />
    <circle class="sunlight" {cx} {cy} r={n1(radius)} fill={ref("sun")} />
  </g>
  {#each drawn.fields as field (field.group)}<path
      class="rim"
      style:--glass={glassOf(field.group)}
      d={field.rim}
    />{/each}
  {@render dragonOf(drawn)}

  {#each drawn.hall.lancets as lancet (lancet.side)}
    {#each lancet.lights as light (light.group)}
      <g style:--glass={glassOf(light.group)}>
        <path class="thread faint" d={light.lead} />
        <circle
          class="knot"
          cx={n1(light.end[0])}
          cy={n1(light.end[1])}
          r="2.6"
        />
      </g>
    {/each}
  {/each}
  {#each drawn.names as name (name.group)}
    <g style:--glass={glassOf(name.group)}>
      {#if name.lead}
        <path class="thread" d={name.lead.d} />
        <circle
          class="knot"
          cx={n1(name.lead.dot[0])}
          cy={n1(name.lead.dot[1])}
          r="3"
        />
      {/if}
      {#if name.gem}<path class="gem" d={name.gem} />{/if}
      {#each name.words as words, i (i)}<text
          class="name"
          text-anchor={name.anchor}
          font-size={n1(name.size)}
          x={n1(name.x)}
          y={n1(name.wordsAt[i]!)}>{words}</text
        >{/each}
      {#each name.facts as facts, i (i)}<text
          class="facts"
          text-anchor={name.anchor}
          font-size={n1(name.factSize)}
          x={n1(name.x)}
          y={n1(name.factsAt[i]!)}>{facts}</text
        >{/each}
    </g>
  {/each}

  <!-- Only the eye lives on, small and last: anything moving under the glass would have all its glows drawn again, frame after frame. -->
  <circle class="gaze" {cx} {cy} r={n1(hub * 1.9)} fill={ref("gaze")} />
  <path class="slit" d={eye.slit} />
  <path class="eye-glint" d={eye.glint} />
{/snippet}

{#snippet folding(drawn: Frieze)}
  <defs>
    <radialGradient id={`${id}-air`} cx="0.42" cy="0.6" r="0.6">
      <stop class="air" offset="0" />
      <stop class="air night" offset="1" />
    </radialGradient>
    <radialGradient id={`${id}-here`}>
      <stop class="gold" offset="0" stop-opacity="0.6" />
      <stop class="gold" offset="1" stop-opacity="0" />
    </radialGradient>
    <filter id={`${id}-soft`} x="-5%" y="-40%" width="110%" height="180%">
      <feGaussianBlur stdDeviation="3.2" />
    </filter>
    <filter id={`${id}-wide`} x="-5%" y="-60%" width="110%" height="220%">
      <feGaussianBlur stdDeviation="12" />
    </filter>
    <filter id={`${id}-core`} x="-1%" y="-5%" width="102%" height="110%">
      {@render heartOfGlass(1.6, 3)}
    </filter>
    <g id={`${id}-glass`}>
      {#each drawn.arches as arch (arch.pane.path)}{@render glass(
          arch.pane,
          glassOf(arch.pane.group, arch.along),
        )}{/each}
    </g>
  </defs>
  <rect {width} {height} fill={ref("air")} />
  <use href={`#${id}-glass`} filter={ref("wide")} opacity="0.9" />
  <path class="wall" d={panes.map((pane) => pane.d).join("")} />
  <use href={`#${id}-glass`} />
  <use
    class="screen"
    href={`#${id}-glass`}
    filter={ref("core")}
    opacity="0.8"
  />
  {#each drawn.arches as arch (arch.pane.path)}{@render leading(
      arch.pane,
      false,
    )}{/each}
  <use
    class="screen"
    href={`#${id}-glass`}
    filter={ref("soft")}
    opacity="0.3"
  />
  {#each drawn.body as piece, i (i)}<path
      style:fill={hideAt(piece.along)}
      d={piece.d}
    />{/each}
  <path class="scales" d={drawn.scales} />
  <RoseHead place={drawn.head} />
  {#if standing}
    {@const { pane, middle } = standing}
    <ellipse
      cx={n1(middle)}
      cy="42"
      rx={n1(standing.width / 2 + 46)}
      ry="52"
      fill={ref("here")}
    />
    <path class="chosen-back" d={pane.d} />
    <g id={`${id}-standing`}
      >{@render glass(pane, glassOf(standing.group, standing.along))}</g
    >
    <use
      class="screen"
      href={`#${id}-standing`}
      filter={ref("soft")}
      opacity="0.7"
    />
    {@render leading(pane, false)}
    <path class="chosen" d={pane.d} />
    <path class="clasp" d={standing.clasp} />
  {/if}
  {#each drawn.arches as arch (arch.pane.path)}<rect
      class="press"
      data-file={arch.pane.index}
      x={arch.press.x.toFixed(2)}
      width={arch.press.width.toFixed(2)}
      {height}
    />{/each}
{/snippet}

<!-- The list beside it is its equal for the keyboard and for reading aloud. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<svg
  bind:this={svg}
  class="rose"
  viewBox={`0 0 ${width} ${height}`}
  onclick={pressed}
  onpointerover={pointed}
  onpointerleave={() => onover(null)}
>
  {#if scene}{@render whole(scene)}{:else if frieze}{@render folding(
      frieze,
    )}{/if}
</svg>
<!-- What is pointed at lies on a sheet of its own: drawn in the picture, it would have every glow of it worked out again. -->
<svg class="pointer" viewBox={`0 0 ${width} ${height}`}>
  {#if plateOver}<path
      class="plate over"
      style:--glass={glassOf(plateOver.group)}
      d={plateOver.d}
    />{/if}
  {#if pointedAt}<path class="over" d={pointedAt} />{/if}
</svg>

<style>
  /* The window's own colours, each worked out from a role of the theme, so a chosen theme colours it too. */
  .rose,
  .pointer {
    --tide: var(--colour-band-2);
    --leaf: oklch(from var(--colour-band-1) 0.68 0.16 h);
    /* A near white has no hue, and one asked for it is red: a little of the program's blue keeps a pale band's own. */
    --blue: color-mix(
      in oklab,
      var(--colour-band-3),
      var(--colour-observed) 18%
    );
    --deep: oklch(from var(--blue) 0.62 0.18 h);
    --fern: oklch(from var(--colour-success) 0.68 0.17 h);
    --violet: oklch(from var(--colour-comparison) 0.62 0.2 h);
    --amber: oklch(from var(--colour-accent) 0.78 0.16 h);
    --orchid: oklch(from var(--colour-comparison) 0.66 0.19 calc(h + 21));
    --sea: oklch(from var(--blue) 0.68 0.14 calc(h - 28));
    --hide: oklch(from var(--colour-risk) 0.47 0.155 h);
    --rust: color-mix(in oklab, var(--hide), var(--colour-band-1) 40%);
    --gold: oklch(from var(--colour-accent) 0.86 0.14 calc(h + 12));
    --cream: oklch(from var(--colour-accent) 0.93 0.05 h);
    --night: oklch(from var(--colour-canvas) calc(l - 0.06) c h);
    --leading: oklch(from var(--colour-canvas) 0.1 0.025 h);
    --stone: color-mix(
      in oklab,
      var(--colour-surface-soft),
      var(--colour-canvas) 48%
    );
    --stone-lit: color-mix(
      in oklab,
      var(--colour-surface-soft),
      var(--colour-comparison) 34%
    );
    display: block;
    width: 100%;
    height: 100%;
  }
  .pointer {
    position: absolute;
    inset: 0;
    will-change: transform;
    pointer-events: none;
  }
  /* Only the files answer the pointer. */
  .rose :global(*) {
    pointer-events: none;
  }
  .rose .press {
    /* Not its lead: that lies half over its neighbour. */
    pointer-events: fill;
    cursor: pointer;
  }
  rect.press {
    fill: none;
  }
  .screen {
    mix-blend-mode: screen;
  }

  /* The glass, and what is leaded and painted over it. */
  .lit {
    fill: oklch(from var(--glass) var(--l) var(--c) calc(h + var(--t)));
    stroke: var(--leading);
    stroke-linejoin: round;
  }
  .lit.clear {
    fill: color-mix(
      in oklab,
      var(--colour-text) 34%,
      color-mix(in oklab, var(--glass), var(--colour-canvas) 48%)
    );
  }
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
  .growth {
    fill: none;
    stroke: var(--leading);
    stroke-opacity: 0.34;
    stroke-width: 0.9;
    stroke-linecap: round;
  }
  .lead {
    fill: none;
    stroke: var(--leading);
    stroke-linejoin: round;
  }
  .grain {
    mix-blend-mode: overlay;
    opacity: 0.5;
  }

  /* What a pane says besides its lines, each a shape of its own. */
  .new,
  .still {
    fill: var(--cream);
    stroke: var(--leading);
    stroke-width: 1.4;
    stroke-linejoin: round;
  }
  .still {
    fill: none;
    stroke: var(--cream);
    stroke-width: 1.8;
  }
  .moved {
    fill: none;
    stroke: var(--cream);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .hole {
    fill: var(--night);
    stroke: var(--colour-risk);
    stroke-width: 1.4;
    stroke-linejoin: round;
  }
  .spun {
    fill: none;
    stroke: var(--leading);
    stroke-width: 1.5;
  }
  .spun.pip {
    fill: var(--cream);
    stroke-width: 1.1;
  }

  /* The file pointed at, and the file shown. */
  .over {
    fill: var(--cream);
    fill-opacity: 0.24;
    stroke: var(--cream);
    stroke-width: 2.6;
    stroke-linejoin: round;
  }
  .chosen {
    fill: none;
    stroke: var(--gold);
    stroke-width: 4;
    stroke-linejoin: round;
  }
  .chosen-back {
    fill: var(--leading);
    stroke: var(--leading);
    stroke-width: 8;
    stroke-linejoin: round;
  }
  .clasp {
    fill: var(--gold);
    stroke: var(--leading);
    stroke-width: 2;
  }

  /* The stone round the glass. */
  .field {
    fill: oklch(from var(--glass) 0.235 0.07 h);
  }
  .field-leads {
    fill: none;
    stroke: var(--leading);
    stroke-opacity: 0.75;
    stroke-width: 1.5;
  }
  .spoke {
    fill: none;
    stroke: var(--leading);
    stroke-linecap: round;
  }
  .spoke.bright {
    stroke: color-mix(in oklab, var(--stone-lit), var(--colour-accent) 38%);
  }
  .spoke.pale {
    stroke: var(--stone-lit);
  }
  .tracery {
    fill: none;
    stroke: var(--leading);
    stroke-linejoin: round;
  }
  .tracery.backed {
    fill: var(--leading);
  }
  .tracery.bright {
    stroke: color-mix(in oklab, var(--stone-lit), var(--colour-accent) 30%);
  }
  .wall {
    fill: var(--leading);
    stroke: color-mix(in oklab, var(--stone-lit), var(--colour-accent) 24%);
    stroke-width: 4.4;
    stroke-linejoin: round;
  }
  .rim {
    fill: none;
    stroke: oklch(from var(--glass) 0.74 0.13 h);
    stroke-width: 2.4;
    stroke-linecap: round;
  }
  .sunlight {
    mix-blend-mode: soft-light;
  }

  /* The eye at its heart. */
  .eye-rim {
    fill: var(--leading);
    stroke: color-mix(in oklab, var(--stone-lit), var(--colour-accent) 45%);
  }
  .iris-piece {
    fill: oklch(from var(--colour-accent) var(--l) 0.165 calc(h + var(--t)));
    stroke: var(--leading);
    stroke-width: 1.2;
  }
  .slit {
    fill: var(--leading);
    stroke: oklch(from var(--colour-accent) 0.4 0.12 calc(h - 20));
    stroke-width: 1.6;
  }
  .eye-glint {
    fill: var(--cream);
    fill-opacity: 0.9;
  }

  /* The dragon. */
  .plate {
    fill: oklch(from var(--glass) 0.5 0.12 h);
    stroke: var(--leading);
    stroke-width: 0.8;
    stroke-linejoin: round;
  }
  .plate.over {
    fill-opacity: 1;
    fill: oklch(from var(--glass) 0.74 0.14 h);
    stroke: var(--cream);
    stroke-width: 1.6;
  }
  .scales {
    fill: none;
    stroke: var(--leading);
    stroke-opacity: 0.62;
    stroke-width: 1.1;
  }
  .fin {
    fill: color-mix(in oklab, var(--deep), var(--tide) 34%);
    stroke: var(--leading);
    stroke-width: 1.2;
    stroke-linejoin: round;
  }
  .fin.middle {
    fill: var(--deep);
  }
  .fin-rays {
    fill: none;
    stroke: oklch(from var(--colour-band-2) 0.84 0.09 h);
    stroke-opacity: 0.7;
    stroke-width: 1.1;
    stroke-linecap: round;
  }
  .shade {
    fill: none;
    stroke: var(--leading);
    stroke-opacity: 0.5;
  }
  .shine {
    fill: none;
    stroke: var(--cream);
    stroke-opacity: 0.2;
  }
  .side-light {
    fill: none;
    stroke: oklch(from var(--glass) 0.76 0.15 h);
  }

  .mote {
    fill: var(--cream);
  }

  /* The stops of its lights. */
  .air {
    stop-color: color-mix(
      in oklab,
      var(--colour-surface-soft),
      var(--colour-band-3) 25%
    );
  }
  .air.far {
    stop-color: color-mix(
      in oklab,
      var(--colour-surface),
      var(--colour-band-3) 9%
    );
  }
  .air.night {
    stop-color: var(--night);
  }
  .ray {
    stop-color: oklch(from var(--glass) 0.74 0.15 h);
  }
  .ray.far {
    stop-color: var(--glass);
  }
  .stone-lit {
    stop-color: var(--stone-lit);
  }
  .stone {
    stop-color: var(--stone);
  }
  .stone-dark {
    stop-color: color-mix(in oklab, var(--stone), var(--night) 55%);
  }
  .cream {
    stop-color: var(--cream);
  }
  .gold {
    stop-color: var(--gold);
  }
  /* The folders' names. */
  .name,
  .facts {
    paint-order: stroke;
    stroke: var(--night);
    stroke-width: 3px;
    stroke-linejoin: round;
  }
  .name {
    font-family: var(--font-display);
    fill: var(--colour-text);
    stroke-opacity: 0.6;
  }
  .facts {
    fill: var(--colour-text-muted);
    stroke-opacity: 0.72;
  }
  .thread {
    fill: none;
    stroke: oklch(from var(--glass) 0.74 0.13 h);
    stroke-width: 1.3;
  }
  .thread.faint {
    stroke-opacity: 0.62;
    stroke-width: 1.1;
  }
  .knot {
    fill: oklch(from var(--glass) 0.8 0.13 h);
  }
  .gem {
    fill: oklch(from var(--glass) 0.7 0.16 h);
    stroke: var(--leading);
    stroke-width: 1.4;
  }

  /* It opens petal by petal, once; then only the eye breathes. */
  @media (prefers-reduced-motion: no-preference) {
    .petal {
      animation: light 420ms ease-out var(--wait) backwards;
    }
    .glow {
      animation: glow 900ms ease-out backwards;
    }
    .gaze {
      will-change: opacity;
      animation: breathe 6s steps(20) infinite alternate;
    }
  }
  @keyframes light {
    from {
      opacity: 0;
      filter: brightness(2.4);
    }
  }
  @keyframes glow {
    from {
      opacity: 0;
    }
  }
  @keyframes breathe {
    to {
      opacity: 0.25;
    }
  }
</style>
