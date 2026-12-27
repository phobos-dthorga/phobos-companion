<script lang="ts">
  import KeptNote from "../shell/KeptNote.svelte";
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import { onMount } from "svelte";
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import type { OtherAnswer } from "../othercode/types";
  import ReportView from "../reports/ReportView.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import type { Failed } from "../shell/types";
  import { keptWorks, readWorks } from "./desktopClient";
  import { counts, empty } from "./presentation";
  import type { WorksData } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  /**
   * Works in stages (0.231.0; phobos-rimworld's slice sub-yd-s8, YD31b, the owner's go of 16 Dec 2026): how far each thing built in
   * stages is in the game's newest save, the one thing it waits for, and what wears and is due a refit, from the game's tools by what
   * they do (the manifest's `works` surface). A game whose tools read none is told so in words. Only reads.
   */
  let { game }: { game: GameHome } = $props();

  const { readsAgain, quietly, lockWhile } = thisPage();

  let reading = $state<
    | { state: "running" }
    | { state: "ready"; answer: OtherAnswer<WorksData> }
    | Failed
  >({ state: "running" });
  let progress = $state(started());
  let request = 0;
  /** When what is on screen was read, while it is the last answer kept and a fresh one is read (0.213.0). */
  let keptAt = $state<KeptMark | null>(null);
  lockWhile(() => keptAt !== null);

  /** Reads the newest save; a newer request wins, so a slow answer can't replace the one on screen. */
  async function load() {
    const mine = ++request;
    // Read again on coming back (0.210.0), what is on screen stays until the answer is in.
    if (!quietly()) reading = { state: "running" };
    progress = started();
    const kept = quietly() ? null : keptWorks(game.id);
    const old = kept && (await toShowAtOnce(kept));
    if (mine !== request) return;
    if (old) {
      reading = old.reading;
      keptAt = old;
    }
    const answer = await readWorks(game.id, (m) => {
      if (mine === request) progress = heard(progress, m);
    });
    if (mine !== request) return;
    reading = answer;
    keptAt = null;
  }

  const found = $derived(
    reading.state === "ready" ? counts(reading.answer.data) : null,
  );

  onMount(load);
  readsAgain(["game"], load);
</script>

<div class="eyebrow accent">{t("works-kicker")}</div>
<h1>{t("works-title", { game: game.name })}</h1>
<p class="lead">{t("works-lead")}</p>

{#if keptAt}
  <KeptNote kept={keptAt} {progress} fallback={t("works-reading")} />
{/if}
{#if reading.state === "running"}
  <ProgressBar {progress} fallback={t("works-reading")} />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else if !reading.answer.available}
  <p>{t("works-missing", { game: game.name })}</p>
{:else if !reading.answer.ok}
  <p>{t("works-refused", { reason: reading.answer.refusal ?? "" })}</p>
  <button type="button" class="action" onclick={load}>{t("works-again")}</button
  >
{:else}
  {#if found}
    <p class="totals" role="status">
      {t("works-totals", {
        underWay: found.underWay,
        finished: found.finished,
        refits: found.refitsDue,
      })}
    </p>
    {#if found.looks > 0}
      <p class="attention">{t("works-looks", { count: found.looks })}</p>
    {/if}
  {/if}
  {#if empty(reading.answer.data)}
    <p class="muted">{t("works-none")}</p>
  {:else if reading.answer.report}
    <ReportView report={reading.answer.report} />
  {/if}
  <p class="small muted">{t("works-how")}</p>
  <button type="button" class="action" onclick={load}>{t("works-again")}</button
  >
{/if}

<style>
  .totals {
    font-weight: 600;
  }
</style>
