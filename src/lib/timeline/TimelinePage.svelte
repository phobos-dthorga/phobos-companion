<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { readGameFiles } from "../gamefiles/desktopClient";
  import {
    localDay,
    readScreenshots,
    shotsByDay,
    type Shot,
  } from "../gamefiles/shots";
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import { matchesFilter } from "../shell/filter";
  import FilterBox from "../shell/FilterBox.svelte";
  import KeptNote from "../shell/KeptNote.svelte";
  import LargePicture from "../shell/LargePicture.svelte";
  import Pager from "../shell/Pager.svelte";
  import { pageHolding, pageOf } from "../shell/paging";
  import Placeholder from "../shell/Placeholder.svelte";
  import { heard, started } from "../shell/progress";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import Chart from "./Chart.svelte";
  import { riverColour } from "./colours";
  import Day from "./Day.svelte";
  import { keptTimeline, readCrashes, readTimeline } from "./desktopClient";
  import Mark from "./Mark.svelte";
  import MarkShapes from "./MarkShapes.svelte";
  import {
    byDay,
    crashFacts,
    KIND_LOOKS,
    laneNamer,
    lanes,
    mergedFrom,
    savesByDay,
    showingFilter,
    withShotDays,
    type SaveOnDay,
    type Showing,
  } from "./presentation";
  import { ordered } from "./rivers";
  import type { Fact, TimelineReading } from "./types";
  import { markName } from "./words";

  const { here, setFocus, readsAgain, quietly, lockWhile } = thisPage();

  /**
   * What happened to a game's products over time: a chart with one river a product and a mark on each day something happened
   * (0.242.0; a table until then), and every fact day by day beneath it, newest first. Reads changelogs, git and this PC's history log only, so it works the
   * same for every game on the owner's list.
   */
  let { game }: { game: GameHome } = $props();

  /** Days shown at first, and added by each press of "older days". */
  const DAYS_AT_ONCE = 10;

  let reading = $state<TimelineReading>({ state: "reading" });
  /** When what is on screen was read, while it is the last answer kept and a fresh one is read (0.213.0). */
  let keptAt = $state<KeptMark | null>(null);
  lockWhile(() => keptAt !== null);
  let progress = $state(started());
  /** How wide the page is, asked once for the chart and every day, and how large the person's text is against the usual. */
  let room = $state(0);
  let letters = $state(0);
  /** The page's width once it has held still: a long history takes a second or more to draw, too long for each step of a drag. */
  let still = $state(0);
  $effect(() => {
    const now = room;
    if (untrack(() => still) === 0) {
      still = now;
      return;
    }
    const wait = setTimeout(() => (still = now), 150);
    return () => clearTimeout(wait);
  });
  let showing = $state<Showing>("all");
  let only = $state<string | null>(null);
  /** Which page of days the list shows, newest days first. */
  let dayPage = $state(1);
  let focusedDay = $state<string | null>(null);
  /** The day whose "what was I running then?" is open. */
  let runningDay = $state<string | null>(null);

  /** The game's crashes as facts (0.253.0); read beside the others, never holding them up. */
  let crashed = $state<Fact[]>([]);
  /** Every fact read, whatever is shown: how a product is named now, and whether it ended, never hang on the choice below. */
  const every = $derived(
    reading.state === "ready" ? [...reading.timeline.facts, ...crashed] : [],
  );
  const facts = $derived(every.filter(showingFilter(showing)));
  /** The game's screenshots by the day they were taken (0.32.0); read beside the facts, never holding them up. */
  let shots = $state<Map<string, Shot[]>>(new Map());
  const shotDays = $derived([...shots.keys()]);
  /** The game's saves by the day they were made (0.125.0), each with the save before it, to compare on the Save explorer. */
  let savesOn = $state<Map<string, SaveOnDay[]>>(new Map());
  const saveDays = $derived([...savesOn.keys()]);
  const shotCounts = $derived(
    new Map([...shots].map(([day, list]) => [day, list.length])),
  );

  const overview = $derived(lanes(facts, every));
  /** Each fact's lane, by its product's newest name (0.176.0), so choosing a renamed product's lane keeps its older facts. */
  const laneNameOf = $derived(laneNamer(every));
  /** The overview's days: those something happened on, and those screenshots were taken on. */
  const overviewDays = $derived(
    [...new Set([...overview.days, ...shotDays])].sort(),
  );
  const manyRepositories = $derived(
    reading.state === "ready" && reading.timeline.repositories.length > 1,
  );
  /** Each product's colour on the chart, for its name in the list too. */
  const colours = $derived.by(() => {
    const rows = ordered(overview.lanes);
    return new Map(
      rows.map((lane, i) => [
        lane.name,
        riverColour(rows.length > 1 ? i / (rows.length - 1) : 0.5),
      ]),
    );
  });
  /** Ctrl + F's filter (0.110.0): facts whose words hold every word typed; screenshots step aside while it is used. */
  let filterText = $state("");
  const days = $derived(
    withShotDays(
      byDay(
        facts.filter(
          (fact) =>
            (!only || laneNameOf(fact) === only) &&
            matchesFilter(
              [
                fact.subject,
                fact.product,
                fact.mod,
                fact.version,
                fact.summary,
                fact.repository,
              ],
              filterText,
            ),
        ),
      ),
      only || filterText.trim() ? [] : [...new Set([...shotDays, ...saveDays])],
    ),
  );
  const pagedDays = $derived(pageOf(days, dayPage, DAYS_AT_ONCE));

  /** A set of tools has no screenshots; a game whose pictures cannot be read simply shows none, as before. */
  async function loadShots() {
    if (game.kind === "tools") return;
    const answer = await readScreenshots(game.id);
    shots =
      answer.state === "ready" ? shotsByDay(answer.shots.list) : new Map();
  }

  /** A game whose crashes cannot be read shows none of them, as with its pictures; a set of tools has none. */
  async function loadCrashes() {
    if (game.kind === "tools") return;
    const answer = await readCrashes(game.id);
    crashed = answer.state === "ready" ? crashFacts(answer.crashes) : [];
  }

  /** The game's saves, read beside the facts and never holding them up; a set of tools has none. */
  async function loadSaves() {
    if (game.kind === "tools") return;
    const answer = await readGameFiles(game.id, null);
    savesOn =
      answer.state === "ready"
        ? savesByDay(answer.files.saves.list, localDay)
        : new Map();
  }

  async function load() {
    void loadShots();
    void loadSaves();
    void loadCrashes();
    // Read again on coming back (0.210.0), what is on screen stays until the answer is in.
    const quiet = quietly();
    if (!quiet) reading = { state: "reading" };
    progress = started();
    const old = quiet ? null : await toShowAtOnce(keptTimeline(game.id));
    if (old) {
      reading = old.reading;
      keptAt = old;
    }
    reading = await readTimeline(game.id, (message) => {
      progress = heard(progress, message);
    });
    keptAt = null;
  }

  /** Opens a day in the list below and puts the keyboard on its heading. */
  async function jump(day: string) {
    if (here().focus.day !== day) setFocus({ day });
    const index = days.findIndex((d) => d.day === day);
    if (index >= 0) dayPage = pageHolding(index, DAYS_AT_ONCE);
    focusedDay = day;
    await tick();
    const heading = document.getElementById(`timeline-day-${day}`);
    heading?.scrollIntoView({ block: "start" });
    heading?.focus();
  }

  onMount(load);
  readsAgain(["repositories", "installed", "game"], load);

  /** A day the place names (a link, or Back) is opened once the facts are read. */
  const focusDay = $derived(here().focus.day ?? null);
  $effect(() => {
    if (focusDay && reading.state === "ready")
      untrack(() => void jump(focusDay));
  });
