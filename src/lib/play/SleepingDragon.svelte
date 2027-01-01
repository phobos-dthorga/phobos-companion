<script lang="ts">
  import { t } from "../i18n/runtime";
  import Eye from "../sessions/Eye.svelte";
  import { find } from "./found.svelte";

  /**
   * The sleeping dragon can be petted (0.256.0, D2 of `docs/delights.md`): one eye opens, it blows a smoke ring, and it sleeps again. The
   * button lies over the whole of it, so it is easily pressed; the picture itself opens the eye. A stark theme, which draws no dragon,
   * gets a plain eye to press.
   */
  let {
    head,
    width,
    bottom,
    onawake,
  }: {
    /** Where its head lies in the picture, in the picture's own pixels. */
    head: { x: number; y: number; scale: number };
    width: number;
    /** The button ends here, above whatever hangs under the dragon. */
    bottom: number;
    onawake: (awake: boolean) => void;
  } = $props();

  const AWAKE_MS = 4_000;
  let awake = $state(false);
  let pets = $state(0);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function turn(to: boolean) {
    awake = to;
    onawake(to);
  }

  function pet() {
    clearTimeout(timer);
    pets += 1;
    turn(true);
    find("pet");
    timer = setTimeout(() => turn(false), AWAKE_MS);
  }

  $effect(() => () => {
    clearTimeout(timer);
    onawake(false);
  });

  const left = $derived(width * 0.03);
  const top = $derived(Math.max(0, head.y - 76 * head.scale));
</script>

<button
  type="button"
  class="pet"
  aria-label={t("play-pet")}
  style:left={`${left}px`}
  style:top={`${top}px`}
  style:width={`${head.x + 86 * head.scale - left}px`}
  style:height={`${bottom - top}px`}
  onclick={pet}
>
  <span class="plain">
    <Eye doing={awake ? "working" : "off"} />
    <svg class="puff" class:awake viewBox="0 0 44 34" aria-hidden="true">
      <ellipse cx="22" cy="17" rx="16" ry="9" />
    </svg>
  </span>
</button>
{#if awake}
  {#key pets}
    <svg
      class="smoke"
      viewBox="-40 -90 80 100"
      aria-hidden="true"
      style:left={`${head.x + 78 * head.scale - 40}px`}
      style:top={`${head.y - 8 * head.scale - 90}px`}
    >
      <ellipse class="ring" cx="0" cy="-34" rx="19" ry="9" />
      <ellipse class="ring thin" cx="0" cy="-34" rx="19" ry="9" />
    </svg>
  {/key}
{/if}
<span class="hidden-words" role="status">{awake ? t("play-petted") : ""}</span>

<style>
  .pet {
    position: absolute;
    min-width: var(--control-min);
    min-height: var(--control-min);
    padding: 0;
    background: none;
    border: 0;
    border-radius: 12px;
    cursor: pointer;
  }
  .pet:focus-visible {
    outline-offset: -3px;
  }
  .plain {
    display: none;
  }
  .smoke {
    position: absolute;
    width: 80px;
    height: 100px;
    pointer-events: none;
  }
  .ring {
    fill: none;
    stroke: color-mix(in oklab, var(--colour-text-muted), transparent 45%);
    stroke-width: 7;
    transform-box: fill-box;
    transform-origin: center;
    animation: rise 3.8s ease-out both;
  }
  .ring.thin {
    stroke: color-mix(in oklab, var(--colour-text), transparent 35%);
    stroke-width: 1.6;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translate(-8px, 32px) scale(0.2);
    }
    18% {
      opacity: 1;
    }
    60% {
      opacity: 0.9;
    }
    to {
      opacity: 0;
      transform: translate(12px, -34px) scale(1.5);
    }
  }

  :global(:root[data-stark]) .pet {
    position: static;
    display: block;
    width: auto !important;
    height: auto !important;
    margin: 12px 20px;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }
  :global(:root[data-stark]) .plain {
    display: flex;
    padding: 6px 10px;
  }
  :global(:root[data-stark]) .smoke {
    display: none;
  }
  .puff {
    width: 44px;
    height: 34px;
    visibility: hidden;
  }
  .puff.awake {
    visibility: visible;
  }
  .puff ellipse {
    fill: none;
    stroke: var(--colour-text);
    stroke-width: 3;
  }
</style>
