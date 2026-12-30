<script lang="ts">
  import { t } from "../i18n/runtime";
  import { timeWords } from "../shell/dates";
  import { drawDragon } from "./dragon";
  import LanternMark from "./LanternMark.svelte";
  import { whole, type Stretch, type Turn } from "./presentation";

  /**
   * The day's heavy runs as a dragon (0.236.0; SC50 to SC52; the owner, 30 Dec 2026: "I want this to look visually spectacular as
   * well"): each finished run is a stretch of its body with a spine plate a minute, a run that failed a gap in its scales, the fire the
   * run going on now, and the lanterns those waiting. A stark theme gets plain bars of the same lengths instead. Every colour comes from
   * the theme's roles. It is one picture with a sentence of its own; the lists below it say everything it shows.
   */
  let {
    runs,
    running,
    turns,
    label,
  }: {
    runs: readonly Stretch[];
    /** How far the run going on is, 0 to 1; null when its usual time is not known, false when nothing runs. */
    running: number | null | false;
    turns: readonly Turn[];
    label: string;
  } = $props();

  let width = $state(0);
  const scene = $derived(drawDragon({ runs, running, turns, width }));
  const asleep = $derived(runs.length === 0 && running === false);
  const eye = $derived(asleep ? "shut" : running === false ? "half" : "open");

  /** The body's colours from the tail on: the band across the window, then the dragon's own hide. */
  const ALONG: [number, string][] = [
    [0, "--fin"],
    [0.2, "--teal"],
    [0.42, "--green"],
    [0.62, "--rust"],
    [0.78, "--hide"],
    [1, "--hide"],
  ];
  function colourAt(along: number): string {
    const passed = ALONG.filter(([from]) => from <= along).length;
    const i = Math.min(ALONG.length - 2, Math.max(0, passed - 1));
    const [from, first] = ALONG[i]!;
    const [to, second] = ALONG[i + 1]!;
    const share = Math.round(((along - from) / (to - from)) * 100);
    return `color-mix(in oklab, var(${first}), var(${second}) ${Math.min(100, Math.max(0, share))}%)`;
  }

  const WING =
    "M0 0C-6 -40 -22 -78 -62 -112C-100 -112 -150 -92 -196 -52C-172 -58 -152 -54 -140 -38C-118 -52 -98 -46 -88 -22C-70 -36 -52 -30 -44 -4C-32 -12 -14 -10 0 0Z";
  const BONES =
    "M0 0C-6 -40 -22 -78 -62 -112M-62 -112C-98 -88 -124 -62 -140 -38M-62 -112C-74 -80 -82 -50 -88 -22M-62 -112C-54 -74 -48 -38 -44 -4M-62 -112C-100 -112 -150 -92 -196 -52";
  const LEG =
    "M-13 -4C-16 16 -30 22 -34 34C-38 42 -44 44 -50 46L-44 50L-48 55L-39 52L-38 58L-31 50C-20 40 -4 34 9 2Z";
  const FIN =
    "M10 0C-2 -30 -16 -34 -26 -36C-20 -20 -22 -8 -30 4C-18 6 -14 16 -16 30C-2 24 6 12 10 0Z";
</script>

