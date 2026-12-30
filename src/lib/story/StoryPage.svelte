<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { dayWords, formatWhen } from "../shell/dates";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Pager from "../shell/Pager.svelte";
  import { pageFrom, pageOf } from "../shell/paging";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started, type ProgressState } from "../shell/progress";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import { readStory } from "./desktopClient";
  import EventRow from "./EventRow.svelte";
  import LeftForYou from "./LeftForYou.svelte";
  import {
    EVENTS_PER_PAGE,
    FILTERS,
    HOURS,
    answerWords,
    byDay,
    cardKey,
    choiceFrom,
    countOf,
    earlierNights,
    filterFrom,
    gameOf,
    nameOf,
    nightWords,
    placeOf,
    saysDays,
    sessionNamed,
    shownEvents,
    type Filter,
  } from "./presentation";
  import SessionCard from "./SessionCard.svelte";
  import Sky from "./Sky.svelte";
  import type { Night, Story } from "./types";

  /**
   * The night's story (0.237.0; phobos-rimworld's slice cc-s1.2, `docs/night-story.md`): what every agent session did, landed, failed at
   * and had turned back while the person was away, in order, drawn as a night sky, with what is left for them first. It only reads:
   * the kit's `story show`, which needs no repository of ours and no game. No AI puts it together; a session's own last words show only
   * on a press (0.238.0, `LastWords.svelte`).
   */
  const { here, setFocus, offerKeys, readsAgain, quietly } = thisPage();

  type Reading =
    | { state: "reading" }
    | { state: "ready"; story: Story }
    | { state: "failed"; failure: Failure };

  let reading = $state<Reading>({ state: "reading" });
  let progress = $state<ProgressState>(started());
  /** Kept beside the reading, so a pressed button stays, and keeps the keyboard, while its night is read. */
  let earlier = $state<readonly Night[]>([]);
  let request = 0;
  let root = $state<HTMLElement>();

  const time = $derived(here().focus.time ?? "");
  const filter = $derived(filterFrom(here().focus.show));

  async function load() {
    const mine = ++request;
    if (!quietly()) reading = { state: "reading" };
    progress = started();
    const answer = await readStory(choiceFrom(time), (message) => {
      if (mine === request) progress = heard(progress, message);
    });
    if (mine !== request) return;
    if (answer.state === "ready")
      earlier = earlierNights(answer.story.nights, answer.story.at);
    if (answer.state === "ready" || reading.state !== "ready") reading = answer;
  }
  $effect(() => {
    void time;
    untrack(() => void load());
  });
  readsAgain(["sessions"], load);

  const FILTER_WORDS: Record<Filter, string> = {
    landed: "story-show-landed",
    failed: "story-show-failed",
    turned: "story-show-turned",
    passed: "story-show-passed",
  };
  const HOUR_WORDS: Record<(typeof HOURS)[number], string> = {
    12: "story-hours-12",
    24: "story-hours-24",
    168: "story-hours-168",
  };

  const choose = (focus: Record<string, string>) =>
    setFocus({ page: "", ...focus });

  /** J and K: the keyboard to the next thing that happened, or the one before. */
  function step(by: 1 | -1) {
    const rows = [
      ...(root?.querySelectorAll<HTMLElement>("[data-event]") ?? []),
    ];
    if (rows.length === 0) return;
    const at = rows.findIndex((row) => row.contains(document.activeElement));
    const row =
      rows[
        at < 0
          ? by > 0
            ? 0
            : rows.length - 1
          : Math.min(rows.length - 1, Math.max(0, at + by))
      ]!;
    row.focus();
    row.scrollIntoView({ block: "nearest" });
  }

  let everything = $state<HTMLButtonElement>();
  /** The button that is pressed goes with the choice, so the keyboard is given its neighbour first. */
  function showEverybody() {
    everything?.focus();
    choose({ session: "" });
  }
  /** A kind there is none of is off once let go, and so loses the keyboard. */
  function showOnly(show: string, count: number) {
    if (count === 0) everything?.focus();
    choose({ show });
  }
  offerKeys({
    scope: "story",
    inDialog: false,
    run: { "story.next": () => step(1), "story.previous": () => step(-1) },
  });
</script>

