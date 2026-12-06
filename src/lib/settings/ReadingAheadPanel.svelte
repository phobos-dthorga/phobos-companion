<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import {
    AT_ONCE_CHOICES,
    aheadChosen,
    aheadOn,
    atOnceChosen,
    readAtOnce,
    readingAhead,
  } from "../shell/ahead.svelte";
  import {
    chooseAheadAtOnce,
    chooseReadingAhead,
  } from "../shell/desktopClient";

  /**
   * Read the slow pages ahead, on Settings → Games (0.116.0; the owner's choice of 28 Nov 2026). On by default: it only reads. On,
   * the Companion reads the slow pages of the game in view by itself, as many at once as chosen below (0.158.0: 1, 2 or 3, starting
   * at 2) and behind anything you ask, so they open at once; off, nothing slow runs by itself, and the page list's numbers come
   * from each page's last reading.
   */
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);

  async function choose(next: boolean) {
    busy = true;
    said = null;
    const answer = await chooseReadingAhead(next);
    busy = false;
    if (answer.state !== "ready") {
      said = {
        ok: false,
        words: t("ahead-setting-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    aheadChosen(answer.on);
    said = {
      ok: true,
      words: answer.on
        ? t("ahead-setting-kept-on")
        : t("ahead-setting-kept-off"),
    };
  }

  /** How many readings ahead run at once (0.158.0; the owner's card of 7 Dec 2026, "As a setting"): 1, 2 or 3, starting at 2. */
  async function chooseAtOnce(next: number) {
    busy = true;
    said = null;
    const answer = await chooseAheadAtOnce(next);
    busy = false;
    if (answer.state !== "ready") {
      said = {
        ok: false,
        words: t("ahead-setting-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    atOnceChosen(answer.atOnce);
    said = {
      ok: true,
      words: t("ahead-at-once-kept", { count: answer.atOnce }),
    };
  }

  onMount(() => {
    void aheadOn();
    void readAtOnce();
  });
</script>

<section
  id="settings-ahead"
  class="panel"
  aria-labelledby="ahead-setting-title"
>
  <h2 id="ahead-setting-title">{t("ahead-setting-title")}</h2>
  <p class="small">{t("ahead-setting-body")}</p>
  {#if readingAhead.known}
    <div class="toggles" role="group" aria-label={t("ahead-setting-title")}>
      <button
        type="button"
        class="toggle"
        aria-pressed={readingAhead.on}
        disabled={busy}
        onclick={() => void choose(true)}>{t("ahead-setting-on")}</button
      >
      <button
        type="button"
        class="toggle"
        aria-pressed={!readingAhead.on}
        disabled={busy}
        onclick={() => void choose(false)}>{t("ahead-setting-off")}</button
      >
    </div>
  {/if}
  {#if readingAhead.known && readingAhead.on && readingAhead.atOnceKnown}
    <h3 id="ahead-at-once-title">{t("ahead-at-once-title")}</h3>
    <p class="small">{t("ahead-at-once-body")}</p>
    <div class="toggles" role="group" aria-labelledby="ahead-at-once-title">
      {#each AT_ONCE_CHOICES as choice (choice)}
        <button
          type="button"
          class="toggle"
          aria-pressed={readingAhead.atOnce === choice}
          disabled={busy}
          onclick={() => void chooseAtOnce(choice)}>{choice}</button
        >
      {/each}
    </div>
  {/if}
  <div aria-live="polite">
    {#if said}
      <p class={said.ok ? "said" : "said refused"} role="status">
        {said.words}
      </p>
    {/if}
  </div>
</section>

<style>
  .panel {
    margin-block: 12px;
  }

  h2 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  h3 {
    margin-block: 12px 4px;
    font-size: 1.0625rem;
    font-weight: 600;
  }

  .small {
    margin-bottom: 8px;
    max-width: 80ch;
  }

  .said {
    margin-top: 6px;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
