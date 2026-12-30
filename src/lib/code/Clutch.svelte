<script lang="ts">
  import { tick } from "svelte";
  import { t } from "../i18n/runtime";
  import { versionWords } from "../changelog/presentation";
  import LanternMark from "../sessions/LanternMark.svelte";
  import { drawClutch, type ClutchVersion, type FarNest } from "./clutch";
  import { roomForBands, type Egg } from "./clutchEgg";
  import ClutchEgg from "./ClutchEgg.svelte";
  import type { Look } from "./clutchLooks";
  import ClutchMark from "./ClutchMark.svelte";
  import ClutchMother from "./ClutchMother.svelte";

  /**
   * A page of versions as a dragon's clutch (0.241.0; the owner, 30 Dec 2026: "spectacularly visual"): an egg for each version, a
   * band of its shell for each entry, and the pages before and after as nests further back. A press on an egg goes to that version
   * below; a press on a nest turns the page. A stark theme gets the same eggs and buttons, flat, with no cavern round them.
   */
  type Shown = Omit<ClutchVersion, "name" | "facts">;
  let {
    versions,
    older,
    newer,
    looks,
    none,
    onpick,
    onturn,
  }: {
    versions: readonly Shown[];
    older: readonly Shown[];
    newer: readonly Shown[];
    looks: ReadonlyMap<string, Look>;
    /** What the nest says when no egg is in it. */
    none: string;
    onpick: (index: number) => void;
    onturn: (way: "older" | "newer") => void;
  } = $props();

  const id = $props.id();
  /** An egg this small still shows every entry of a version with fewer; past it, the words say how many are drawn. */
  const SURELY_ROOM = roomForBands(84);

  let width = $state(0);
  let stage = $state<HTMLElement>();
  /** A person's larger text needs more room under the eggs, so the picture asks how large it is. */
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

  const factsOf = (count: number, drawn: number) =>
    drawn < count
      ? t("changes-clutch-entries-drawn", { count, drawn })
      : t("changes-clutch-entries", { count });
  const worded = (one: Shown): ClutchVersion => ({
    ...one,
    name: versionWords(one.version),
    facts: factsOf(
      one.sections.length,
      Math.min(one.sections.length, SURELY_ROOM),
    ),
  });
  const scene = $derived(
    drawClutch({
      versions: versions.map(worded),
      older: older.map(worded),
      newer: newer.map(worded),
      looks,
      width,
      letters: tall / 16,
    }),
  );
  const hatching = $derived(versions.some((one) => one.hatching));
  const waiting = $derived(versions.some((one) => one.waiting > 0));
  /** The key: every section on this page, the one with most entries first. */
  const key = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const one of versions)
      for (const section of one.sections)
        counts.set(section, (counts.get(section) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  });

  function saysOf(one: ClutchVersion, egg: Egg): string {
    const entries = factsOf(egg.entries, egg.bands.length);
    return one.waiting > 0
      ? t("changes-clutch-egg-waiting", {
          version: one.name,
          entries,
          count: one.waiting,
        })
      : t("changes-clutch-egg", { version: one.name, entries });
  }

  /** Turning to the first or the last page takes that nest away: the keyboard then goes to the newest egg here. */
  async function turn(way: "older" | "newer") {
    onturn(way);
    await tick();
    if (document.activeElement === document.body)
      stage?.querySelector<HTMLElement>("button.egg-press")?.focus({
        preventScroll: true,
      });
  }
</script>