{#snippet page(story: Story)}
  {@const only = sessionNamed(story, here().focus.session)}
  {@const events = shownEvents(story, filter, only?.key ?? null)}
  {@const listed = pageOf(events, pageFrom(here().focus.page), EVENTS_PER_PAGE)}
  {@const days = byDay(listed.items)}
  {@const empty =
    story.sessions.length === 0 &&
    story.needs.length === 0 &&
    story.events.every((event) => event.kind === "pc")}
  <p class="lead">
    {answerWords(story)
      .map((words) => t(words.key, words.args))
      .join(" ")}
  </p>
  {#if story.window.why === "hours" && time === ""}
    <p class="small muted noted">{t("story-no-night")}</p>
  {/if}

  {#if empty}
    <section class="panel">
      <p>{t("story-empty")}</p>
      <p>
        {t(
          story.programs.length > 0 ? "story-empty-how" : "story-empty-program",
        )}
      </p>
      {#if story.waitingKnown === false}<p>{t("story-need-unknown")}</p>{/if}
    </section>
  {:else}
    <section class="panel" aria-labelledby="story-needs-title">
      <h2 id="story-needs-title">{t("story-needs-title")}</h2>
      <LeftForYou {story} />
    </section>

    <section class="panel picture" aria-labelledby="story-sky-title">
      <h2 id="story-sky-title" class="hidden-words">{t("story-sky-title")}</h2>
      <Sky {story} only={only?.key ?? null} />
    </section>

    <section class="panel" aria-labelledby="story-order-title">
      <h2 id="story-order-title">{t("story-order-title")}</h2>
      <div class="toggles shows" role="group" aria-label={t("story-show")}>
        <button
          bind:this={everything}
          type="button"
          class="toggle"
          aria-pressed={filter === null}
          onclick={() => choose({ show: "" })}>{t("story-show-all")}</button
        >
        {#each FILTERS as one (one)}
          {@const count = countOf(story, one, only?.key ?? null)}
          <button
            type="button"
            class="toggle"
            aria-pressed={filter === one}
            disabled={count === 0 && filter !== one}
            onclick={() => showOnly(filter === one ? "" : one, count)}
            >{t(FILTER_WORDS[one], { count })}</button
          >
        {/each}
        {#if only}
          <button
            type="button"
            class="toggle"
            aria-pressed="true"
            onclick={showEverybody}
            >{t("story-only-now", { who: only.name })}</button
          >
        {/if}
      </div>
      {#if events.length === 0}
        <p>
          {only
            ? t("story-none-shown-of", { who: only.name })
            : t("story-none-shown")}
        </p>
      {/if}
      {#each days as { day, events: those } (day)}
        {#if saysDays(days, listed.pages, story.window.to)}<h3>
            {dayWords(day)}
          </h3>{/if}
        <ul class="events">
          {#each those as event, i (`${event.at} ${event.kind} ${i}`)}
            <EventRow
              {event}
              name={nameOf(story, event.session)}
              game={gameOf(story, event)}
            />
          {/each}
        </ul>
      {/each}
      <Pager
        page={listed.page}
        pages={listed.pages}
        first={listed.first}
        last={listed.last}
        total={listed.total}
        label={t("story-order-title")}
        plain
        onchange={(next) => choose({ page: next > 1 ? String(next) : "" })}
      />
    </section>

    <section class="panel" aria-labelledby="story-each-title">
      <h2 id="story-each-title">{t("story-each-title")}</h2>
      <ul class="everyone">
        {#each story.sessions as session, i (cardKey(story, i))}
          <SessionCard
            {session}
            {story}
            chosen={only === session}
            onchoose={() =>
              choose({ session: only === session ? "" : placeOf(session) })}
          />
        {/each}
      </ul>
      {#if story.sessions.length === 0}<p>{t("story-each-none")}</p>{/if}
      {#each story.repositories.filter((one) => one.others > 0) as one (one.root)}
        <p class="small muted">
          {t("story-others", { count: one.others, repository: one.name })}
        </p>
      {/each}
    </section>
  {/if}
  <p class="how small muted">
    {t("story-how", { at: formatWhen(story.at) })}
    {#if story.programs.length > 0}{t("story-programs", {
        programs: story.programs.join(", "),
      })}{/if}
    {#if story.leftOut > 0}{t("story-left-out", { count: story.leftOut })}{/if}
  </p>
{/snippet}

<div bind:this={root} class="story">
  <div class="eyebrow accent">{t("story-kicker")}</div>
  <h1>{t("story-title")}</h1>
  <div class="toggles times" role="group" aria-label={t("story-times")}>
    <button
      type="button"
      class="toggle"
      aria-pressed={time === ""}
      onclick={() => choose({ time: "", session: "" })}
      >{t("story-last-away")}</button
    >
    {#each HOURS as hours (hours)}
      <button
        type="button"
        class="toggle"
        aria-pressed={time === String(hours)}
        onclick={() => choose({ time: String(hours) })}
        >{t(HOUR_WORDS[hours])}</button
      >
    {/each}
    {#each earlier as night (night.from)}
      {@const words = nightWords(night)}
      <button
        type="button"
        class="toggle"
        aria-pressed={time === night.from}
        onclick={() => choose({ time: night.from, session: "" })}
        >{t(words.key, words.args)}</button
      >
    {/each}
  </div>
  {#if reading.state === "reading"}
    <ProgressBar {progress} fallback={t("story-reading")} />
    <Placeholder shape="rows" />
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={load} />
  {:else}
    {@render page(reading.story)}
  {/if}
  <p>
    <button
      type="button"
      class="action"
      onclick={() =>
        go({
          page: "guide",
          game: here().game,
          focus: { entry: "page-story" },
          dialog: null,
        })}>{t("sessions-guide")}</button
    >
  </p>
</div>

<style>
  .story {
    container: story / inline-size;
  }
  .times {
    margin-block: 4px 14px;
  }
  .hidden-words {
    position: absolute;
    clip-path: inset(50%);
  }
  .picture {
    padding: 0;
    overflow: hidden;
  }
  .events,
  .everyone {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .events,
  .everyone,
  .shows {
    margin-top: 10px;
  }
  .everyone {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr));
    gap: 10px;
    align-items: start;
  }
  .noted {
    margin-bottom: 12px;
  }
  .how {
    max-width: none;
  }
</style>
