<script lang="ts">
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { agents } from "../agents/state.svelte";
  import { every } from "../shell/every";
  import { lessOften } from "../shell/quiet.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import { readSessions, sayAway } from "./desktopClient";
  import Eye from "./Eye.svelte";
  import {
    keyed,
    leadWords,
    lineUnused,
    linesOf,
    live,
    stretches,
    turns,
  } from "./presentation";
  import type { SessionsAnswer } from "./types";
  import When from "./When.svelte";

  /**
   * Home's one line on the agent sessions (0.236.0; SC54): who has the PC, how many wait, and how many wait for you; it opens the
   * Sessions page. **I'm off to sleep** and **I'm here** are beside it (SC43): while you sleep, a session's question is turned back
   * with words that say to write it down instead. A question already on screen stays there, as no program can take one back, so the
   * press first says which sessions wait for an answer (SC46). Nothing shows when the kit cannot be asked.
   */
  let {
    game,
    onanswer,
  }: { game: string | null; onanswer?: (answer: SessionsAnswer) => void } =
    $props();

  const { whileShown, locked } = thisPage();
  const AGAIN_MS = 60_000;

  let answer = $state<SessionsAnswer | null>(null);
  let now = $state(new Date());
  let asking = $state(false);
  let pressing = $state(false);
  let refused = $state<string | null>(null);

  async function load() {
    if (!agents.shown) return;
    const read = await readSessions();
    if (read.state !== "ready") return;
    now = new Date();
    answer = read.answer;
    onanswer?.(read.answer);
  }
  whileShown(() => {
    void load();
    return every(
      AGAIN_MS,
      lessOften(() =>
        document.visibilityState === "visible" ? load() : undefined,
      ),
    );
  });

  async function away(asleep: boolean) {
    if (pressing) return;
    pressing = true;
    refused = null;
    const done = await sayAway(asleep);
    if (done.state !== "ready") refused = done.failure.detail;
    else if (done.answer.ok === false) refused = done.answer.refusal ?? "";
    await load();
    asking = false;
    pressing = false;
  }

  const said = $derived.by(() => {
    if (!answer) return "";
    const main = live(linesOf(answer).main, now);
    const order = turns(main, stretches(answer.runs, now), now);
    return leadWords(answer, main, order)
      .map((words) => t(words.key, words.args))
      .join(" ");
  });
  /** Where nobody uses the line, the first sentence says already how many wait for you. */
  const saysForYou = $derived(answer !== null && lineUnused(answer));
  const forYou = $derived(
    answer?.sessions.filter((session) => session.doing === "you") ?? [],
  );
</script>

{#if agents.shown && answer}
  <section class="panel line" aria-label={t("sessions-home-label")}>
    <div class="top">
      <Eye
        doing={forYou.length > 0
          ? "you"
          : linesOf(answer).main.holder
            ? "working"
            : saysForYou && answer.counts.working > 0
              ? "working"
              : "idle"}
      />
      <p>
        {said}
        {#if forYou.length > 0 && !saysForYou}
          <strong>{t("sessions-for-you", { count: forYou.length })}</strong>
        {/if}
      </p>
      <div class="buttons">
        <button
          type="button"
          class="action"
          onclick={() =>
            go({
              page: "sessions",
              game,
              focus: { tab: "work" },
              dialog: null,
            })}>{t("sessions-open")}</button
        >
        <button
          type="button"
          class="action"
          onclick={() => go({ page: "story", game, focus: {}, dialog: null })}
          >{t("story-open")}</button
        >
        {#if answer.away.away}
          <button
            type="button"
            class="action"
            disabled={pressing || locked()}
            onclick={() => away(false)}>{t("sessions-here")}</button
          >
        {:else}
          <button
            type="button"
            class="action"
            aria-expanded={asking}
            disabled={pressing || locked()}
            onclick={() =>
              forYou.length > 0 ? (asking = !asking) : void away(true)}
            >{t("sessions-sleep")}</button
          >
        {/if}
      </div>
    </div>
    {#if answer.away.hook !== true}
      <div class="unset small">
        <span
          >{t(
            answer.away.hook === null
              ? "sessions-hook-unknown"
              : "sessions-no-hook",
          )}</span
        >
        <button
          type="button"
          class="action"
          onclick={() =>
            go({ page: "sessions", game, focus: { set: "up" }, dialog: null })}
          >{t("sessions-no-hook-how")}</button
        >
      </div>
      {#if answer.away.away}
        <p class="small">
          {t("sessions-away-unset")}
          <When iso={answer.away.since} {now} />
        </p>
      {/if}
    {:else if answer.away.away}
      <p class="small">
        {t("sessions-away")}
        <When iso={answer.away.since} {now} />
      </p>
    {:else if !answer.away.canTell}
      <p class="small muted">{t("sessions-cannot-tell")}</p>
    {/if}
    {#if refused}
      <p class="small refused" role="status">
        {t("sessions-refused", { why: refused })}
      </p>
    {/if}
    {#if asking && !answer.away.away}
      <div class="panel-part" role="group" aria-label={t("sessions-sleep")}>
        <p>{t("sessions-sleep-open", { count: forYou.length })}</p>
        <ul>
          {#each keyed(forYou) as { key, session } (key)}<li>
              {session.name}
            </li>{/each}
        </ul>
        <div class="buttons">
          <button
            type="button"
            class="action"
            disabled={pressing}
            onclick={() => away(true)}>{t("sessions-sleep-anyway")}</button
          >
          <button type="button" class="action" onclick={() => (asking = false)}
            >{t("sessions-sleep-not-yet")}</button
          >
        </div>
      </div>
    {/if}
  </section>
{/if}

<style>
  .line {
    padding-block: 12px;
  }
  .top {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 8px 14px;
    align-items: center;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .unset {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    align-items: center;
    margin-top: 6px;
  }
  .refused {
    color: var(--colour-risk);
  }
  ul {
    margin: 6px 0 10px;
    padding-inline-start: 20px;
  }
  @container window (max-width: 52rem) {
    .top {
      grid-template-columns: auto minmax(0, 1fr);
    }
    .buttons {
      grid-column: 2;
    }
  }
</style>
