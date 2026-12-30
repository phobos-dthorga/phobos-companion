<script lang="ts">
  import ShotStrip from "../gamefiles/ShotStrip.svelte";
  import type { Shot } from "../gamefiles/shots";
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { place as placeOn } from "../navigation/place";
  import DayWater from "./DayWater.svelte";
  import Mark from "./Mark.svelte";
  import { readStood } from "./opens";
  import Part from "./Part.svelte";
  import {
    canReadAsItStood,
    columnsOf,
    dayOf,
    dayWords,
    partsOf,
    rows,
    runningOn,
    tallyOf,
    timeWords,
    type DayPart,
    type SaveOnDay,
  } from "./presentation";
  import type { Fact } from "./types";
  import { markName } from "./words";

  /**
   * One day (0.242.0): its date and its own strip of water, how many of each kind of thing it holds, its screenshots and saves, and its
   * facts, a part for each product. A window with room lays the parts side by side.
   */
  let {
    day,
    room,
    facts,
    all,
    game,
    focused,
    running,
    onrunning,
    shots,
    saves,
    nameOf,
    colours,
    manyRepositories,
  }: {
    day: string;
    /** How wide the page is, as if the text were its usual size: larger text leaves room for less. */
    room: number;
    facts: Fact[];
    /** Every fact of the timeline: what was running then may have been installed long before. */
    all: Fact[];
    game: GameHome;
    focused: boolean;
    /** Whether "What was I running then?" is open. */
    running: boolean;
    onrunning: () => void;
    shots: Shot[] | undefined;
    saves: SaveOnDay[] | undefined;
    nameOf: (fact: Fact) => string | null;
    /** Each product's colour on the chart. */
    colours: ReadonlyMap<string, string>;
    manyRepositories: boolean;
  } = $props();

  const parts = $derived(partsOf(rows(facts), nameOf));
  /** Rows a part shows before it is opened: one with the day to itself has room for more. */
  const most = $derived(parts.length < 3 ? 12 : 4);
  const columns = $derived(
    columnsOf(parts, Math.min(4, Math.floor((room - 42) / 540)), most),
  );
  const tally = $derived(tallyOf(facts));
  const installed = $derived(running ? runningOn(all, day) : []);

  const titleOf = (part: DayPart): string =>
    part.kind === "product"
      ? part.key
      : part.kind === "together"
        ? t("timeline-part-together")
        : part.kind === "background"
          ? t("timeline-part-background")
          : game.name;
</script>

<section
  class="panel day"
  class:focused
  class:middling={room < 1000}
  class:slim={room < 560}
  aria-labelledby={`timeline-day-${day}`}
