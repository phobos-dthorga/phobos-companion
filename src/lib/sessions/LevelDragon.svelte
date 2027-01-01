<script lang="ts">
  import { t } from "../i18n/runtime";
  import { colourAlong, type Along } from "./hide";
  import { drawLevel, type Shape } from "./levelDragon";
  import { barShare, STEP_WORDS, type Level } from "./levels";

  /**
   * One level's dragon (0.250.0; `docs/what-next.md`): its fire is danger, the fog round it uncertainty. A stark theme gets two plain bars
   * instead, the same word always the same length. The words beside it say all it shows.
   */
  let { level }: { level: Level } = $props();
  const id = $props.id();
  const scene = $derived(drawLevel(level.pose, level.danger, level.fog));

  const ALONG: Along = [
    [0, "--fin"],
    [0.13, "--teal"],
    [0.27, "--green"],
    [0.42, "--rust"],
    [0.55, "--hide"],
    [1, "--hide"],
  ];
  /** What is filled by a gradient, whose name is this picture's own: two pictures on a page never share one. */
  const FILLS: Record<string, string> = {
    wing: "wing",
    glow: "glow",
    flame: "fire",
  };
  const fillOf = (shape: Shape) =>
    shape.along !== undefined
      ? colourAlong(ALONG, shape.along)
      : FILLS[shape.is]
        ? `url("#${id}-${FILLS[shape.is]}")`
        : undefined;
</script>

<div class="sky">
  <svg
    class="dragon"
    viewBox={scene.view}
    preserveAspectRatio="xMidYMax meet"
    role="img"
    aria-label={t("next-picture", {
      level: t(level.name),
      danger: t(STEP_WORDS[level.danger]),
      fog: t(STEP_WORDS[level.fog]),
    })}
  >
    <defs>
      <radialGradient id={`${id}-glow`}>
        <stop class="gold" offset="0" />
        <stop class="gold end" offset="1" />
      </radialGradient>
      <radialGradient id={`${id}-mist`}>
        <stop class="mist" offset="0" />
        <stop class="mist half" offset="0.6" />
        <stop class="mist end" offset="1" />
      </radialGradient>
      <linearGradient id={`${id}-fire`}>
        <stop class="hot" offset="0" />
        <stop class="warm" offset="0.45" />
        <stop class="far" offset="1" />
      </linearGradient>
      <linearGradient id={`${id}-wing`} x1="0" y1="0" x2="0.5" y2="1">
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
    {#each scene.shapes as shape, i (i)}
      <!-- Set down in a group, so a flame that moves keeps its place. -->
      <g transform={shape.place}>
        {#if shape.round}
          <ellipse
            class={shape.is}
            style:fill={fillOf(shape)}
            cx={shape.round[0]}
            cy={shape.round[1]}
            rx={shape.round[2]}
            ry={shape.round[3]}
          />
        {:else}
          <path
            class={shape.is}
            style:fill={fillOf(shape)}
            stroke-width={shape.width}
            d={shape.d}
          />
        {/if}
      </g>
    {/each}
    {#each scene.fog as bank, i (i)}
      <g class="fog" class:odd={i % 2 === 1}>
        <ellipse
          style:fill={`url("#${id}-mist")`}
          cx={bank.cloud[0]}
          cy={bank.cloud[1]}
          rx={bank.cloud[2]}
          ry={bank.cloud[3]}
        />
        <path class="wisp" d={bank.line} />
      </g>
    {/each}
  </svg>
  <div class="bars" aria-hidden="true">
    <span>{t("next-danger")}</span>
    <i class="danger" style:width={`${barShare(level.danger)}%`}></i>
    <span>{t("next-uncertainty")}</span>
    <i class="unsure" style:width={`${barShare(level.fog)}%`}></i>
  </div>
</div>

<style>
  /* The dragon's own colours, each worked out from a role of the theme, as Dragon.svelte's are. */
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
    --fog: oklch(from var(--colour-comparison) 0.86 0.04 h);
    --night: var(--colour-canvas);
    container-type: inline-size;
  }
  .dragon {
    display: block;
    width: 100%;
    /* The ground goes on past the picture, as far as what holds it. */
    overflow: visible;
    pointer-events: none;
  }
  .star,
  .glint,
  .teeth {
    fill: var(--colour-text);
  }
  .hill {
    fill: oklch(from var(--night) calc(l - 0.05) c h);
  }
  .gold {
    stop-color: var(--gold);
    stop-opacity: 0.55;
  }
  .mist {
    stop-color: var(--fog);
    stop-opacity: 0.72;
  }
  .mist.half {
    stop-opacity: 0.42;
  }
  .gold.end,
  .mist.end {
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
  .bones,
  .fold {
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
    fill: color-mix(in oklab, var(--hide), var(--hide-deep) 35%);
  }
  .leg.behind {
    fill: var(--hide-deep);
  }
  .leg.line {
    fill: none;
    stroke: color-mix(in oklab, var(--hide), var(--hide-deep) 35%);
    stroke-linecap: round;
  }
  .leg.behind.line {
    stroke: var(--hide-deep);
  }
  .plate {
    fill: var(--crest);
    stroke: var(--crest-deep);
    stroke-width: 0.8;
  }
  .plate.fifth,
  .streak {
    fill: var(--gold);
  }
  .streak.green {
    fill: var(--colour-success);
  }
  .crest {
    fill: var(--crest);
  }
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
  .scale {
    fill: none;
    stroke: var(--night);
    stroke-opacity: 0.4;
    stroke-width: 1.2;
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
  .dark {
    fill: var(--night);
  }
  .iris {
    fill: var(--colour-accent);
  }
  .brow,
  .ear {
    fill: none;
    stroke: oklch(from var(--hide) 0.34 0.12 h);
    stroke-width: 3;
    stroke-linecap: round;
  }
  .brow.fine,
  .ear {
    stroke-width: 2.2;
  }
  .sleep {
    fill: none;
    stroke: var(--colour-text-muted);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .heart {
    fill: oklch(from var(--colour-accent) 0.97 0.06 h);
  }
  .wisp {
    fill: none;
    stroke: var(--fog);
    stroke-opacity: 0.5;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .flame {
    transform-box: fill-box;
    transform-origin: 0 50%;
    animation: burn 0.9s ease-in-out infinite alternate;
  }
  .heart {
    animation-duration: 0.6s;
  }
  .fog {
    animation: drift 9s ease-in-out infinite alternate;
  }
  .fog.odd {
    animation-direction: alternate-reverse;
  }
  @keyframes burn {
    to {
      transform: scale(1.06, 0.86);
    }
  }
  @keyframes drift {
    from {
      transform: translateX(-7px);
    }
    to {
      transform: translateX(9px);
    }
  }

  .bars {
    display: none;
  }
  :global(:root[data-stark]) .dragon {
    display: none;
  }
  :global(:root[data-stark]) .bars {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 10px 14px;
    align-items: center;
    padding: 18px;
  }
  i {
    display: block;
    box-sizing: border-box;
    height: 14px;
    min-width: 2px;
    border: 1px solid var(--colour-text);
  }
  .danger {
    background: var(--colour-risk);
  }
  .unsure {
    background: repeating-linear-gradient(
      90deg,
      var(--colour-text-muted) 0 3px,
      transparent 3px 8px
    );
  }
</style>
