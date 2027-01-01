<script lang="ts">
  import { t } from "../i18n/runtime";
  import { timeWords } from "../shell/dates";
  import Mark from "./Mark.svelte";
  import { SHAPES, type Mark as MarkName } from "./marks";
  import { answerWords, clock, dayShort, minutesOf } from "./presentation";
  import { drawSky, type Star } from "./sky";
  import type { Story } from "./types";
  import { MARK_WORDS, eventWords } from "./words";
  import PlayPart from "../play/PlayPart.svelte";

  /**
   * The night sky (0.237.0; CC10 to CC13): one constellation for each session, from when the person left to when they came back, with
   * the checks as hills on the horizon and the first light at the edge. Every colour comes from the theme's roles. It is one picture
   * with a sentence of its own; the lists below it say everything it shows. A stark theme gets the same lanes with nothing behind
   * them, and blocks in place of the hills.
   */
  let { story, only }: { story: Story; only: string | null } = $props();

  let width = $state(0);
  /** A person's larger text needs taller lanes, so the picture asks how large it is. */
  let letters = $state<HTMLElement>();
  let tall = $state(16);
  $effect(() => {
    if (!letters) return;
    const watch = new ResizeObserver(() => {
      tall = letters?.offsetHeight || 16;
    });
    watch.observe(letters);
    return () => watch.disconnect();
  });
  const sky = $derived(drawSky(story, width, tall / 16));
  const said = $derived(
    answerWords(story)
      .map((words) => t(words.key, words.args))
      .join(" "),
  );
  const KEY: MarkName[] = [
    "landed",
    "elsewhere",
    "failed",
    "mended",
    "turned",
    "message",
    "stop",
  ];

  function titleOf(star: Star): string {
    const words = star.events.map((event) => {
      const one = eventWords(event);
      return `${clock(event.at, story.window.to)}: ${one.text ?? t(one.words.key, one.words.args)}`;
    });
    return [t(MARK_WORDS[star.mark]), ...words].join("\n");
  }
</script>

