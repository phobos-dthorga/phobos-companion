<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { playsNow } from "../shell/quiet.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import {
    CROSSES_MS,
    emptyFor,
    heightOf,
    oneBird,
    PRESSED_HEIGHT,
    PRESSED_WIDTH,
    type Bird,
  } from "./birds";
  import { find } from "./found.svelte";
  import Head from "./Head.svelte";
  import { holdsStill } from "./still.svelte";

  /**
   * A bird crosses the night sky now and then (0.256.0, D7 of `docs/delights.md`). Pressed, the dragon looks over the hills and says what
   * it is. The bird waits in the air while it is pointed at or has the keyboard, so it is never chased. Where nothing may move, and in a
   * stark theme, it sits on the horizon instead. None sets off while a game runs.
   */
  let { width, ground }: { width: number; ground: number } = $props();
  const { inFront } = thisPage();

  const SHOUTS_MS = 4_000;
  const sits = $derived(holdsStill());
  /** The one in the sky: which, how high, which way, and its number, so that each sets off afresh. */
  let flying = $state<{
    bird: Bird;
    high: number;
    back: boolean;
    number: number;
  } | null>(null);
  let shouts = $state(false);
  /** The dragon looks up on the side the bird is not, so its words never hide it. */
  let onRight = $state(false);
  let shouting: ReturnType<typeof setTimeout> | undefined;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let number = 0;

  const draw = () => ({
    bird: oneBird(Math.random()),
    high: Math.random(),
    back: Math.random() < 0.5,
    number: ++number,
  });

  function wait(first: boolean) {
    clearTimeout(waiting);
    waiting = setTimeout(() => void setOff(), emptyFor(first, Math.random()));
  }

  let shown = false;
  async function setOff() {
    const plays = await playsNow();
    if (!shown || sits) return;
    if (plays) wait(false);
    else flying = draw();
  }

  function gone() {
    flying = null;
    wait(false);
  }

  // Afresh when the page comes back, and when the theme or the computer's own choice says what may move.
  $effect(() => {
    if (!inFront()) return;
    const still = sits;
    untrack(() => {
      shown = true;
      if (still) flying = draw();
      else wait(true);
    });
    return () => {
      shown = false;
      clearTimeout(waiting);
      clearTimeout(shouting);
      flying = null;
      shouts = false;
    };
  });

  function press(event: MouseEvent) {
    const bird = event.currentTarget as HTMLElement;
    const sky = bird.parentElement!.getBoundingClientRect();
    const at = bird.getBoundingClientRect();
    onRight = at.x + at.width / 2 < sky.x + sky.width / 2;
    find("bird");
    clearTimeout(shouting);
    shouts = true;
    shouting = setTimeout(() => (shouts = false), SHOUTS_MS);
  }
</script>

