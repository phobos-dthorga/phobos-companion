<script lang="ts">
  import ChartBlock from "../charts/ChartBlock.svelte";
  import { t } from "../i18n/runtime";
  import { formatWhen } from "../shell/dates";
  import { startParts } from "./presentation";
  import type { GameExtras } from "./types";

  /**
   * How long the game takes to start, start after start (0.253.0), for a game whose starts can be timed. The tool kit says what a
   * start's figure measures and where it comes from, and keeps each one from the first look on, as games keep only the last few. One
   * that could not be timed is listed with the reason, never given a figure.
   */
  let {
    starts,
    chart,
  }: {
    starts: NonNullable<GameExtras["starts"]>;
    chart: GameExtras["chart"];
  } = $props();

  const UNTIMED_SHOWN = 10;

  const newest = $derived(starts.list[0]);
  const untimed = $derived(starts.list.filter((one) => one.seconds === null));
  const took = (seconds: number) =>
    t("gamefiles-start-took", startParts(seconds));
</script>

<section class="panel" aria-labelledby="gamefiles-starts">
  <h2 id="gamefiles-starts">{t("gamefiles-starts-title")}</h2>
  {#if newest}
    <p class="count">
      {newest.seconds === null
        ? t("gamefiles-starts-newest-untimed", {
            when: formatWhen(newest.ready),
            why: newest.why,
          })
        : t("gamefiles-starts-newest", {
            when: formatWhen(newest.ready),
            took: took(newest.seconds),
          })}
      {#if newest.seconds !== null && starts.median !== null && starts.timed > 2}
        {t("gamefiles-starts-median", {
          count: starts.timed,
          took: took(starts.median),
        })}
      {/if}
    </p>
  {/if}
  <p class="muted small">
    {starts.measures}
    {starts.source}
    {t("gamefiles-starts-since", { when: formatWhen(starts.since) })}
  </p>
  {#if chart}
    <ChartBlock {chart} />
  {:else}
    <p>{t("gamefiles-starts-few")}</p>
  {/if}
  {#if untimed.length > 0}
    <h3>{t("gamefiles-starts-untimed", { count: untimed.length })}</h3>
    <ul>
      {#each untimed.slice(0, UNTIMED_SHOWN) as one (one.id)}
        <li>
          {t("gamefiles-start-untimed", {
            when: formatWhen(one.ready),
            why: one.why,
          })}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  h2 {
    margin-bottom: 8px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  h3 {
    margin: 14px 0 6px;
    font-size: 1rem;
    font-weight: 600;
  }

  .count {
    color: var(--colour-comparison);
  }

  ul {
    margin: 0;
    padding-inline-start: 1.25rem;
  }
</style>
