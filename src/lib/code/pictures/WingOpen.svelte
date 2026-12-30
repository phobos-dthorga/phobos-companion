<script lang="ts">
  import { onMount } from "svelte";
  import { at, clamp, mix, n1 } from "../../shell/drawing";
  import type { OpenWing } from "./wing";
  import {
    boned,
    clawed,
    glows,
    marked,
    n2,
    panes,
    solid,
  } from "./WingGlass.svelte";
  import { each, stepOf, STEPS, toneAt } from "./wingTones";

  /**
   * The wing spread open (0.239.0), all but what is pressed. It lies in layers, so that the sun behind it breathes without the glass
   * being painted again.
   */
  let { wing, facts }: { wing: OpenWing; facts: string[] } = $props();

  const id = $props.id();
  const url = (name: string) => `url(#${id}-${name})`;
  const { width, height, scale: k, wrist, arm, flank, sun } = $derived(wing);

  /** The wing opens once, as it is first seen or unfolded; a stage of another size then only moves things. */
  const OPENING = 1300;
  let opening = $state(true);
  onMount(() => {
    const done = setTimeout(() => (opening = false), OPENING);
    return () => clearTimeout(done);
  });

  /** Neighbouring strips are never quite one colour: each takes one of three shades of its place. */
  const SHADES = [0, 1, 2];
  /** From the ember at the wrist, through gold and along the band, to the strip's own colour at the edge. */
  const OUTWARD = [0.28, 0.53, 0.78, 1];
  const stopAt = (share: number) => 0.42 + 0.54 * share;
  const tonesOut = (tone: number, shade: number) => {
    const own = clamp(tone * 0.66 + (shade - 1) * 0.08, 0, 1);
    return OUTWARD.map(
      (share, i) => `--tone-${i}:${toneAt(mix(1, own, share))}`,
    ).join(";");
  };
  const rayStep = (tone: number) => stepOf(tone * 0.66);
</script>

