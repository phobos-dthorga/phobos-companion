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
  import { keptPlans, readPlans } from "./desktopClient";
  import { counts, empty } from "./presentation";
  import type { PlansData } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  /**
   * Plans (0.199.0; phobos-rimworld's slice fa-s6, FA124, the owner's go of 19 Dec 2026): which plans of attack are afoot in the
   * game's newest save, each one's stages and what each side knows of the other, from the game's tools by what they do (the
   * manifest's `plans` surface). A game whose tools read none is told so in words. Only reads.
   */
  let { game }: { game: GameHome } = $props();

  const { readsAgain, quietly, lockWhile } = thisPage();

  let reading = $state<
    | { state: "running" }
    | { state: "ready"; answer: OtherAnswer<PlansData> }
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
    const kept = quietly() ? null : keptPlans(game.id);
    const old = kept && (await toShowAtOnce(kept));
    if (mine !== request) return;
    if (old) {
      reading = old.reading;
      keptAt = old;
    }
    const answer = await readPlans(game.id, (m) => {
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

<div class="eyebrow accent">{t("plans-kicker")}</div>
<h1>{t("plans-title", { game: game.name })}</h1>
<p class="lead">{t("plans-lead")}</p>

{#if keptAt}
  <KeptNote kept={keptAt} {progress} fallback={t("plans-reading")} />
{/if}
{#if reading.state === "running"}
  <ProgressBar {progress} fallback={t("plans-reading")} />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else if !reading.answer.available}
  <p>{t("plans-missing", { game: game.name })}</p>
{:else if !reading.answer.ok}
  <p>{t("plans-refused", { reason: reading.answer.refusal ?? "" })}</p>
  <button type="button" class="action" onclick={load}>{t("plans-again")}</button
  >
{:else}
  {#if found}
    <p class="totals" role="status">
      {t("plans-totals", {
        afoot: found.afoot,
        ended: found.ended,
        struck: found.struck,
        facts: found.facts,
      })}
    </p>
    {#if found.looks > 0}
      <p class="attention">{t("plans-looks", { count: found.looks })}</p>
    {/if}
  {/if}
  {#if empty(found)}
    <p class="muted">{t("plans-none")}</p>
  {:else if reading.answer.report}
    <ReportView report={reading.answer.report} />
  {/if}
  <p class="small muted">{t("plans-how")}</p>
  <button type="button" class="action" onclick={load}>{t("plans-again")}</button
  >
{/if}

<style>
  .totals {
    font-weight: 600;
  }
</style>
