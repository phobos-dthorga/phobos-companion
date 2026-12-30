<script lang="ts">
  import { timeWords } from "../shell/dates";
  import { markOf } from "./marks";
  import { lookOf } from "./presentation";
  import { drawDay } from "./rivers";
  import type { Fact } from "./types";

  /**
   * A day's own strip of river (0.242.0): midnight to midnight, as wide in an hour as much happened in it, with the strongest thing of
   * each hour on the water. The sum beneath it and the list say all it shows, so it is no more than a picture to a screen reader.
   */
  let { day, facts }: { day: string; facts: readonly Fact[] } = $props();

  let width = $state(0);
  /** How large the person's text is, against the usual. */
  let text = $state(1);
  let strip = $state<HTMLElement>();
  // Asked once the page is laid out: ten days read as they are drawn would lay it out ten times.
  $effect(() => {
    if (!strip) return;
    const watch = new ResizeObserver(([entry]) => {
      width = Math.floor(entry!.contentRect.width);
      text =
        parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    });
    watch.observe(strip);
    return () => watch.disconnect();
  });
  const HEIGHT = 58;
  const hours = $derived.by(() => {
    const found = new Map<
      number,
      { hour: number; count: number; kind: string }
    >();
    for (const fact of facts) {
      const hour = new Date(fact.time).getHours();
      if (Number.isNaN(hour)) continue;
      const known = found.get(hour);
      if (!known) found.set(hour, { hour, count: 1, kind: fact.kind });
      else {
        known.count += 1;
        if (lookOf(fact.kind).weight > lookOf(known.kind).weight)
          known.kind = fact.kind;
      }
    }
    return [...found.values()];
  });
  const river = $derived(width > 0 ? drawDay(day, hours, width, HEIGHT) : null);
  /** Hours named beneath it: as many as have room for their words. */
  const named = $derived(
    (width > 900 * text
      ? [3, 6, 9, 12, 15, 18, 21]
      : width > 330 * text
        ? [6, 12, 18]
        : [12]
    ).map((hour) => ({
      hour,
      words: timeWords(`2026-01-05T${String(hour).padStart(2, "0")}:00:00`),
    })),
  );
  /** A narrow strip shows one mark for every two hours, the more telling one, so none covers another. */
  const paired = $derived(width < 480);
  const marks = $derived.by(() => {
    if (!river || !paired) return river?.marks ?? [];
    const found = new Map<number, (typeof river.marks)[number]>();
    for (const mark of river.marks) {
      const pair = Math.floor(mark.hour / 2);
      const known = found.get(pair);
      if (!known || lookOf(mark.kind).weight > lookOf(known.kind).weight)
        found.set(pair, { ...mark, x: ((pair * 2 + 1) * width) / 24 });
    }
    return [...found.values()];
  });
  const size = $derived(
    Math.min(34, (width / (paired ? 12 : 24)) * (paired ? 0.8 : 0.92)),
  );
</script>

<div class="water-strip" bind:this={strip} aria-hidden="true">
  {#if river}
    <svg {width} height={HEIGHT}>
      <path class="glow only-lit" d={river.water} />
      <path class="water" d={river.water} />
      <path class="current only-lit" d={river.current} />
      <path class="bank only-lit" d={river.bank} />
      {#each named as { hour } (hour)}
        <path class="hour" d={`M${(hour / 24) * width} ${HEIGHT - 7}v7`} />
      {/each}
      {#each marks as mark (mark.hour)}
        <use
          href={`#timeline-mark-${markOf(mark.kind)}`}
          style:--ink={`var(--colour-${lookOf(mark.kind).tone})`}
          x={mark.x - size / 2}
          y={mark.y - size / 2 - 1}
          width={size}
          height={size}
        />
      {/each}
    </svg>
    <div class="hours">
      {#each named as { hour, words } (hour)}
        <span style:left={`${(hour / 24) * 100}%`}>{words}</span>
      {/each}
    </div>
  {/if}
</div>

<style>
  .water-strip {
    min-height: calc(58px + 1.25rem);
    min-width: 0;
  }
  svg {
    display: block;
  }
  .glow {
    fill: none;
    stroke: var(--teal);
    stroke-width: 12;
    stroke-linejoin: round;
    opacity: 0.12;
  }
  .water {
    fill: color-mix(in oklab, var(--teal), var(--night) 48%);
    stroke: color-mix(in oklab, var(--teal), var(--foam) 12%);
    stroke-width: 1.2;
  }
  .current {
    fill: none;
    stroke: color-mix(in oklab, var(--teal), var(--foam) 45%);
    stroke-width: 1.1;
    stroke-linecap: round;
    opacity: 0.6;
  }
  .bank {
    fill: none;
    stroke: color-mix(in oklab, var(--teal), var(--foam) 62%);
    stroke-width: 1.4;
    stroke-linecap: round;
    opacity: 0.75;
  }
  .hour {
    stroke: var(--colour-text-muted);
    stroke-width: 1;
  }
  .hours {
    position: relative;
    height: 1.25rem;
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
  }
  .hours span {
    position: absolute;
    white-space: nowrap;
    transform: translateX(-50%);
  }
  :global(:root[data-stark]) .only-lit {
    display: none;
  }
  :global(:root[data-stark]) .water {
    fill: var(--colour-surface-soft);
    stroke: var(--colour-text-muted);
  }
</style>