>
  <div class="head">
    <div class="title">
      <h3 id={`timeline-day-${day}`} tabindex="-1">{dayWords(day)}</h3>
      {#if facts.length > 0}
        <span class="muted small"
          >{t("timeline-day-count", { count: facts.length })}</span
        >
      {/if}
    </div>
    {#if facts.length > 0}<DayWater {day} {facts} />{/if}
    <button
      type="button"
      class="toggle"
      aria-pressed={running}
      aria-expanded={running}
      aria-controls={`timeline-running-${day}`}
      onclick={onrunning}>{t("timeline-running-button")}</button
    >
  </div>
  {#if tally.length > 0}
    <ul class="tally small">
      {#each tally as one (`${one.kind}/${one.failed}`)}
        <li>
          <Mark kind={one.kind} small />{t("timeline-tally", {
            what: one.failed
              ? t("timeline-kind-built-failed")
              : markName(one.kind),
            count: one.count,
          })}
        </li>
      {/each}
    </ul>
  {/if}

  {#if running}
    <section
      class="running"
      id={`timeline-running-${day}`}
      aria-label={t("timeline-running-title", { day: dayWords(day) })}
    >
      <h4>{t("timeline-running-title", { day: dayWords(day) })}</h4>
      {#if installed.length === 0}
        <p class="muted small">{t("timeline-running-none")}</p>
      {:else}
        <ul class="running-list">
          {#each installed as item (`${item.fact.repository}/${item.fact.mod}`)}
            <li>
              <strong>{item.name}</strong>
              <span class="version">{item.version}</span>
              <span class="muted small"
                >{t("timeline-running-since", {
                  time:
                    dayWords(dayOf(item.fact.time)) +
                    " " +
                    timeWords(item.fact.time),
                })}</span
              >
              {#if canReadAsItStood(item.fact)}
                <button
                  type="button"
                  class="action"
                  aria-label={t("timeline-read-stood-for", {
                    product: item.name,
                    day: dayWords(dayOf(item.fact.time)),
                  })}
                  onclick={() => readStood(item.fact)}
                  >{t("timeline-read-stood")}</button
                >
              {/if}
            </li>
          {/each}
        </ul>
        <p class="muted small">{t("timeline-running-how")}</p>
      {/if}
    </section>
  {/if}
  {#if shots}
    <h4 class="kept-head">
      {t("timeline-shots-day", { count: shots.length })}
    </h4>
    <ShotStrip
      {shots}
      label={t("timeline-shots-label", { day: dayWords(day) })}
    />
  {/if}
  {#if saves}
    <h4 class="kept-head">
      {t("timeline-saves-day", { count: saves.length })}
    </h4>
    <ul class="saves">
      {#each saves as made (made.name)}
        <li>
          <span class="save-name">{made.name}</span>
          {#if made.auto}<span class="muted small"
              >{t("timeline-save-auto")}</span
            >{/if}
          {#if made.before}
            <button
              type="button"
              class="action"
              onclick={() =>
                go(
                  placeOn("saves", game.id, {
                    save: made.name,
                    against: made.before ?? "",
                  }),
                )}>{t("timeline-save-changed", { before: made.before })}</button
            >
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  {#if facts.length === 0}
    <p class="muted small">{t("timeline-shots-only")}</p>
  {:else}
    <div class="columns">
      {#each columns as column, i (i)}
        <div class="column">
          {#each column as part (`${part.kind}/${part.key}`)}
            <Part
              {part}
              {day}
              title={titleOf(part)}
              colour={part.kind === "product"
                ? (colours.get(part.key) ?? null)
                : null}
              {most}
              {manyRepositories}
              {focused}
            />
          {/each}
        </div>
      {/each}
    </div>
  {/if}
</section>

<style>
  .day {
    position: relative;
  }
  .day.focused {
    border: 2px solid var(--colour-accent);
  }
  .head {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr) max-content;
    gap: 6px 24px;
    align-items: center;
    margin: -16px -20px 0;
    padding: 12px 20px 4px;
    border-radius: 3px 3px 0 0;
    background: linear-gradient(
      color-mix(in oklab, var(--sky-low), transparent 30%),
      transparent
    );
  }
  .title {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 12rem;
  }
  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }
  /* By the page's own width, not the window's: the lists at both sides take their share of a window first. */
  .middling .head {
    grid-template-columns: minmax(0, 1fr) max-content;
  }
  .middling .head > :global(.water-strip) {
    grid-row: 2;
    grid-column: 1 / -1;
  }
  .slim .head {
    grid-template-columns: minmax(0, 1fr);
  }
  .slim .head > :global(.water-strip) {
    grid-row: auto;
  }
  .slim .head .toggle {
    justify-self: start;
  }
  .tally {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 20px;
    margin: 4px 0 10px;
    padding: 0;
    list-style: none;
  }
  .tally li {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .columns {
    display: flex;
    gap: 36px;
    align-items: flex-start;
  }
  .column {
    flex: 1 1 0;
    min-width: 0;
  }
  .kept-head {
    margin: 8px 0 2px;
    font-size: var(--type-small);
    font-weight: 600;
  }
  .running {
    margin: 0 0 12px;
    padding: 10px 14px;
    background: var(--colour-surface-soft);
    border-inline-start: 3px solid var(--colour-comparison);
    border-radius: 4px;
  }
  .running h4 {
    margin: 0 0 6px;
    font-size: var(--type-small);
    font-weight: 600;
  }
  .running-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 34rem), 1fr));
    gap: 4px 24px;
    margin: 0 0 6px;
    padding: 0;
    list-style: none;
  }
  .running-list li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
  }
  .version {
    padding: 0 8px;
    font-size: var(--type-small);
    border: 1px solid var(--colour-line);
    border-radius: 999px;
  }
  /* The day's saves (0.125.0): each with what changed since the save before. */
  .saves {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 4px 0 10px;
    padding: 0;
    list-style: none;
  }
  .saves li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
  }
  .save-name {
    font-weight: 600;
  }
</style>