</script>

<div class="timeline" bind:clientWidth={room}>
  <span class="letters" bind:offsetHeight={letters} aria-hidden="true"></span>
  <div class="eyebrow accent">{t("timeline-kicker")}</div>
  <h1>{t("timeline-title", { game: game.name })}</h1>
  <p class="lead">{t("timeline-lead")}</p>
  <MarkShapes />

  <!-- 0.117.1: an answer that cannot be drawn says so, rather than leaving the bar where it stopped (the owner's screen note of
     28 Nov 2026). -->
  <svelte:boundary>
    {#snippet failed(error, reset)}
      <p>
        {t("timeline-show-failed", {
          reason: error instanceof Error ? error.message : String(error),
        })}
      </p>
      <button
        type="button"
        class="action"
        onclick={() => {
          reset();
          void load();
        }}>{t("timeline-read-again")}</button
      >
    {/snippet}
    {#if keptAt}
      <KeptNote kept={keptAt} {progress} fallback={t("timeline-reading")} />
    {/if}
    {#if reading.state === "reading"}
      <ProgressBar {progress} fallback={t("timeline-reading")} />
      <Placeholder shape="chart" height={160} />
      <Placeholder shape="rows" rows={5} />
    {:else if reading.state === "browser"}
      <p class="muted">{t("timeline-browser")}</p>
    {:else if reading.state === "failed"}
      <FailurePanel failure={reading.failure} onretry={load} />
    {:else if every.length === 0}
      <p class="lead">{t("timeline-none", { game: game.name })}</p>
    {:else}
      <div class="controls">
        <div
          class="toggles"
          role="group"
          aria-label={t("timeline-showing-label")}
        >
          <button
            type="button"
            class="toggle"
            aria-pressed={showing === "all"}
            onclick={() => (showing = "all")}
            >{t("timeline-showing-all")}</button
          >
          <button
            type="button"
            class="toggle"
            aria-pressed={showing === "git"}
            onclick={() => (showing = "git")}
            >{t("timeline-showing-git")}</button
          >
          <button
            type="button"
            class="toggle"
            aria-pressed={showing === "log"}
            onclick={() => (showing = "log")}
            >{t("timeline-showing-log")}</button
          >
        </div>
        <span class="muted small">
          {t("timeline-summary", {
            facts: facts.length,
            days: overview.days.length,
          })}
        </span>
        <button type="button" class="action" onclick={load}
          >{t("timeline-read-again")}</button
        >
      </div>
      {#if !reading.timeline.log_exists}
        <p class="muted small note">
          {t("timeline-no-log", { game: game.name })}
        </p>
      {/if}

      {#if overview.lanes.length > 0 || shots.size > 0}
        <section class="overview" aria-labelledby="timeline-overview-title">
          <h2 id="timeline-overview-title">{t("timeline-overview-title")}</h2>
          <LargePicture page="timeline" name={t("large-picture-timeline")}>
            <p class="muted small about">{t("timeline-overview-about")}</p>
            <Chart
              lanes={overview.lanes}
              days={overviewDays}
              shots={shotCounts}
              {only}
              room={still - 2}
              text={(letters || 16) / 16}
              onday={jump}
              ononly={(name) => (only = name)}
            />
          </LargePicture>
          <details class="legend">
            <summary>{t("timeline-legend-title")}</summary>
            <p class="muted small">{t("timeline-legend-water")}</p>
            <ul>
              {#each Object.keys(KIND_LOOKS) as kind (kind)}
                <li><Mark {kind} />{markName(kind)}</li>
              {/each}
              <li><Mark kind="other" />{t("timeline-mark-other")}</li>
            </ul>
          </details>
        </section>
      {/if}

      <section class="days" aria-labelledby="timeline-days-title">
        <div class="days-head">
          <h2 id="timeline-days-title">{t("timeline-days-title")}</h2>
          {#if only}
            <button type="button" class="action" onclick={() => (only = null)}>
              {t("timeline-only-clear", { product: only })}
            </button>
            {@const into = overview.lanes.find(
              (l) => l.name === only,
            )?.mergedInto}
            {#if into && overview.lanes.some((l) => l.name === into)}
              <button
                type="button"
                class="follow"
                onclick={() => (only = into)}
              >
                {t("timeline-follow-into", { into })}
              </button>
            {/if}
            {#each mergedFrom(overview.lanes, only) as from (from)}
              <button
                type="button"
                class="follow"
                onclick={() => (only = from)}
              >
                {t("timeline-follow-from", { from })}
              </button>
            {/each}
          {/if}
        </div>
        <FilterBox bind:value={filterText} label={t("timeline-filter")} />
        {@render dayPager()}
        {#if days.length === 0 && filterText.trim()}
          <p role="status">{t("timeline-filter-none")}</p>
        {/if}
        {#each pagedDays.items as group (group.day)}
          <Day
            day={group.day}
            room={(room * 16) / (letters || 16)}
            facts={group.facts}
            all={every}
            {game}
            focused={focusedDay === group.day}
            running={runningDay === group.day}
            onrunning={() =>
              (runningDay = runningDay === group.day ? null : group.day)}
            shots={shots.get(group.day)}
            saves={savesOn.get(group.day)}
            nameOf={laneNameOf}
            {colours}
            {manyRepositories}
          />
        {/each}
        {@render dayPager()}
      </section>
      <p class="muted how">{t("timeline-how")}</p>
    {/if}
  </svelte:boundary>
</div>

{#snippet dayPager()}
  <Pager
    page={pagedDays.page}
    pages={pagedDays.pages}
    first={pagedDays.first}
    last={pagedDays.last}
    total={pagedDays.total}
    label={t("timeline-pages")}
    onchange={(page) => (dayPage = page)}
  />
{/snippet}

<style>
  /*
   * The night the page is drawn in (0.242.0): water, land, sky and the marks' own materials, each worked out from a role of the theme,
   * so a chosen theme colours it too. The chart, the days and the marks all take them from here.
   */
  .timeline {
    --fin: var(--colour-band-3, var(--colour-series-1));
    --teal: var(--colour-band-2, var(--colour-observed));
    --green: var(--colour-band-1, var(--colour-series-3));
    --night: var(--colour-canvas);
    --foam: oklch(from var(--colour-text) max(l, 0.9) min(c, 0.03) h);
    --gold: oklch(from var(--colour-accent) 0.86 0.13 calc(h + 8));
    --sand: oklch(from var(--colour-accent) 0.74 0.08 h);
    --land: color-mix(
      in oklab,
      var(--colour-canvas),
      var(--colour-surface) 62%
    );
    --land-high: color-mix(
      in oklab,
      var(--colour-surface-soft),
      var(--colour-comparison) 16%
    );
    --land-shade: color-mix(
      in oklab,
      var(--colour-canvas),
      var(--colour-surface-soft) 44%
    );
    --land-ink: color-mix(in oklab, var(--colour-line), var(--night) 12%);
    --land-line: color-mix(in oklab, var(--colour-line), var(--night) 38%);
    --rail: color-mix(
      in oklab,
      var(--colour-canvas),
      var(--colour-surface) 40%
    );
    --sky-high: color-mix(in oklab, var(--night), var(--fin) 12%);
    --sky-low: color-mix(in oklab, var(--colour-surface-soft), var(--fin) 26%);
    --sea-far: color-mix(in oklab, var(--night), var(--teal) 44%);
    --sea: color-mix(in oklab, var(--night), var(--fin) 40%);
    --sea-deep: color-mix(in oklab, var(--night), var(--fin) 20%);
    --mark-night: oklch(from var(--colour-canvas) min(l, 0.2) c h);
    --mark-pale: oklch(from var(--colour-accent) 0.95 0.03 h);
    --mark-gold: oklch(from var(--colour-accent) 0.85 0.15 calc(h + 6));
    --mark-wood: oklch(from var(--colour-risk) 0.5 0.1 calc(h + 22));
  }
  :global(:root[data-stark]) .timeline {
    --rail: var(--colour-canvas);
    --sky-low: var(--colour-canvas);
    --mark-wood: var(--colour-text-muted);
  }

  .letters {
    position: absolute;
    width: 1px;
    height: 1rem;
    visibility: hidden;
  }

  h2 {
    margin: 0 0 4px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  .note {
    max-width: 80ch;
  }

  .about {
    max-width: 120ch;
    margin: 0 0 10px;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
  }

  .overview,
  .days {
    margin-top: 18px;
  }

  .legend {
    margin-top: 8px;
    font-size: var(--type-small);
  }

  .legend summary {
    min-height: var(--control-min);
    display: flex;
    align-items: center;
    cursor: pointer;
  }

  .legend p {
    max-width: 90ch;
    margin: 0 0 8px;
  }

  .legend ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
    gap: 4px 18px;
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
  }

  .legend li {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  /* Another product to look at next: quieter than the way back to every one. */
  .follow {
    min-height: var(--control-min);
    padding-inline: 12px;
    font: inherit;
    font-size: var(--type-small);
    text-align: start;
    color: var(--colour-text);
    background: none;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    cursor: pointer;
  }

  .follow:hover {
    border-color: var(--colour-accent);
    background: var(--colour-surface-soft);
  }

  .days-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin-bottom: 8px;
  }
</style>