<div class:opening>
  <svg class="sky" viewBox={`0 0 ${width} ${height}`}>
    <defs>
      <radialGradient id={`${id}-night`} cx=".62" cy=".3" r=".85">
        <stop class="night-near" offset="0" />
        <stop class="night-mid" offset=".4" />
        <stop class="night-far" offset=".95" />
      </radialGradient>
    </defs>
    <rect {width} {height} fill={url("night")} />
    {#each wing.stars as { x, y, r, faint }, i (i)}
      <circle class="dot" cx={n1(x)} cy={n1(y)} r={n1(r)} opacity={n1(faint)} />
    {/each}
  </svg>
  <div
    class="sun"
    style:left={`${n1(sun.x - sun.r * 1.35)}px`}
    style:top={`${n1(sun.y - sun.r)}px`}
    style:width={`${n1(sun.r * 2.7)}px`}
    style:height={`${n1(sun.r * 2)}px`}
  ></div>

  <svg
    class="picture"
    viewBox={`0 0 ${width} ${height}`}
    style:--wrist={`${n1(wrist[0])}px ${n1(wrist[1])}px`}
  >
    <defs>
      {#each wing.skins as skin (skin.group)}
        {#each SHADES as shade (shade)}
          <g style={tonesOut(skin.tone, shade)}>
            {#each ["light", "deep"] as glass (glass)}
              <radialGradient
                id={`${id}-${glass}-${skin.group}-${shade}`}
                class={glass}
                gradientUnits="userSpaceOnUse"
                cx={n1(wrist[0])}
                cy={n1(wrist[1])}
                r={n1(skin.long * 0.98)}
              >
                <stop class="ember" offset=".08" />
                <stop class="flame" offset=".26" />
                <stop class="gold" offset=".43" />
                {#each OUTWARD as share, i (i)}
                  <stop class={`out-${i}`} offset={n2(stopAt(share))} />
                {/each}
              </radialGradient>
            {/each}
          </g>
        {/each}
      {/each}
      {#each each(wing.strips.map( (strip) => rayStep(strip.tone) )) as step (step)}
        <linearGradient
          id={`${id}-ray-${step}`}
          style:--tone={toneAt(step / STEPS)}
        >
          <stop class="ray-0" offset="0" />
          <stop class="ray-1" offset=".3" />
          <stop class="ray-2" offset=".65" />
          <stop class="ray-3" offset="1" />
        </linearGradient>
      {/each}
      {#each wing.strips as { file, light, tone } (file.index)}
        {#if light}
          <linearGradient
            id={`${id}-cast-${file.index}`}
            href={`#${id}-ray-${rayStep(tone)}`}
            gradientUnits="userSpaceOnUse"
            x1={n1(light.from[0])}
            y1={n1(light.from[1])}
            x2={n1(light.to[0])}
            y2={n1(light.to[1])}
          />
        {/if}
      {/each}

      <radialGradient
        id={`${id}-palm`}
        gradientUnits="userSpaceOnUse"
        cx={n1(wrist[0])}
        cy={n1(wrist[1])}
        r={n1(120 * k)}
      >
        <stop class="palm-near" offset=".1" />
        <stop class="palm-mid" offset=".4" />
        <stop class="palm-far" offset="1" />
      </radialGradient>
      <linearGradient
        id={`${id}-arm`}
        gradientUnits="userSpaceOnUse"
        x1={n1(arm.root[0])}
        y1={n1(arm.root[1])}
        x2={n1(wrist[0])}
        y2={n1(wrist[1])}
      >
        <stop class="arm-deep" offset="0" />
        <stop class="arm-mid" offset=".45" />
        <stop class="arm-light" offset="1" />
      </linearGradient>
      <linearGradient
        id={`${id}-flank`}
        gradientUnits="userSpaceOnUse"
        x1="0"
        y1={n1(arm.root[1] - 70 * k)}
        x2="0"
        y2={height}
      >
        <stop class="arm-deep" offset="0" />
        <stop class="flank-mid" offset=".5" />
        <stop class="flank-low" offset="1" />
      </linearGradient>
      <linearGradient id={`${id}-dusk`}>
        <stop class="dusk-near" offset="0" />
        <stop class="dusk-far" offset=".75" />
      </linearGradient>
      <linearGradient
        id={`${id}-melting`}
        gradientUnits="userSpaceOnUse"
        x1={n1(arm.root[0] + 6 * k)}
        y1={n1(arm.root[1])}
        x2={n1(arm.root[0] + 86 * k)}
        y2={n1(arm.root[1] - 34 * k)}
      >
        <stop class="gone" offset="0" />
        <stop class="there" offset="1" />
      </linearGradient>
      <!-- The arm grows out of the flank with no edge between them. -->
      <mask
        id={`${id}-melt`}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        {width}
        {height}
      >
        <rect {width} {height} fill={url("melting")} />
      </mask>

      <!-- Two rows of the flank's scales, as a tile; the rows above and below reach into it. -->
      <pattern
        id={`${id}-scales`}
        patternUnits="userSpaceOnUse"
        width={n2(flank.scale)}
        height={n2(flank.scale * 1.12)}
      >
        {#each ["gleam", "scale"] as line (line)}
          <g
            class={line}
            transform={line === "gleam"
              ? `translate(0 ${n1(1.6 * k)})`
              : undefined}
          >
            {#each [-2, -1, 0, 1] as row (row)}
              {#each row % 2 ? [-0.5, 0.5] : [0] as column (column)}
                <path
                  transform={`translate(${n2(column * flank.scale)} ${n2(row * 0.56 * flank.scale)}) scale(${n2(flank.scale)})`}
                  d="M0 0C.08 .62 .4 .8 .5 .86C.6 .8 .92 .62 1 0"
                />
              {/each}
            {/each}
          </g>
        {/each}
      </pattern>

      <!-- Long thin streaks, as in glass that was drawn by hand. -->
      <filter
        id={`${id}-grain`}
        x="0"
        y="0"
        width="1"
        height="1"
        color-interpolation-filters="sRGB"
      >
        <feTurbulence
          type="fractalNoise"
          baseFrequency={`${n1(2.2 / k) + "e-3"} ${n1(19 / k) + "e-3"}`}
          numOctaves="3"
          seed="7"
        />
        <feColorMatrix
          values="3.4 0 0 0 -1.2 3.4 0 0 0 -1.2 3.4 0 0 0 -1.2 0 0 0 0 .75"
        />
      </filter>
      {#each [["soft", 6], ["wide", 11]] as [name, blur] (name)}
        <filter
          id={`${id}-${name}`}
          filterUnits="userSpaceOnUse"
          x="0"
          y="0"
          {width}
          {height}
        >
          <feGaussianBlur stdDeviation={n1(Number(blur) * k)} />
        </filter>
      {/each}
      <clipPath id={`${id}-side`}><path d={flank.shape} /></clipPath>
      <clipPath id={`${id}-sheet`}>
        {#each wing.skins as skin (skin.group)}<path d={skin.d} />{/each}
      </clipPath>
    </defs>

    <g class="late" filter={url("soft")}>
      {#each wing.strips as { file, light } (file.index)}
        {#if light}
          <path
            d={light.d}
            fill={url(`cast-${file.index}`)}
            opacity={n2(light.strength)}
          />
        {/if}
      {/each}
    </g>
    <path class="web" d={arm.web} />
    <path class="hide" d={arm.hide} />
    <path class="crease" d={arm.folds} />

    {#each wing.skins as skin (skin.group)}
      <g class="turn" style:--turn={`${skin.turn}deg`}>
        <path class="skin" d={skin.d} />
        {#each wing.strips as strip, i (strip.file.index)}
          {#if strip.group === skin.group}
            {@render panes(
              strip,
              url(`light-${skin.group}-${i % 3}`),
              url(`deep-${skin.group}-${i % 3}`),
              `${id}-pane-${strip.file.index}`,
            )}
          {/if}
        {/each}
      </g>
    {/each}

    <g class="late" clip-path={url("sheet")}>
      <g filter={url("soft")}>
        {#each wing.fingers as finger, i (i)}
          <path
            class="fold"
            d={finger.middle}
            stroke-width={n1((finger.rib ? 8 : 15) * k)}
          />
        {/each}
      </g>
    </g>
    <path class="palm late" d={arm.palm} />
    <!-- Cut out inside what is blended: cut and blended in one, a hair of light ran along the foot of the wing on a large stage. -->
    <g class="late drawn">
      <g clip-path={url("sheet")}>
        <rect
          x={n1(-height)}
          y={n1(-height * 0.6)}
          width={n1(width + height * 2)}
          height={n1(height * 2.4)}
          filter={url("grain")}
          transform={`rotate(24 ${at(wrist)})`}
        />
      </g>
    </g>
    <circle
      class="late"
      cx={n1(wrist[0])}
      cy={n1(wrist[1])}
      r={n1(120 * k)}
      fill={url("palm")}
      clip-path={url("sheet")}
    />
    <g class="late bloom" filter={url("wide")}>
      {#each wing.strips as strip (strip.file.index)}
        {#each strip.lit as pane, i (i)}{#if glows(pane)}<use
              href={`#${id}-pane-${strip.file.index}-${i}`}
              opacity={n2((pane.level * pane.level) / solid(pane.level))}
            />{/if}{/each}
      {/each}
    </g>

    {#each wing.fingers as finger, i (i)}
      <g class="turn" style:--turn={`${finger.turn}deg`}>
        {#if finger.claw}{@render clawed(finger.claw)}{/if}
        {@render boned(finger)}{#if finger.creases}<path
            class="crease"
            d={finger.creases}
          />{/if}
      </g>
    {/each}
    {@render clawed(arm.thumb)}

    {#each flank.crest as plate, i (i)}
      <path class="plate" d={plate.d} />
      <path class="ray" d={plate.ray} />
    {/each}
    <path d={flank.shape} fill={url("flank")} />
    <g clip-path={url("side")}>
      <path d={flank.shape} fill={url("scales")} />
      <path d={flank.shape} fill={url("dusk")} />
      <path
        class="glow-wide"
        d={flank.edge}
        stroke-width={n1(34 * k)}
        filter={url("wide")}
      />
      <path class="glow" d={flank.edge} stroke-width={n1(4 * k)} />
      <path class="shadow" d={arm.shadow} filter={url("wide")} />
    </g>
    <g mask={url("melt")}>
      <path d={arm.shape} fill={url("arm")} />
      <path class="arm-shade" d={arm.shade} filter={url("soft")} />
      <path class="arm-shine" d={arm.shine} filter={url("soft")} />
      <use
        class="gleam"
        href={`#${id}-arm-scales`}
        transform={`translate(${n1(-0.9 * k)} ${n1(1.2 * k)})`}
      />
      <g class="scale"><path id={`${id}-arm-scales`} d={arm.scales} /></g>
    </g>

    <g class="late">
      {#each wing.strips as strip (strip.file.index)}
        {#each strip.marks as mark (mark.kind)}{@render marked(mark)}{/each}
      {/each}
    </g>
    <g class="late" font-size={wing.letter}>
      {#each wing.names as name (name.group)}
        {#if name.leader}<path class="leader" d={name.leader} />{/if}
        <text x={n1(name.x)} y={n1(name.y)} text-anchor="middle"
          ><title>{facts[name.group]}</title>{name.words}
          <tspan>{name.count}</tspan></text
        >
      {/each}
    </g>
  </svg>
</div>

<style>
  /* What is blended is blended with the glass alone, never with the sun behind it. */
  .picture {
    isolation: isolate;
  }

  /* The night behind. */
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
  .dot {
    fill: var(--colour-text);
  }
  .sun {
    position: absolute;
    background: radial-gradient(
      closest-side,
      oklch(from var(--colour-accent) 0.88 0.135 calc(h + 10) / 0.8),
      oklch(
          from
            color-mix(
              in oklab,
              var(--colour-risk),
              var(--colour-comparison) 48%
            )
            0.62 0.15 h / 0.36
        )
        42%,
      oklch(from var(--colour-comparison) l c h / 0)
    );
  }

  /* The glass: its light, and the deep colour a pane of few lines keeps. */
  .light .ember {
    stop-color: oklch(from var(--amber) 0.7 0.165 calc(h - 26));
  }
  .light .flame {
    stop-color: oklch(from var(--amber) 0.8 0.165 calc(h - 9));
  }
  .light .gold {
    stop-color: oklch(from var(--amber) 0.87 0.15 h);
  }
  .light .out-0 {
    stop-color: oklch(from var(--tone-0) 0.82 0.155 h);
  }
  .light .out-1 {
    stop-color: oklch(from var(--tone-1) 0.79 0.155 h);
  }
  .light .out-2 {
    stop-color: oklch(from var(--tone-2) 0.76 0.155 h);
  }
  .light .out-3 {
    stop-color: oklch(from var(--tone-3) 0.73 0.155 h);
  }
  .deep .ember {
    stop-color: oklch(from var(--amber) 0.4 0.11 calc(h - 34));
  }
  .deep .flame {
    stop-color: oklch(from var(--amber) 0.47 0.115 calc(h - 14));
  }
  .deep .gold {
    stop-color: oklch(from var(--amber) 0.49 0.115 calc(h - 4));
  }
  .deep .out-0 {
    stop-color: oklch(from var(--tone-0) 0.46 0.115 h);
  }
  .deep .out-1 {
    stop-color: oklch(from var(--tone-1) 0.44 0.115 h);
  }
  .deep .out-2 {
    stop-color: oklch(from var(--tone-2) 0.43 0.115 h);
  }
  .deep .out-3 {
    stop-color: oklch(from var(--tone-3) 0.42 0.115 h);
  }
  .ray-0,
  .ray-1,
  .ray-2,
  .ray-3 {
    stop-color: oklch(from var(--tone) 0.74 0.15 h);
  }
  .ray-1 {
    stop-opacity: 0.52;
  }
  .ray-2 {
    stop-opacity: 0.15;
  }
  .ray-3 {
    stop-opacity: 0;
  }
  .skin {
    fill: var(--lead);
  }
  .drawn {
    mix-blend-mode: soft-light;
  }
  .bloom {
    mix-blend-mode: screen;
    opacity: 0.5;
  }

  /* The dragon. */
  .crease {
    fill: none;
    stroke: var(--hide-deep);
    stroke-opacity: 0.75;
    stroke-linecap: round;
  }
  .fold {
    fill: none;
    stroke: var(--lead);
    stroke-opacity: 0.42;
  }
  .scale {
    fill: none;
    stroke: var(--hide-deep);
    opacity: 0.6;
  }
  .gleam {
    fill: none;
    stroke: var(--hide-light);
    opacity: 0.3;
  }
  pattern path {
    vector-effect: non-scaling-stroke;
  }
  pattern .scale {
    stroke-width: 1.2;
    opacity: 0.8;
  }
  .hide {
    fill: color-mix(in oklab, var(--hide-deep), var(--night) 22%);
    stroke: var(--hide-deep);
    stroke-width: 1.4;
  }
  .web {
    fill: color-mix(in oklab, var(--hide-deep), var(--hide) 30%);
  }
  .palm {
    fill: var(--hide-deep);
  }
  .palm-near {
    stop-color: var(--hide);
  }
  .palm-mid {
    stop-color: var(--hide-deep);
    stop-opacity: 0.75;
  }
  .palm-far {
    stop-color: var(--hide-deep);
    stop-opacity: 0;
  }
  .arm-light {
    stop-color: oklch(from var(--colour-risk) 0.62 0.16 calc(h + 6));
  }
  .arm-mid {
    stop-color: oklch(from var(--colour-risk) 0.57 0.165 h);
  }
  .arm-deep {
    stop-color: oklch(from var(--colour-risk) 0.47 0.145 h);
  }
  .flank-mid {
    stop-color: oklch(from var(--colour-risk) 0.35 0.11 h);
  }
  .flank-low {
    stop-color: oklch(from var(--colour-risk) 0.2 0.06 h);
  }
  mask {
    mask-type: alpha;
  }
  .there,
  .gone {
    stop-color: var(--colour-text);
  }
  .gone {
    stop-opacity: 0;
  }
  .dusk-near,
  .dusk-far {
    stop-color: var(--night);
    stop-opacity: 0.55;
  }
  .dusk-far {
    stop-opacity: 0;
  }
  .glow,
  .glow-wide {
    fill: none;
    stroke: var(--teal);
    stroke-opacity: 0.65;
  }
  .glow-wide {
    stroke: var(--tail);
    stroke-opacity: 0.5;
  }
  .shadow {
    fill: var(--lead);
    opacity: 0.5;
  }
  .arm-shade {
    fill: var(--hide-deep);
    opacity: 0.75;
  }
  .arm-shine {
    fill: var(--hide-light);
    opacity: 0.5;
  }
  .plate {
    fill: oklch(from var(--colour-comparison) 0.52 0.17 h);
    stroke: oklch(from var(--colour-comparison) 0.3 0.11 h);
  }
  .ray {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.84 0.14 calc(h + 14));
    stroke-width: 1.6;
    stroke-linecap: round;
    opacity: 0.8;
  }

  /* The names. */
  text {
    fill: var(--colour-text);
    font-weight: 600;
    paint-order: stroke;
    stroke: var(--night);
    stroke-width: 4.5;
    stroke-opacity: 0.85;
    stroke-linejoin: round;
    /* So its tooltip shows; it is no text to pick out or to write in. */
    pointer-events: auto;
    cursor: default;
    user-select: none;
  }
  tspan {
    fill: var(--colour-text-muted);
    font-weight: 400;
  }
  .leader {
    fill: none;
    stroke: var(--colour-text-muted);
    stroke-width: 1.2;
    stroke-dasharray: 1 4;
    stroke-linecap: round;
  }

  @media (prefers-reduced-motion: no-preference) {
    .opening .turn {
      transform-origin: var(--wrist);
      animation: open 760ms cubic-bezier(0.2, 0.75, 0.25, 1) backwards;
    }
    .opening .late {
      animation: light 420ms ease-out 430ms backwards;
    }
    /* In steps too small to see, so the window is put together again about once a second and not at every frame. */
    .sun {
      animation: breathe 14s steps(20) 1200ms infinite alternate;
    }
  }
  @keyframes open {
    from {
      transform: rotate(var(--turn)) scale(0.42);
      opacity: 0.2;
    }
  }
  @keyframes light {
    from {
      opacity: 0;
    }
  }
  @keyframes breathe {
    to {
      opacity: 0.72;
    }
  }
</style>