<div class="night">
  <div class="sky" bind:clientWidth={width}>
    <span class="letters" bind:this={letters} aria-hidden="true"></span>
    <svg
      viewBox={`0 0 ${sky.width} ${sky.height}`}
      style:height={`${sky.height}px`}
      role="img"
      aria-label={t("story-picture", {
        count: sky.lanes.filter((lane) => lane.session).length,
        answer: said,
      })}
    >
      <defs>
        <radialGradient id="story-dawn">
          <stop class="dawn-in" offset="0" />
          <stop class="dawn-mid" offset="0.45" />
          <stop class="dawn-out" offset="1" />
        </radialGradient>
        <radialGradient id="story-shine">
          <stop class="shine-in" offset="0" />
          <stop class="shine-out" offset="1" />
        </radialGradient>
        <clipPath id="story-above">
          <rect width={sky.width} height={sky.ground} />
        </clipPath>
      </defs>

      <g class="only-lit">
        {#each sky.dust as one, i (i)}
          <circle
            class="dust"
            cx={one.x}
            cy={one.y}
            r={one.r}
            opacity={one.faint}
          />
        {/each}
        {#if sky.dawn}
          <circle
            cx={sky.dawn.x}
            cy={sky.dawn.y}
            r={sky.dawn.r}
            fill="url(#story-dawn)"
            clip-path="url(#story-above)"
          />
        {/if}
      </g>

      {#each sky.ticks as tick (tick.at)}
        <path class="hour" d={`M${tick.x} 14V${sky.ground}`} />
        <text class="caption" x={tick.x} y={sky.timesAt} text-anchor="middle"
          >{tick.day
            ? dayShort(new Date(tick.at).toISOString())
            : timeWords(new Date(tick.at).toISOString())}</text
        >
      {/each}

      <path class="far only-lit" d={sky.land[0]} />
      <path class="far near only-lit" d={sky.land[1]} />
      <g clip-path="url(#story-above)">
        {#each sky.hills as hill, i (i)}
          <g
            class="hill"
            class:broken={hill.run.passed === false}
            class:unsure={hill.run.passed === null}
            class:dim={only !== null && hill.run.session !== only}
          >
            <title
              >{t(
                hill.run.passed === false
                  ? "story-hill-failed"
                  : hill.run.passed
                    ? "story-hill-passed"
                    : "story-hill-unknown",
                {
                  at: clock(hill.run.began, story.window.to),
                  minutes: minutesOf(hill.run.minutes),
                },
              )}</title
            >
            <path class="round" d={hill.d} />
            <rect
              class="block"
              x={hill.block.x}
              y={hill.block.y}
              width={hill.block.width}
              height={hill.block.height}
            />
          </g>
        {/each}
      </g>
      <path class="ground" d={`M0 ${sky.ground}H${sky.width}`} />

      {#each sky.lanes as lane (lane.session?.key ?? "")}
        <g
          class="lane"
          class:dim={only !== null && lane.session?.key !== only}
          class:chosen={only !== null && lane.session?.key === only}
        >
          <text class="name" x={lane.nameAt.x} y={lane.nameAt.y}
            >{lane.session ? lane.name : t("story-nobodys")}<title
              >{lane.session?.name ?? t("story-nobodys-how")}</title
            ></text
          >
          {#if lane.quiet}<path class="quiet" d={lane.quiet} />{/if}
          {#if lane.worked}<path class="worked" d={lane.worked} />{/if}
          {#each lane.stars as star, i (i)}
            <g
              data-mark={star.mark}
              transform={`translate(${star.x.toFixed(1)} ${star.y.toFixed(1)}) scale(${star.size.toFixed(2)})`}
            >
              <title>{titleOf(star)}</title>
              {#if star.mark === "landed"}
                <circle
                  class="shine only-lit"
                  r="17"
                  fill="url(#story-shine)"
                />
              {/if}
              {#if star.mark !== "landed"}
                <circle class="behind" r="8" />
              {/if}
              {#if SHAPES[star.mark].fill}
                <path class="fill" d={SHAPES[star.mark].fill} />
              {/if}
              {#if SHAPES[star.mark].line}
                <path class="line" d={SHAPES[star.mark].line} />
              {/if}
            </g>
          {/each}
        </g>
      {/each}
    </svg>
    <PlayPart
      part={() => import("../play/Birds.svelte")}
      given={{ width: sky.width, ground: sky.ground }}
    />
  </div>
  <div class="key small">
    <ul>
      {#each KEY as mark (mark)}
        <li><Mark {mark} />{t(MARK_WORDS[mark])}</li>
      {/each}
      <li>
        <svg class="sample" viewBox="0 0 26 24" aria-hidden="true">
          <path class="worked" d="M1 12H25" />
        </svg>{t("story-key-worked")}
      </li>
      <li>
        <svg class="sample" viewBox="0 0 26 24" aria-hidden="true">
          <path class="quiet" d="M1 12H25" />
        </svg>{t("story-key-quiet")}
      </li>
      <li class="hills">
        <Mark mark="passed" />{t("story-key-hill")}
      </li>
      <li class="blocks">{t("story-key-block")}</li>
    </ul>
    {#if sky.more > 0}
      <p class="muted">{t("story-more-sessions", { count: sky.more })}</p>
    {/if}
  </div>
</div>

<style>
  /* The night's own colours, each worked out from a role of the theme, so a chosen theme colours it too. */
  .night {
    --tide: var(--colour-band-2, var(--colour-observed));
    --fin: var(--colour-band-3, var(--colour-series-1));
  }
  .sky {
    --gold: oklch(from var(--colour-accent) 0.88 0.13 calc(h + 14));
    --deep: color-mix(in oklab, var(--colour-canvas), var(--fin) 10%);
    position: relative;
    background:
      radial-gradient(
        90% 120% at 30% 0,
        color-mix(
          in oklab,
          var(--colour-surface-soft),
          var(--colour-comparison) 16%
        ),
        transparent 70%
      ),
      linear-gradient(
        var(--deep),
        color-mix(in oklab, var(--colour-surface), var(--tide) 9%)
      );
  }
  .letters {
    position: absolute;
    width: 1px;
    height: 1rem;
    visibility: hidden;
  }
  svg[role="img"] {
    display: block;
    width: 100%;
  }
  .dust {
    fill: var(--colour-text);
  }
  .dawn-in {
    stop-color: oklch(from var(--colour-accent) 0.9 0.11 h);
    stop-opacity: 0.75;
  }
  .dawn-mid {
    stop-color: oklch(from var(--colour-risk) 0.68 0.15 calc(h + 12));
    stop-opacity: 0.28;
  }
  .dawn-out {
    stop-color: var(--colour-comparison);
    stop-opacity: 0;
  }
  .shine-in {
    stop-color: var(--gold);
    stop-opacity: 0.6;
  }
  .shine-out {
    stop-color: var(--gold);
    stop-opacity: 0;
  }
  .hour {
    fill: none;
    stroke: var(--colour-line);
    stroke-width: 1;
    stroke-dasharray: 1 7;
    stroke-linecap: round;
  }
  .ground {
    stroke: var(--colour-line);
    stroke-width: 1.5;
  }
  .caption,
  .name {
    fill: var(--colour-text-muted);
    font-size: var(--type-caption);
  }
  .name {
    fill: var(--colour-text);
  }
  .chosen .name {
    font-weight: 700;
  }
  .far {
    fill: color-mix(in oklab, var(--colour-canvas), var(--fin) 13%);
    opacity: 0.7;
  }
  .far.near {
    fill: color-mix(in oklab, var(--colour-canvas), var(--tide) 11%);
    opacity: 0.9;
  }
  .round {
    fill: color-mix(in oklab, var(--colour-canvas), var(--tide) 34%);
    stroke: color-mix(in oklab, var(--colour-canvas), var(--tide) 62%);
    stroke-width: 1;
    opacity: 0.86;
  }
  .broken .round {
    fill: var(--deep);
    stroke: var(--colour-risk);
    stroke-width: 1.6;
    stroke-dasharray: 4 3;
  }
  .unsure .round {
    fill: none;
  }
  .block {
    display: none;
  }
  .worked {
    fill: none;
    stroke: color-mix(in oklab, var(--colour-text), var(--tide) 45%);
    stroke-width: 1.7;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .quiet {
    fill: none;
    stroke: var(--colour-text-muted);
    stroke-width: 1.4;
    stroke-dasharray: 0.5 6;
    stroke-linecap: round;
  }
  .behind {
    fill: var(--deep);
    opacity: 0.8;
  }
  [data-mark] {
    --ink: var(--colour-text-muted);
  }
  [data-mark="landed"],
  [data-mark="elsewhere"] {
    --ink: var(--gold);
  }
  [data-mark="failed"] {
    --ink: var(--colour-risk);
  }
  [data-mark="turned"] {
    --ink: var(--colour-comparison);
  }
  [data-mark="stop"] {
    --ink: var(--colour-observed);
  }
  .fill {
    fill: var(--ink);
  }
  .line {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .dim {
    opacity: 0.22;
  }
  .shine {
    transform-box: fill-box;
    transform-origin: center;
    animation: shine 5s ease-in-out infinite alternate;
  }
  .lane:nth-child(even) .shine {
    animation-delay: -2.4s;
  }
  @keyframes shine {
    from {
      transform: scale(0.8);
      opacity: 0.55;
    }
  }

  .key {
    padding: 12px 20px 14px;
  }
  .key ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 22px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .key li {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .key p {
    margin: 8px 0 0;
  }
  .sample {
    flex: none;
    width: 1.6rem;
    height: 1.4rem;
  }
  .key .blocks,
  :global(:root[data-stark]) .key .hills {
    display: none;
  }

  /* A stark theme: the same lanes and marks, nothing behind them (the owner, 15 Dec 2026, of High contrast: "keep it stark"). */
  :global(:root[data-stark]) .sky {
    --gold: var(--colour-accent);
    --deep: var(--colour-canvas);
    background: var(--colour-canvas);
  }
  :global(:root[data-stark]) .only-lit,
  :global(:root[data-stark]) .round {
    display: none;
  }
  :global(:root[data-stark]) .block {
    display: block;
    fill: var(--colour-success);
  }
  :global(:root[data-stark]) .broken .block {
    fill: none;
    stroke: var(--colour-risk);
    stroke-width: 2;
    stroke-dasharray: 4 3;
  }
  :global(:root[data-stark]) .unsure .block {
    fill: none;
    stroke: var(--colour-text-muted);
    stroke-width: 2;
  }
  :global(:root[data-stark]) .worked {
    stroke: var(--colour-text);
  }
  :global(:root[data-stark]) .key .blocks {
    display: flex;
  }
</style>