<div class="air" style:height={`${ground}px`}>
  {#if flying}
    {@const { bird, high, back } = flying}
    {#key flying.number}
      <button
        type="button"
        class="bird"
        class:sits
        class:back
        aria-label={t(bird.name)}
        style:--across={`${width + PRESSED_WIDTH}px`}
        style:--crosses={`${CROSSES_MS}ms`}
        style:left={sits
          ? `${Math.round(width * 0.62)}px`
          : `${-PRESSED_WIDTH}px`}
        style:top={`${heightOf(ground, sits, high)}px`}
        style:width={`${PRESSED_WIDTH}px`}
        style:height={`${PRESSED_HEIGHT}px`}
        onclick={press}
        onanimationend={(event) => {
          if (event.target === event.currentTarget) gone();
        }}
      >
        <svg viewBox="0 0 64 44" aria-hidden="true">
          {#if sits}<path class="feet" d="M27 29V37M33 29V37" />{/if}
          <path class="body" d={bird.body} />
          <path class="light" d={bird.light} />
          <path
            class="wing"
            d={bird.wing}
            style:transform-origin={`${bird.joint[0]}px ${bird.joint[1]}px`}
          />
          <circle class="eye" cx={bird.eye[0]} cy={bird.eye[1]} r="1.3" />
        </svg>
      </button>
    {/key}
  {/if}
  <div class="dragon" class:right={onRight} role="status">
    {#if shouts}
      <div class="peeks">
        <Head eye="open" mouth="shout" />
      </div>
      <p>
        <span class="hidden-words">{t("play-shouts")}</span>{t("play-turkey")}
      </p>
    {/if}
  </div>
</div>

<style>
  .air {
    position: absolute;
    inset: 0 0 auto;
    overflow: hidden;
    pointer-events: none;
  }
  .bird {
    position: absolute;
    display: grid;
    place-items: center;
    padding: 0;
    background: none;
    border: 0;
    border-radius: 12px;
    cursor: pointer;
    pointer-events: auto;
    animation: cross var(--crosses) linear both;
  }
  .bird.back {
    animation-direction: reverse;
  }
  .bird:focus-visible {
    outline-offset: -3px;
  }
  .bird:is(:hover, :focus) {
    animation-play-state: paused;
  }
  svg {
    width: 64px;
    height: 44px;
  }
  .back svg {
    transform: scaleX(-1);
  }
  .body {
    fill: color-mix(in oklab, var(--colour-text), var(--colour-canvas) 48%);
  }
  .wing {
    fill: color-mix(in oklab, var(--colour-text), var(--colour-canvas) 30%);
    animation: beat 0.55s ease-in-out infinite alternate;
  }
  .light {
    fill: var(--colour-accent);
  }
  .eye {
    fill: var(--colour-canvas);
  }
  .feet {
    fill: none;
    stroke: var(--colour-accent);
    stroke-width: 1.6;
  }
  /* A bird that sits has its wing folded along its back. */
  .sits .wing {
    transform: rotate(-38deg) scale(0.72, 0.5);
  }
  .sits.bird,
  .sits .wing {
    animation: none;
  }
  :global(:root[data-stark]) :is(.body, .wing) {
    fill: var(--colour-canvas);
    stroke: var(--colour-text);
    stroke-width: 1.6;
  }
  :global(:root[data-stark]) .light {
    fill: none;
  }
  :global(:root[data-stark]) .eye {
    fill: var(--colour-text);
  }
  @keyframes cross {
    from {
      transform: translate(0, 0);
    }
    25% {
      transform: translate(calc(var(--across) * 0.25), -9px);
    }
    50% {
      transform: translate(calc(var(--across) * 0.5), 3px);
    }
    75% {
      transform: translate(calc(var(--across) * 0.75), -7px);
    }
    to {
      transform: translate(var(--across), 0);
    }
  }
  @keyframes beat {
    from {
      transform: scaleY(1);
    }
    to {
      transform: scaleY(-0.45);
    }
  }

  .dragon {
    position: absolute;
    inset: auto auto 0 4%;
    display: flex;
    align-items: flex-start;
  }
  .dragon.right {
    inset: auto 4% 0 auto;
    flex-direction: row-reverse;
  }
  .right .peeks :global(svg) {
    transform: scaleX(-1);
  }
  .right p {
    border-radius: 18px 18px 4px 18px;
  }
  .peeks {
    width: 10.5rem;
    margin-bottom: -6px;
    animation: peek 0.35s ease-out both;
  }
  @keyframes peek {
    from {
      transform: translateY(60%);
    }
  }
  p {
    margin: 0 0 14px;
    padding: 4px 16px;
    font-family: var(--font-display);
    font-size: 1.7rem;
    font-weight: 600;
    color: var(--colour-text);
    background: var(--colour-canvas);
    border: 2px solid var(--colour-accent);
    border-radius: 18px 18px 18px 4px;
  }
  :global(:root[data-stark]) .peeks {
    display: none;
  }
  :global(:root[data-stark]) p {
    border-color: var(--colour-text);
    border-radius: 0;
  }
</style>
