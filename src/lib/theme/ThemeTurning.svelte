<script lang="ts">
  import { tick } from "svelte";
  import { t } from "../i18n/runtime";
  import { chooseTurning, surpriseTheme } from "./desktopClient";
  import type { ThemeStatus, When } from "./types";

  /**
   * Change by itself, on Appearance (0.254.0; the owner, 1 Jan 2027: a theme from "a designated list every 24-hours"): when, the hour
   * a day starts at, and Surprise me. Which themes may come is ticked on each theme's own card.
   */
  let {
    status,
    ontook,
  }: { status: ThemeStatus; ontook: (next: ThemeStatus) => void } = $props();

  const WHENS: { when: When; words: string }[] = [
    { when: "never", words: "themes-turning-never" },
    { when: "day", words: "themes-turning-day" },
    { when: "opening", words: "themes-turning-opening" },
  ];
  const HOURS: { hour: number; words: string }[] = [
    { hour: 0, words: "themes-turning-at-0" },
    { hour: 4, words: "themes-turning-at-4" },
    { hour: 6, words: "themes-turning-at-6" },
    { hour: 8, words: "themes-turning-at-8" },
    { hour: 12, words: "themes-turning-at-12" },
  ];

  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);
  let choices = $state<HTMLElement>();

  const turning = $derived(status.turning);

  async function press(
    asked: ReturnType<typeof surpriseTheme>,
    words: (next: ThemeStatus) => string,
  ) {
    busy = true;
    said = null;
    const answer = await asked;
    busy = false;
    if (answer.state !== "ready") {
      said = {
        ok: false,
        words: t("themes-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    ontook(answer.status);
    said = { ok: true, words: words(answer.status) };
  }

  const choose = (when: When, hour = turning.turns_at) =>
    press(chooseTurning(when, hour), () =>
      when === "day"
        ? t("themes-turning-day-kept")
        : when === "opening"
          ? t("themes-turning-opening-kept")
          : t("themes-turning-never-kept"),
    );

  const surprise = (notAgain: boolean) =>
    press(surpriseTheme(notAgain), (next) =>
      t("themes-used", { name: next.active.name }),
    );

  /** Keep this one goes away with its press, so the choice it made takes the focus. */
  async function keepThisOne() {
    await choose("never");
    await tick();
    choices?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  }
</script>

<div class="panel-part">
  <h3 id="themes-turning-title">{t("themes-turning-title")}</h3>
  <p class="small" id="themes-turning-body">{t("themes-turning-body")}</p>
  <div
    class="toggles"
    role="group"
    aria-labelledby="themes-turning-title"
    aria-describedby="themes-turning-body"
    bind:this={choices}
  >
    {#each WHENS as each (each.when)}
      <button
        type="button"
        class="toggle"
        aria-pressed={turning.when === each.when}
        disabled={busy || (each.when !== "never" && !turning.enough)}
        onclick={() => choose(each.when)}>{t(each.words)}</button
      >
    {/each}
  </div>
  {#if !turning.enough}
    <p class="small">{t("themes-turning-few")}</p>
  {/if}
  {#if turning.when === "day"}
    <p class="small" id="themes-turning-at">{t("themes-turning-at")}</p>
    <div class="toggles" role="group" aria-labelledby="themes-turning-at">
      {#each HOURS as each (each.hour)}
        <button
          type="button"
          class="toggle"
          aria-pressed={turning.turns_at === each.hour}
          disabled={busy || !turning.enough}
          onclick={() => choose("day", each.hour)}>{t(each.words)}</button
        >
      {/each}
    </div>
  {/if}
  <div class="buttons">
    <button
      type="button"
      class="action"
      disabled={busy || !turning.enough}
      onclick={() => surprise(false)}>{t("themes-surprise")}</button
    >
    {#if turning.when !== "never"}
      <button type="button" class="action" disabled={busy} onclick={keepThisOne}
        >{t("themes-keep-this", { name: status.active.name })}</button
      >
      <button
        type="button"
        class="action"
        disabled={busy || !turning.enough}
        onclick={() => surprise(true)}
        >{t("themes-not-again", { name: status.active.name })}</button
      >
    {/if}
  </div>
  <div aria-live="polite">
    {#if said}
      <p class="small said" class:refused={!said.ok} role="status">
        {said.words}
      </p>
    {/if}
  </div>
</div>

<style>
  .toggles {
    margin-block: 8px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .said {
    margin-top: 8px;
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-success);
    overflow-wrap: anywhere;
  }

  .said.refused {
    border-inline-start-color: var(--colour-risk);
  }
</style>
