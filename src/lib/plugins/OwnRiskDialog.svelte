<script lang="ts">
  import { t } from "../i18n/runtime";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import type { PluginCard } from "./types";

  /**
   * What stands before a plugin nobody the Companion trusts signed may run (0.136.0, `docs/plugins.md`, slice 4; the owner's words
   * by card, 3 Dec 2026, "Plain and full"). The host refuses to allow one without this yes, which is for the one file shown. The
   * tick is on purpose: no single press, meant or not, gets past it.
   */
  let {
    card,
    busy,
    onallow,
    onclose,
  }: {
    card: PluginCard;
    busy: boolean;
    onallow: () => void;
    onclose: () => void;
  } = $props();

  let understood = $state(false);
  /** Closed as a dialog closes, so the keyboard is back where it was. */
  const close = (event: MouseEvent) =>
    (event.currentTarget as HTMLElement).closest("dialog")?.close();
  const programs = $derived(card.asks.some((asked) => asked.kind === "tools"));
</script>

<WindowDialog
  kicker={t("own-risk-kicker")}
  title={t("own-risk-title", { name: card.name })}
  closeLabel={t("own-risk-close")}
  width={760}
  height="fit-content"
  {onclose}
>
  <div class="words">
    <p>{t("own-risk-who-made")}</p>
    <p>
      <strong>{t("own-risk-what-title")}</strong>
      {programs ? t("own-risk-what-programs") : t("own-risk-what-pages")}
    </p>
    <p>
      <strong>{t("own-risk-responsible-title")}</strong>
      {t("own-risk-responsible")}
    </p>
    <label>
      <input type="checkbox" bind:checked={understood} />
      <span>{t("own-risk-understood")}</span>
    </label>
    <div class="buttons">
      <button
        type="button"
        class="action danger"
        disabled={busy || !understood}
        onclick={(event) => {
          close(event);
          onallow();
        }}>{t("own-risk-allow")}</button
      >
      <button type="button" class="action" onclick={close}
        >{t("own-risk-refuse")}</button
      >
    </div>
  </div>
</WindowDialog>

<style>
  .words {
    padding: 12px 16px;
    overflow-y: auto;
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
    border: 1px solid var(--colour-risk);
    border-inline-start-width: 4px;
    border-radius: 4px;
  }

  p {
    margin: 0 0 12px;
    overflow-wrap: anywhere;
  }

  strong {
    display: block;
  }

  label {
    display: flex;
    gap: 10px;
    align-items: center;
    min-height: 28px;
    font-weight: 600;
    cursor: pointer;
  }

  input {
    flex: none;
    width: 24px;
    height: 24px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }
</style>
