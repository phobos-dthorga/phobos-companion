<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import { answerClosing, watchClosing } from "./desktopClient";

  /**
   * The first time the window closes (0.246.0; the owner's card of 31 Dec 2026): what closing does, with both ways, and the choice is kept.
   * Put away without an answer, the window stays open and the next close asks again.
   */
  let asking = $state(false);
  let busy = $state(false);
  let refused = $state<string | null>(null);

  onMount(() => {
    void watchClosing(() => {
      refused = null;
      asking = true;
    });
  });

  async function choose(stays: boolean) {
    busy = true;
    const answer = await answerClosing(stays);
    busy = false;
    if (answer.state === "failed") refused = answer.failure.detail;
    else asking = false;
  }

  function putAway() {
    asking = false;
    void answerClosing(null);
  }
</script>

{#if asking}
  <WindowDialog
    kicker={t("closing-ask-kicker")}
    title={t("closing-ask-title")}
    closeLabel={t("closing-ask-not-yet")}
    width={680}
    height="fit-content"
    onclose={putAway}
  >
    <p>{t("closing-ask-body")}</p>
    <p class="small muted">{t("closing-ask-later")}</p>
    <div aria-live="assertive">
      {#if refused}
        <p class="refused">{t("closing-failed", { reason: refused })}</p>
      {/if}
    </div>
    <div class="buttons">
      <button
        type="button"
        class="action"
        disabled={busy}
        onclick={() => void choose(true)}>{t("closing-stay")}</button
      >
      <button
        type="button"
        class="action"
        disabled={busy}
        onclick={() => void choose(false)}>{t("closing-quit")}</button
      >
    </div>
  </WindowDialog>
{/if}

<style>
  p {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .refused {
    color: var(--colour-risk);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
