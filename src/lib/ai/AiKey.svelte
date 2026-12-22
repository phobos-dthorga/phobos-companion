<script lang="ts">
  import { t } from "../i18n/runtime";
  import type { AiServiceStatus } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { keepWhile } = thisPage();

  /**
   * One service's key (its own component since 0.142.0): where it is now, and a place to give one. It goes to the host once, is kept in the
   * system's key store, and never comes back to the window.
   */
  let {
    service,
    store,
    busy,
    id,
    onkeep,
    onforget,
  }: {
    service: AiServiceStatus;
    /** The key store's name, or null when this computer has none the program can use. */
    store: string | null;
    busy: boolean;
    id: string;
    onkeep: (key: string) => void;
    onforget: () => void;
  } = $props();

  let typed = $state("");
  const where = $derived(
    service.key.from === "environment"
      ? t("ai-services-key-environment", { variable: service.key.variable })
      : service.key.from === "store"
        ? t("ai-services-key-store", { store: store ?? "" })
        : t("ai-services-key-none"),
  );

  function keep(event: SubmitEvent) {
    event.preventDefault();
    const key = typed;
    typed = "";
    onkeep(key);
  }

  // A key typed and not kept yet.
  keepWhile(() => typed !== "");
</script>

<p class="small now">{where}</p>
{#if store}
  <form class="key" onsubmit={keep}>
    <label for={id}
      >{t("ai-services-key-label", { service: service.name })}</label
    >
    <input
      {id}
      type="password"
      autocomplete="off"
      spellcheck="false"
      bind:value={typed}
    />
    <button
      type="submit"
      class="action"
      disabled={busy || typed.trim() === ""}
      aria-label={t("ai-services-key-keep-for", { service: service.name })}
      >{t("ai-services-key-keep")}</button
    >
  </form>
  {#if service.key.from === "store"}
    <button
      type="button"
      class="action"
      disabled={busy}
      aria-label={t("ai-services-key-forget-for", { service: service.name })}
      onclick={onforget}>{t("ai-services-key-forget")}</button
    >
  {/if}
{:else}
  <p class="small">{t("ai-services-no-store")}</p>
{/if}

<style>
  .now {
    font-weight: 600;
  }

  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin: 6px 0;
  }

  .key input {
    min-width: 0;
    flex: 1 1 16rem;
    min-height: 44px;
  }
</style>
