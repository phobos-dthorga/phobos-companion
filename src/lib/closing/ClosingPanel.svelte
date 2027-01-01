<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import {
    chooseClosing,
    chooseWithSystem,
    readClosing,
    type Closing,
  } from "./desktopClient";

  /** When you close the window, and Start when you log in, on Settings → Games (0.246.0; the owner's cards of 31 Dec 2026). */
  let closing = $state<Closing | null>(null);
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);

  type Answer = Awaited<ReturnType<typeof chooseClosing>>;

  async function keep(asked: Promise<Answer>, told: string) {
    busy = true;
    said = null;
    const answer = await asked;
    busy = false;
    if (answer.state === "ready") {
      closing = answer.closing;
      said = { ok: true, words: t(told) };
    } else {
      said = {
        ok: false,
        words: t("closing-failed", { reason: answer.failure.detail }),
      };
    }
  }

  const stay = (stays: boolean) =>
    void keep(
      chooseClosing(stays),
      stays ? "closing-kept-stay" : "closing-kept-quit",
    );
  const start = (on: boolean) =>
    void keep(
      chooseWithSystem(on),
      on ? "closing-kept-start" : "closing-kept-no-start",
    );

  onMount(async () => {
    const answer = await readClosing();
    if (answer.state === "ready") closing = answer.closing;
    else if (answer.state === "failed")
      said = {
        ok: false,
        words: t("closing-unread", { reason: answer.failure.detail }),
      };
  });
</script>

<section id="settings-closing" class="panel" aria-labelledby="closing-title">
  <h2 id="closing-title">{t("closing-title")}</h2>
  <p class="small">{t("closing-body")}</p>
  {#if closing}
    <div class="toggles" role="group" aria-labelledby="closing-title">
      <button
        type="button"
        class="toggle"
        aria-pressed={closing.stays}
        disabled={busy}
        onclick={() => stay(true)}>{t("closing-stay")}</button
      >
      <button
        type="button"
        class="toggle"
        aria-pressed={!closing.stays}
        disabled={busy}
        onclick={() => stay(false)}>{t("closing-quit")}</button
      >
    </div>
    {#if closing.withSystem !== null}
      <h3 id="closing-start-title">{t("closing-start-title")}</h3>
      <p class="small">
        {t(closing.stays ? "closing-start-body" : "closing-start-window")}
      </p>
      <div class="toggles" role="group" aria-labelledby="closing-start-title">
        <button
          type="button"
          class="toggle"
          aria-pressed={closing.withSystem}
          disabled={busy}
          onclick={() => start(true)}>{t("online-on")}</button
        >
        <button
          type="button"
          class="toggle"
          aria-pressed={!closing.withSystem}
          disabled={busy}
          onclick={() => start(false)}>{t("online-off")}</button
        >
      </div>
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
    overflow-wrap: anywhere;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
