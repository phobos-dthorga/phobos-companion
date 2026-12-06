<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import {
    chooseBatchChecks,
    chooseUploads,
    readBatchChecks,
    readUploadsSetting,
  } from "./desktopClient";
  import type { BatchChecks } from "./types";

  /**
   * Workshop uploads, on the Settings page (0.69.0; `docs/publishing.md`): whether the Publish page offers Upload, Make public and
   * Send several at once. On by default (the agent's grade of the risk is moderate: new items start private, and going public takes
   * two presses). Off hides those buttons, and the host refuses an upload; reading and preparing stay.
   *
   * The two batch checks (0.156.0; the owner's cards of 7 Dec 2026, "Second last enabled by default, very last disabled by
   * default"): leave out a mod whose installed copy differs from the repository (on), and one whose test rows for its version have
   * no verdict (off).
   */
  let on = $state<boolean | null>(null);
  let unread = $state<string | null>(null);
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);
  let checks = $state<BatchChecks | null>(null);
  let checksSaid = $state<{ ok: boolean; words: string } | null>(null);

  async function load() {
    const answer = await readUploadsSetting();
    if (answer.state === "ready") on = answer.value;
    else if (answer.state === "failed") unread = answer.failure.detail;
    const batch = await readBatchChecks();
    if (batch.state === "ready") checks = batch.value;
  }

  async function chooseCheck(next: BatchChecks) {
    busy = true;
    checksSaid = null;
    const answer = await chooseBatchChecks(next);
    busy = false;
    if (answer.state !== "ready") {
      checksSaid = {
        ok: false,
        words: t("publish-setting-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    checks = answer.value;
    checksSaid = { ok: true, words: t("publish-batch-setting-kept") };
  }

  async function choose(next: boolean) {
    busy = true;
    said = null;
    const answer = await chooseUploads(next);
    busy = false;
    if (answer.state !== "ready") {
      said = {
        ok: false,
        words: t("publish-setting-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    on = answer.value;
    said = {
      ok: true,
      words: on ? t("publish-setting-kept-on") : t("publish-setting-kept-off"),
    };
  }

  onMount(() => void load());
</script>

<section class="panel" aria-labelledby="publish-setting-title">
  <h2 id="publish-setting-title">{t("publish-setting-title")}</h2>
  <p class="small">{t("publish-setting-body")}</p>
  {#if unread}
    <p class="refused">{t("publish-setting-failed", { reason: unread })}</p>
  {:else if on !== null}
    <div class="toggles" role="group" aria-label={t("publish-setting-title")}>
      <button
        type="button"
        class="toggle"
        aria-pressed={on}
        disabled={busy}
        onclick={() => void choose(true)}>{t("publish-setting-on")}</button
      >
      <button
        type="button"
        class="toggle"
        aria-pressed={!on}
        disabled={busy}
        onclick={() => void choose(false)}>{t("publish-setting-off")}</button
      >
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

{#if checks}
  {@const now = checks}
  <section class="panel" aria-labelledby="publish-batch-setting-title">
    <h2 id="publish-batch-setting-title">{t("publish-batch-setting-title")}</h2>
    <p class="small">{t("publish-batch-setting-body")}</p>
    <p class="setting">{t("publish-batch-setting-installed")}</p>
    <div
      class="toggles"
      role="group"
      aria-label={t("publish-batch-setting-installed")}
    >
      <button
        type="button"
        class="toggle"
        aria-pressed={now.installed}
        disabled={busy}
        onclick={() => void chooseCheck({ ...now, installed: true })}
        >{t("publish-setting-on")}</button
      >
      <button
        type="button"
        class="toggle"
        aria-pressed={!now.installed}
        disabled={busy}
        onclick={() => void chooseCheck({ ...now, installed: false })}
        >{t("publish-setting-off")}</button
      >
    </div>
    <p class="small muted">{t("publish-batch-setting-installed-how")}</p>
    <p class="setting">{t("publish-batch-setting-verdicts")}</p>
    <div
      class="toggles"
      role="group"
      aria-label={t("publish-batch-setting-verdicts")}
    >
      <button
        type="button"
        class="toggle"
        aria-pressed={now.verdicts}
        disabled={busy}
        onclick={() => void chooseCheck({ ...now, verdicts: true })}
        >{t("publish-setting-on")}</button
      >
      <button
        type="button"
        class="toggle"
        aria-pressed={!now.verdicts}
        disabled={busy}
        onclick={() => void chooseCheck({ ...now, verdicts: false })}
        >{t("publish-setting-off")}</button
      >
    </div>
    <p class="small muted">{t("publish-batch-setting-verdicts-how")}</p>
    <div aria-live="polite">
      {#if checksSaid}
        <p class={checksSaid.ok ? "said" : "said refused"} role="status">
          {checksSaid.words}
        </p>
      {/if}
    </div>
  </section>
{/if}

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

  .small {
    margin-bottom: 8px;
    max-width: 80ch;
  }

  .setting {
    margin: 10px 0 4px;
    font-weight: 600;
  }

  .said {
    margin-top: 6px;
    color: var(--colour-success);
  }

  .refused,
  .said.refused {
    color: var(--colour-risk);
  }
</style>