{#snippet straw(one: { deep: string; mid: string; bright: string })}
  <path class="straw deep" d={one.deep} />
  <path class="straw mid" d={one.mid} />
  <path class="straw bright" d={one.bright} />
{/snippet}

{#snippet far(nest: FarNest, way: "older" | "newer")}
  {@const first = nest.eggs.length > 0 ? (way === "older" ? older : newer) : []}
  <button
    type="button"
    class="far-press"
    style:left={`${nest.press.x}px`}
    style:top={`${nest.press.y}px`}
    style:width={`${nest.press.width}px`}
    style:min-height={`${nest.press.height}px`}
    style:padding-top={`${nest.words}px`}
    onclick={() => turn(way)}
  >
    <svg
      class="far-eggs"
      viewBox={`${nest.press.x} ${nest.press.y} ${nest.press.width} ${nest.words}`}
      style:height={`${nest.words}px`}
      aria-hidden="true"
    >
      <path class="straw deep" d={nest.dark} />
      {#each nest.eggs as one, i (i)}
        <g
          transform={`translate(${one.x} ${one.y}) rotate(${one.lean} ${one.egg.width / 2} ${one.egg.height})`}
        >
          <ClutchEgg egg={one.egg} id={`${id}-${way}-${i}`} />
        </g>
      {/each}
      <path class="straw mid" d={nest.straw} />
    </svg>
    <span class="far-name"
      >{t(
        way === "older" ? "changes-clutch-older" : "changes-clutch-newer",
      )}</span
    >
    {#if first.length > 0}
      <span class="far-range"
        >{first.length > 1
          ? t("changes-clutch-range", {
              from: versionWords(first[0]!.version),
              to: versionWords(first.at(-1)!.version),
            })
          : versionWords(first[0]!.version)}</span
      >
    {/if}
  </button>
{/snippet}

<div
  class="clutch"
  role="group"
  aria-label={t("changes-clutch-label")}
  bind:clientWidth={width}
>
  <span class="letters" bind:this={letters} aria-hidden="true"></span>
  <div
    class="stage"
    bind:this={stage}
    style:height={`${scene.height}px`}
    style:--above={`${scene.above}px`}
  >
    <svg
      class="scenery"
      viewBox={`0 0 ${scene.width} ${scene.height}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop class="glow" offset="0" />
          <stop class="glow half" offset="0.5" />
          <stop class="glow end" offset="1" />
        </radialGradient>
        <radialGradient id={`${id}-cool`}>
          <stop class="cool" offset="0" />
          <stop class="cool end" offset="1" />
        </radialGradient>
        <linearGradient id={`${id}-stone`} x1="0" y1="0" x2="0" y2="1">
          <stop class="stone-top" offset="0" />
          <stop class="stone-mid" offset="0.4" />
          <stop class="stone-low" offset="1" />
        </linearGradient>
        <linearGradient id={`${id}-rock`} x1="0" y1="0" x2="0" y2="1">
          <stop class="stone-top" offset="0" />
          <stop class="stone-low" offset="1" />
        </linearGradient>
      </defs>
      <ellipse
        cx={scene.middle}
        cy={scene.floor * 0.62}
        rx={Math.max(scene.width * 0.46, scene.floor)}
        ry={scene.floor * 0.95}
        fill={`url(#${id}-glow)`}
        opacity="0.5"
      />
      {#each scene.crystals as one, i (i)}
        {#if i % 3 === 1}
          <circle
            cx={one.x}
            cy={one.y}
            r={90 * scene.unit}
            fill={`url(#${id}-cool)`}
          />
        {/if}
      {/each}
      <path class="roof" d={scene.roofs[0]} />
      <path class="roof near" d={scene.roofs[1]} />
      <path class="teeth" d={scene.teeth} />
      {#each [scene.newer, scene.older] as nest, i (i)}
        {#if nest}
          <path class="rock" d={nest.rock} fill={`url(#${id}-rock)`} />
          <path class="lip" d={nest.lip} />
        {/if}
      {/each}
      <ClutchMother
        mother={scene.mother}
        part="behind"
        watching={hatching}
        {id}
      />
      <ellipse
        class="onhide"
        cx={scene.middle}
        cy={scene.floor * 1.02}
        rx={Math.max(scene.half * 1.25, scene.floor * 0.8)}
        ry={scene.floor * 0.62}
        fill={`url(#${id}-glow)`}
      />
      {#each scene.crystals as one, i (i)}
        <path class="crystal" d={one.faces[0]} />
        <path class="crystal shaded" d={one.faces[1]} />
        <path class="crystal cut" d={one.faces[2]} />
      {/each}
      <path d={scene.ground} fill={`url(#${id}-stone)`} />
      <path class="lip" d={scene.groundLip} />
      {@render straw(scene.bed)}
      {#each scene.eggs as one, i (i)}
        <ellipse
          class="under-egg"
          cx={one.x + one.egg.width / 2}
          cy={one.y + one.egg.height - 5 * scene.unit}
          rx={one.egg.width * 0.52}
          ry={one.egg.height * 0.075}
        />
      {/each}
    </svg>
    <!-- What moves is drawn apart, so the cavern behind it is never drawn again for it. -->
    <svg
      class="scenery"
      viewBox={`0 0 ${scene.width} ${scene.height}`}
      aria-hidden="true"
    >
      {#each scene.eggs as one, i (i)}
        {#if one.version.hatching}
          <circle
            class="hatch-glow"
            cx={one.x + one.egg.width / 2}
            cy={one.y + one.egg.height * 0.5}
            r={one.egg.height * 1.05}
            fill={`url(#${id}-glow)`}
          />
        {/if}
      {/each}
      {#each scene.mother.breath as d, i (i)}
        <path class="breath" class:second={i === 1} {d} />
      {/each}
      {#each scene.motes as one, i (i)}
        <circle
          class="mote"
          cx={one.x}
          cy={one.y}
          r={one.r}
          opacity={one.faint}
          style:animation-delay={`${-(i % 7)}s`}
        />
      {/each}
    </svg>

    {#if scene.newer}{@render far(scene.newer, "newer")}{/if}
    {#each scene.eggs as one, i (i)}
      <button
        type="button"
        class="egg-press"
        style:left={`${one.press.x}px`}
        style:top={`${one.press.y}px`}
        style:width={`${one.press.width}px`}
        style:height={`${one.press.height}px`}
        style:padding-top={`${one.words}px`}
        aria-label={saysOf(one.version, one.egg)}
        onclick={() => onpick(i)}
      >
        <svg
          class="egg-svg"
          viewBox={`${one.press.x} ${one.press.y} ${one.press.width} ${one.words}`}
          style:height={`${one.words}px`}
          aria-hidden="true"
        >
          <g
            class="lifted"
            transform={`translate(${one.x} ${one.y}) rotate(${one.lean} ${one.egg.width / 2} ${one.egg.height})`}
          >
            <ClutchEgg egg={one.egg} id={`${id}-egg-${i}`} />
          </g>
        </svg>
        <span class="name" style:font-size={`${scene.nameRem}rem`}
          >{one.version.name}</span
        >
        <span class="facts"
          >{factsOf(one.egg.entries, one.egg.bands.length)}</span
        >
      </button>
    {/each}

    <svg
      class="scenery before"
      viewBox={`0 0 ${scene.width} ${scene.height}`}
      aria-hidden="true"
    >
      {#each scene.rims as rim, i (i)}
        {#if i === scene.rims.length - 1}
          <g class="only-lit"
            ><ClutchMother
              mother={scene.mother}
              part="front"
              watching={false}
              {id}
            /></g
          >
        {/if}
        <g class="only-lit">{@render straw(rim)}</g>
      {/each}
      <g class="only-lit">
        {#each scene.tufts as one, i (i)}<path
            class={`tuft ${one.kind}`}
            d={one.d}
          />{/each}
      </g>
      {#each scene.eggs as one, i (i)}
        {#if one.lantern}
          <circle
            class="only-lit"
            cx={one.lantern.x + 20 * one.lantern.scale}
            cy={one.lantern.y + 24 * one.lantern.scale}
            r={46 * one.lantern.scale}
            fill={`url(#${id}-glow)`}
          />
          <g
            transform={`translate(${one.lantern.x} ${one.lantern.y}) scale(${one.lantern.scale})`}
          >
            <LanternMark number={one.version.waiting} lit />
          </g>
        {/if}
      {/each}
    </svg>
    {#if scene.older}{@render far(scene.older, "older")}{/if}
    {#if versions.length === 0}<p class="none">{none}</p>{/if}
  </div>

  {#if versions.length > 0}
    <div class="key">
      <p class="muted">{t("changes-clutch-key")}</p>
      <ul>
        {#each key as [section, count] (section)}
          {@const look = looks.get(section)}
          <li>
            {#if look}<ClutchMark {section} {look} />{/if}
            <span
              ><strong>{section || t("changes-clutch-no-section")}</strong>
              <span class="muted">{t("changes-clutch-entries", { count })}</span
              ></span
            >
          </li>
        {/each}
        {#if hatching}
          <li>
            <ClutchMark hatching />
            <span>{t("changes-clutch-key-hatching")}</span>
          </li>
        {/if}
        {#if waiting}
          <li>
            <svg class="lantern" viewBox="0 0 40 47" aria-hidden="true">
              <LanternMark number={1} lit />
            </svg>
            <span>{t("changes-clutch-key-waiting")}</span>
          </li>
        {/if}
      </ul>
    </div>
  {/if}
</div>

<style>
  .clutch {
    /* The far dark of the cavern: a light theme's is a pale one, so words over it read there too. */
    --night: oklch(from var(--colour-canvas) max(0.02, calc(l - 0.06)) c h);
    --dark: oklch(from var(--colour-canvas) min(0.12, calc(l * 0.6)) c h);
    --gold: oklch(from var(--colour-accent) 0.82 0.14 h);
    position: relative;
    margin-block: 12px 16px;
    overflow: hidden;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    background: var(--night);
  }
  .letters {
    position: absolute;
    height: 1rem;
    visibility: hidden;
  }
  .stage {
    position: relative;
    background: radial-gradient(
      100% 120% at 50% 40%,
      color-mix(
        in oklab,
        var(--colour-surface-soft),
        var(--colour-comparison) 9%
      ),
      var(--colour-surface) 38%,
      var(--night) 86%
    );
  }
  .scenery {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .glow {
    stop-color: var(--gold);
    stop-opacity: 0.62;
  }
  .glow.half {
    stop-color: oklch(from var(--colour-accent) 0.72 0.15 calc(h - 14));
    stop-opacity: 0.22;
  }
  .glow.end {
    stop-opacity: 0;
  }
  .cool {
    stop-color: var(--colour-band-2, var(--colour-observed));
    stop-opacity: 0.3;
  }
  .cool.end {
    stop-opacity: 0;
  }
  .onhide {
    opacity: 0.42;
  }
  .roof,
  .teeth {
    fill: color-mix(
      in oklab,
      var(--colour-canvas),
      var(--colour-surface-soft) 46%
    );
  }
  .roof.near {
    fill: color-mix(in oklab, var(--night), var(--colour-surface) 45%);
  }
  .teeth {
    fill: color-mix(in oklab, var(--night), var(--colour-surface-soft) 40%);
  }
  .stone-top {
    stop-color: var(--colour-surface-soft);
  }
  .stone-mid {
    stop-color: var(--colour-surface);
  }
  .stone-low {
    stop-color: var(--night);
  }
  .lip {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.7 0.08 h);
    stroke-width: 1.3;
    opacity: 0.55;
  }
  .crystal {
    fill: oklch(from var(--colour-band-2, var(--colour-observed)) 0.66 0.11 h);
    opacity: 0.85;
  }
  .crystal.shaded {
    fill: oklch(from var(--colour-band-3, var(--colour-series-1)) 0.4 0.11 h);
  }
  .crystal.cut {
    fill: oklch(from var(--colour-band-2, var(--colour-observed)) 0.88 0.07 h);
  }
  .straw.deep {
    fill: oklch(from var(--colour-accent) 0.3 0.06 calc(h - 14));
  }
  .straw.mid {
    fill: oklch(from var(--colour-accent) 0.47 0.085 calc(h - 6));
  }
  .straw.bright {
    fill: oklch(from var(--colour-accent) 0.68 0.105 h);
  }
  .under-egg {
    fill: var(--dark);
    opacity: 0.72;
  }
  .tuft.far {
    fill: oklch(from var(--colour-comparison) 0.5 0.17 h);
  }
  .tuft.gold {
    fill: oklch(from var(--colour-accent) 0.8 0.13 calc(h + 12));
  }
  .tuft.leaf {
    fill: oklch(from var(--colour-success) 0.66 0.14 h);
  }
  .mote {
    fill: var(--gold);
    animation: glint 7s ease-in-out infinite alternate;
  }
  .breath {
    fill: none;
    stroke: var(--colour-text);
    stroke-width: 2.4;
    stroke-linecap: round;
    opacity: 0.22;
    animation: drift 6s ease-in-out infinite alternate;
  }
  .breath.second {
    animation-delay: -3s;
  }
  .hatch-glow {
    animation: breathe 4.6s ease-in-out infinite alternate;
  }
  @keyframes drift {
    from {
      opacity: 0.06;
    }
    to {
      opacity: 0.32;
    }
  }
  @keyframes glint {
    to {
      transform: translateY(-7px);
    }
  }
  @keyframes breathe {
    from {
      opacity: 0.6;
    }
    to {
      opacity: 1;
    }
  }

  .egg-press,
  .far-press {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0 3px;
    font: inherit;
    text-align: center;
    color: var(--colour-text);
    background: none;
    border: 0;
    border-radius: 14px;
    cursor: pointer;
  }
  .egg-press:focus-visible,
  .far-press:focus-visible {
    outline-offset: -3px;
  }
  .egg-svg,
  .far-eggs {
    position: absolute;
    inset: 0 0 auto;
    width: 100%;
    overflow: visible;
  }
  .egg-press:hover .egg-svg,
  .egg-press:focus-visible .egg-svg {
    filter: brightness(1.16);
  }
  .far-eggs {
    filter: brightness(0.66) saturate(0.86);
  }
  .far-press:hover .far-eggs,
  .far-press:focus-visible .far-eggs {
    filter: none;
  }
  .name {
    max-width: 100%;
    overflow-wrap: anywhere;
    font-family: var(--font-display);
    font-weight: 600;
    line-height: 1.2;
    text-shadow: 0 1px 6px var(--night);
  }
  .facts,
  .far-range {
    font-size: var(--type-caption);
    line-height: 1.4;
    color: var(--colour-text-muted);
  }
  .egg-press:hover .name,
  .far-press:hover .far-name {
    text-decoration: underline;
    text-decoration-color: var(--colour-accent);
    text-underline-offset: 4px;
  }
  .far-name {
    font-size: var(--type-small);
    font-weight: 600;
    line-height: 1.3;
  }
  .far-range {
    overflow-wrap: anywhere;
  }
  .none {
    position: absolute;
    inset: auto 0 14px;
    text-align: center;
  }

  .key {
    padding: 10px 18px 14px;
    background: var(--colour-surface);
    border-top: 1px solid var(--colour-line);
    font-size: var(--type-small);
  }
  .key ul {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 26px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }
  .key li {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .lantern {
    width: 31px;
    height: 36px;
  }

  /* A stark theme keeps its plainness (the owner, 15 Dec 2026: "keep it stark"): the eggs and their buttons, and nothing behind. */
  :global(:root[data-stark]) .clutch,
  :global(:root[data-stark]) .stage {
    background: var(--colour-canvas);
  }
  :global(:root[data-stark]) .stage {
    margin-top: calc(var(--above) * -1);
  }
  :global(:root[data-stark]) .scenery:not(.before),
  :global(:root[data-stark]) .only-lit,
  :global(:root[data-stark]) .far-eggs .straw {
    display: none;
  }
  :global(:root[data-stark]) .far-eggs {
    filter: none;
  }
</style>
