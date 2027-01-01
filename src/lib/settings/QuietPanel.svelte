<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { chosen, playsNow, quiet } from "../shell/quiet.svelte";

  /**
   * Go quietly while a game runs, on Settings → Games (0.253.0; phobos-rimworld's slice sp-s10; the owner's choice of 22 Dec 2026). On by
   * default: it only ever asks for less.
   */
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);

  async function choose(on: boolean) {
    busy = true;
    said = null;
    const reason = await chosen(on);
    busy = false;
    said =
      reason !== null
        ? { ok: false, words: t("ahead-setting-failed", { reason }) }
        : { ok: true, words: on ? t("quiet-kept-on") : t("quiet-kept-off") };
  }

  onMount(() => void playsNow());
</script>

<section id="settings-quiet" class="panel" aria-labelledby="quiet-title">
  <h2 id="quiet-title">{t("quiet-title")}</h2>
  <p class="small">{t("quiet-body")}</p>
  {#if quiet.known}
    <div class="toggles" role="group" aria-labelledby="quiet-title">
      <button
        type="button"
        class="toggle"
        aria-pressed={quiet.on}
        disabled={busy}
        onclick={() => void choose(true)}>{t("ahead-setting-on")}</button
      >
      <button
        type="button"
        class="toggle"
        aria-pressed={!quiet.on}
        disabled={busy}
        onclick={() => void choose(false)}>{t("ahead-setting-off")}</button
      >
    </div>
    {#if quiet.on}
      <p class="small now">
        {quiet.game ? t("quiet-now", { game: quiet.game }) : t("quiet-not-now")}
      </p>
    {/if}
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
  .small {
    margin-bottom: 8px;
    max-width: 80ch;
  }

  .now {
    margin-top: 8px;
  }

  .said {
    margin-top: 6px;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