<div class="sky" bind:clientWidth={width}>
  <svg
    class="dragon"
    viewBox={`0 0 ${scene.width} ${scene.height}`}
    style:height={`${scene.height}px`}
    role="img"
    aria-label={label}
  >
    <defs>
      <radialGradient id="sessions-glow">
        <stop class="glow" offset="0" />
        <stop class="glow end" offset="1" />
      </radialGradient>
      <linearGradient id="sessions-fire">
        <stop class="hot" offset="0" />
        <stop class="warm" offset="0.45" />
        <stop class="far" offset="1" />
      </linearGradient>
      <linearGradient id="sessions-wing" x1="0" y1="0" x2="0.5" y2="1">
        <stop class="lit-wing" offset="0" />
        <stop class="deep-wing" offset="1" />
      </linearGradient>
    </defs>
    {#each scene.stars as star, i (i)}
      <circle
        class="star"
        cx={star.x}
        cy={star.y}
        r={star.r}
        opacity={star.faint}
      />
    {/each}
    <path class="hill" d={scene.hills[0]} />
    <path class="hill near" d={scene.hills[1]} />

    {#snippet wing(place: string, near: boolean)}
      <g transform={place} class="wing" class:near>
        <path class="skin" d={WING} />
        <path class="bones" d={BONES} />
        <path class="claw" d="M-62 -112L-54 -124L-66 -117Z" />
      </g>
    {/snippet}

    {@render wing(scene.wings.far, false)}
    <path
      class="fin"
      transform={`translate(${scene.fin[0]} ${scene.fin[1]})`}
      d={FIN}
    />
    {#each scene.legs.behind as place, i (i)}
      <path class="leg behind" transform={place} d={LEG} />
    {/each}
    {#each scene.body as one (one.run.id)}
      {#each one.plates as plate, i (i)}
        <path class="plate" class:fifth={plate.fifth} d={plate.d} />
      {/each}
    {/each}
    {#if scene.bare}<path class="bare" d={scene.bare} />{/if}
    <path class="neck" d={scene.neck.back} />
    <path class="belly" d={scene.neck.belly} />
    {#each scene.body as one (one.run.id)}
      <g class="run">
        <title
          >{t(one.run.passed ? "sessions-run-passed" : "sessions-run-failed", {
            who: one.run.by,
            at: timeWords(one.run.began),
            minutes: whole(one.run.minutes),
          })}</title
        >
        {#each one.pieces as piece, i (i)}
          <path style:fill={colourAt(piece.along)} d={piece.d} />
        {/each}
        {#if one.gap}
          <path class="gap" d={one.gap} />
        {:else}
          <path class="belly" d={one.belly} />
          <path class="shine" d={one.shine} />
        {/if}
        {#each one.scales as scale, i (i)}<path
            class="scale"
            d={scale}
          />{/each}
        {#if one.seam}<path class="seam" d={one.seam} />{/if}
      </g>
      {#if one.timeAt !== null}
        <path
          class="tick"
          d={`M${one.timeAt} ${scene.height - 34}V${scene.height - 28}`}
        />
        <text
          class="time"
          x={one.timeAt}
          y={scene.height - 12}
          text-anchor="middle">{timeWords(one.run.began)}</text
        >
      {/if}
    {/each}
    {#each scene.legs.front as place, i (i)}
      <path class="leg" class:rear={i === 0} transform={place} d={LEG} />
    {/each}
    {@render wing(scene.wings.near, true)}

    {#if scene.fire}
      <circle
        cx={scene.fire.glow.x}
        cy={scene.fire.glow.y}
        r={scene.fire.glow.r}
        fill="url(#sessions-glow)"
      />
      <path class="flame" d={scene.fire.outer} fill="url(#sessions-fire)" />
      <path class="flame heart" d={scene.fire.inner} />
    {/if}

    <g
      class="head"
      transform={`translate(${scene.head.x} ${scene.head.y}) scale(${scene.head.scale})`}
    >
      <path
        class="crest"
        d="M-30 -20C-46 -30 -66 -30 -82 -20C-66 -18 -60 -12 -56 -4C-68 -4 -78 2 -84 12C-66 6 -52 8 -40 14L-4 14L8 -22Z"
      />
      <path
        class="streak"
        d="M-34 -14C-48 -20 -60 -18 -68 -13C-56 -10 -50 -4 -46 2C-54 4 -58 8 -62 12C-50 8 -40 10 -32 12Z"
      />
      <path
        class="streak green"
        d="M-26 -8C-38 -12 -46 -8 -52 -4C-42 -2 -38 4 -34 10L-20 12Z"
      />
      <path
        class="horn back"
        d="M4 -24C-4 -44 -26 -58 -54 -58C-38 -50 -26 -38 -16 -18Z"
      />
      {#if scene.fire}
        <path class="jaw" d="M34 11C46 13 58 19 68 22C60 29 40 28 24 19Z" />
        <path class="mouth" d="M36 12L64 21L60 14Z" />
      {:else}
        <path class="jaw" d="M34 9C48 10 60 12 70 9C62 19 40 22 24 17Z" />
      {/if}
      <path
        class="skull"
        d="M-34 -13C-22 -30 -2 -36 16 -33C28 -31 36 -24 46 -20C58 -16 74 -15 80 -7C83 0 80 7 72 8C62 9 52 9 42 10C32 20 10 24 -34 17Z"
      />
      <path class="cheek" d="M-34 6C-10 18 16 18 38 11C32 20 10 24 -34 17Z" />
      <path
        class="brow-light"
        d="M-8 -31C6 -36 24 -33 34 -25C24 -28 8 -30 -8 -31Z"
      />
      {#if scene.fire}
        <path class="teeth" d="M62 8L64.5 14L67 8ZM52 9L54 14L56.5 8.5Z" />
      {/if}
      <path
        class="horn"
        d="M14 -27C8 -50 -14 -66 -46 -70C-28 -58 -14 -44 -4 -24Z"
      />
      <path
        class="rings"
        d="M8 -36C2 -40 -4 -42 -9 -43M2 -46C-4 -51 -10 -53 -16 -54"
      />
      {#if eye === "shut"}
        <path class="closed" d="M10 -14Q22 -6 36 -13" />
      {:else}
        <path class="socket" d="M10 -14Q22 -27 36 -13Q22 -5 10 -14Z" />
        <circle class="iris" cx="23.5" cy="-14.5" r="6" />
        <ellipse class="slit" cx="24.5" cy="-14.5" rx="1.4" ry="5.6" />
        <circle class="glint" cx="21.5" cy="-17" r="1.3" />
        {#if eye === "half"}
          <path class="lid" d="M9 -14Q22 -29 37 -13Q23 -15 9 -14Z" />
        {/if}
        <path class="brow" d="M8 -17Q22 -31 38 -16" />
      {/if}
      <path class="nostril" d="M72 -8Q75 -6 74 -3" />
      <path class="ear" d="M-20 2C-10 8 -10 -8 -22 -12" />
    </g>

    {#each scene.sleep as z, i (i)}
      <path
        class="sleep"
        transform={`translate(${z.x} ${z.y}) scale(${0.8 + i * 0.35})`}
        d="M0 0H10L0 11H10"
      />
    {/each}

    {#if scene.cord}<path class="cord" d={scene.cord} />{/if}
    {#each scene.waits as d (d)}<path class="waits" {d} />{/each}
    {#each scene.lanterns as one, i (one.turn.waiting.id)}
      <path class="cord" d={`M${one.x} ${one.cord}V${one.y}`} />
      {#if one.first}
        <circle cx={one.x} cy={one.y + 24} r="52" fill="url(#sessions-glow)" />
      {/if}
      <g
        transform={`translate(${one.x - 20 * one.scale} ${one.y}) scale(${one.scale})`}
      >
        <g class="sway" class:odd={i % 2 === 1}>
          <title>{one.turn.waiting.by}</title>
          <LanternMark number={one.number} lit={one.first} />
        </g>
      </g>
    {/each}
    {#if scene.more}
      <text class="time" x={scene.more.x} y={scene.more.y} text-anchor="end"
        >{t("sessions-more-wait", { count: scene.more.count })}</text
      >
    {/if}
  </svg>

  <!-- What a stark theme shows instead (the owner, 15 Dec 2026, of High contrast: "keep it stark"): the same lengths as plain bars. -->
  <div class="bars" role="img" aria-label={label}>
    {#each runs as run (run.id)}
      <span
        class="bar"
        class:failed={!run.passed}
        style:flex-grow={Math.max(0.2, run.minutes)}
        ><span class="small">{whole(run.minutes)}</span></span
      >
    {/each}
    {#if running !== false}<span class="bar now"></span>{/if}
    {#each scene.lanterns as one (one.turn.waiting.id)}
      <svg class="waiting" viewBox="0 0 40 47">
        <LanternMark number={one.number} lit={one.first} />
      </svg>
    {/each}
  </div>
</div>

<style>
  /* The dragon's own colours, each worked out from a role of the theme, so a chosen theme colours it too. */
  .sky {
    --fin: var(--colour-band-3, var(--colour-series-1));
    --teal: var(--colour-band-2, var(--colour-observed));
    --green: var(--colour-band-1, var(--colour-series-3));
    --hide: oklch(from var(--colour-risk) 0.6 0.18 h);
    --hide-deep: oklch(from var(--colour-risk) 0.46 0.13 h);
    --hide-light: oklch(from var(--colour-risk) 0.72 0.15 h);
    --rust: color-mix(in oklab, var(--hide), var(--green) 38%);
    --gold: oklch(from var(--colour-accent) 0.86 0.14 calc(h + 18));
    --cream: oklch(from var(--colour-accent) 0.91 0.045 h);
    --crest: oklch(from var(--colour-comparison) 0.56 0.18 h);
    --crest-deep: oklch(from var(--colour-comparison) 0.36 0.13 h);
    --bone: oklch(from var(--colour-risk) 0.42 0.11 h);
    --night: var(--colour-canvas);
    background: radial-gradient(
      120% 150% at 74% 0,
      color-mix(in oklab, var(--colour-surface-soft), var(--crest) 22%),
      var(--colour-surface) 42%,
      var(--night) 82%
    );
  }
  .dragon {
    display: block;
    width: 100%;
  }
  .star {
    fill: var(--colour-text);
  }
  .hill {
    fill: color-mix(in oklab, var(--night), var(--colour-surface) 35%);
  }
  .hill.near {
    fill: oklch(from var(--night) calc(l - 0.05) c h);
  }
  .glow {
    stop-color: var(--gold);
    stop-opacity: 0.55;
  }
  .glow.end {
    stop-opacity: 0;
  }
  .hot {
    stop-color: oklch(from var(--colour-accent) 0.96 0.07 h);
  }
  .warm {
    stop-color: var(--colour-accent);
  }
  .far {
    stop-color: var(--hide);
    stop-opacity: 0.15;
  }
  .lit-wing {
    stop-color: oklch(from var(--colour-accent) 0.84 0.14 h);
  }
  .deep-wing {
    stop-color: oklch(from var(--colour-accent) 0.6 0.15 calc(h - 22));
  }
  .skin {
    fill: oklch(from var(--colour-accent) 0.43 0.1 calc(h - 24));
  }
  .wing.near .skin {
    fill: url("#sessions-wing");
  }
  .bones {
    fill: none;
    stroke: var(--bone);
    stroke-width: 3.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .claw,
  .horn {
    fill: var(--cream);
  }
  .horn.back {
    fill: oklch(from var(--cream) calc(l - 0.14) c h);
  }
  .rings {
    fill: none;
    stroke: oklch(from var(--cream) calc(l - 0.24) calc(c + 0.03) h);
    stroke-width: 2;
  }
  .fin {
    fill: var(--fin);
    stroke: oklch(from var(--fin) calc(l + 0.16) c h);
    stroke-width: 1.5;
  }
  .leg {
    fill: var(--hide);
  }
  .leg.rear {
    fill: var(--rust);
  }
  .leg.behind {
    fill: var(--hide-deep);
  }
  .plate {
    fill: var(--crest);
    stroke: var(--crest-deep);
    stroke-width: 0.8;
  }
  .plate.fifth {
    fill: var(--gold);
  }
  .bare {
    fill: color-mix(in oklab, var(--hide), var(--night) 45%);
  }
  .neck,
  .skull {
    fill: var(--hide);
  }
  .belly {
    fill: oklch(from var(--colour-accent) 0.86 0.08 h);
    opacity: 0.6;
  }
  .shine {
    fill: var(--colour-text);
    opacity: 0.13;
  }
  .gap {
    fill: var(--night);
    stroke: var(--colour-risk);
    stroke-width: 1.8;
    stroke-dasharray: 4 3;
  }
  .scale {
    fill: none;
    stroke: var(--night);
    stroke-opacity: 0.4;
    stroke-width: 1.2;
  }
  .seam {
    stroke: var(--night);
    stroke-width: 2.4;
  }
  .tick {
    stroke: var(--colour-text-muted);
  }
  .time {
    fill: var(--colour-text-muted);
    font-size: var(--type-caption);
  }
  .crest {
    fill: var(--crest);
  }
  .streak {
    fill: var(--gold);
    opacity: 0.85;
  }
  .streak.green {
    fill: var(--colour-success);
    opacity: 1;
  }
  .jaw {
    fill: oklch(from var(--hide) calc(l - 0.18) c h);
  }
  .mouth {
    fill: oklch(from var(--hide) 0.28 0.09 h);
  }
  .cheek {
    fill: var(--hide-deep);
  }
  .brow-light {
    fill: var(--hide-light);
  }
  .teeth {
    fill: var(--colour-text);
  }
  .socket,
  .slit {
    fill: var(--night);
  }
  .iris {
    fill: var(--colour-accent);
  }
  .glint {
    fill: var(--colour-text);
  }
  .lid {
    fill: var(--hide);
  }
  .brow,
  .nostril,
  .ear,
  .closed {
    fill: none;
    stroke: oklch(from var(--hide) 0.38 0.12 h);
    stroke-width: 3;
    stroke-linecap: round;
  }
  .nostril,
  .ear {
    stroke-width: 2.3;
  }
  .sleep {
    fill: none;
    stroke: var(--colour-text-muted);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .cord {
    fill: none;
    stroke: oklch(from var(--cream) calc(l - 0.18) calc(c + 0.03) h);
    stroke-width: 1.5;
  }
  .waits {
    fill: none;
    stroke: var(--colour-comparison);
    stroke-width: 2.4;
    stroke-dasharray: 1 5;
    stroke-linecap: round;
  }
  .heart {
    fill: oklch(from var(--colour-accent) 0.97 0.06 h);
  }
  .flame {
    transform-box: fill-box;
    transform-origin: 0 50%;
    animation: burn 0.9s ease-in-out infinite alternate;
  }
  .heart {
    animation-duration: 0.6s;
  }
  .sway {
    transform-box: fill-box;
    transform-origin: 50% 0;
    animation: sway 4s ease-in-out infinite alternate;
  }
  .sway.odd {
    animation-delay: -2s;
  }
  @keyframes burn {
    to {
      transform: scale(1.07, 0.86);
    }
  }
  @keyframes sway {
    from {
      transform: rotate(-2.4deg);
    }
    to {
      transform: rotate(2.4deg);
    }
  }

  .bars {
    display: none;
  }
  :global(:root[data-stark]) .sky {
    background: var(--colour-canvas);
  }
  :global(:root[data-stark]) .dragon {
    display: none;
  }
  :global(:root[data-stark]) .bars {
    display: flex;
    gap: 3px;
    align-items: center;
    padding: 18px 20px;
  }
  .bar {
    flex: 0 1 0;
    display: grid;
    place-items: center;
    min-width: 1.3rem;
    height: 36px;
    overflow: hidden;
    color: var(--colour-canvas);
    background: var(--colour-success);
    font-weight: 600;
  }
  .bar.failed {
    color: var(--colour-text);
    background: none;
    border: 2px dashed var(--colour-risk);
  }
  .bar.now {
    flex: none;
    width: 24px;
    background: var(--colour-accent);
  }
  .waiting {
    flex: none;
    width: 40px;
    height: 47px;
  }
</style>
