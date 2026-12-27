<script lang="ts">
  import { t } from "../i18n/runtime";
  import type { Failure } from "../shell/types";
  import { chooseAiModSettings } from "./desktopClient";
  import { ai, useAi } from "./state.svelte";

  /**
   * Settings → AI, Let AI read your mods' settings (0.226.0; `docs/ai.md`; the owner's answer of 23 Dec 2026: offered, with marked
   * values hidden): one switch for all three ways an AI asks the kit's reports, off as shipped. The kit shows such a program only
   * true or false, a number or one short plain word, and says of anything else that it is hidden.
   */
  let busy = $state(false);
  let failure = $state<Failure | null>(null);
  let said = $state("");

  async function choose(on: boolean) {
    busy = true;
    said = "";
    failure = null;
    const answer = await chooseAiModSettings(on);
    busy = false;
    if (answer.state === "failed") failure = answer.failure;
    else {
      useAi(answer.status);
      said = t(on ? "ai-mod-settings-kept-on" : "ai-mod-settings-kept-off");
    }
  }
</script>

{#if ai.status}
  {@const offered = ai.status.modSettings === true}
  <section
    id="settings-ai-mod-settings"
    class="panel"
    aria-labelledby="ai-mod-settings-title"
  >
    <h2 id="ai-mod-settings-title">{t("ai-mod-settings-title")}</h2>
    <p class="small">{t("ai-mod-settings-body")}</p>
    <p class="small">{t("ai-mod-settings-safe")}</p>
    <div class="toggles" role="group" aria-labelledby="ai-mod-settings-title">
      {#each [true, false] as on (on)}
        <button
          type="button"
          class="toggle"
          aria-pressed={offered === on}
          disabled={busy}
          onclick={() => void choose(on)}
          >{on ? t("ai-services-tools-on") : t("ai-services-tools-off")}</button
        >
      {/each}
    </div>
    <p class="muted small">{t("ai-mod-settings-again")}</p>
    <div aria-live="polite">
      {#if said}<p class="small" role="status">{said}</p>{/if}
      {#if failure}
        <p class="small" role="status">
          {t("ai-services-failed", { reason: failure.detail })}
        </p>
      {/if}
    </div>
  </section>
{/if}

<style>
  p {
    margin-bottom: 8px;
  }

  .toggles {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 8px 0;
  }
</style>
