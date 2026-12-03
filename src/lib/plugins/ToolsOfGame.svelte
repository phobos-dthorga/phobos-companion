<script lang="ts">
  import { LOCALE, t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { formatSize } from "../shell/sizes";
  import { gameToolsFromFile } from "./desktopClient";
  import { bringGameTools, gameTools, useGameTools } from "./gameTools.svelte";
  import type { GameToolsStanding } from "./types";

  /**
   * A game's own tools that the installer left out (0.137.0): over the game's pages while they are not here, and beside its plugin in
   * Settings, where the version in use is said too. They come by themselves; a file does for a computer that is never online.
   */
  let {
    tools,
    settings = false,
  }: { tools: GameToolsStanding; settings?: boolean } = $props();

  let refused = $state<string | null>(null);
  const why = $derived(refused ?? tools.failed);
  const missing = $derived(tools.wanted && !tools.version);

  async function fromFile() {
    refused = null;
    const answer = await gameToolsFromFile(t("game-tools-file-title"));
    if (answer.state === "ready") useGameTools(answer.shown);
    else refused = answer.failure.detail;
  }

  function fetchAgain() {
    refused = null;
    void bringGameTools(true);
  }
</script>

{#if missing}
  <section
    class="missing"
    aria-label={t("game-tools-label", { game: tools.name })}
  >
    <div role="status">
      {#if gameTools.fetching && gameTools.shown?.switched_on}
        <p>
          {t("game-tools-fetching", {
            game: tools.name,
            size: formatSize(tools.bytes, LOCALE),
          })}
        </p>
      {:else}
        <p>{t("game-tools-missing", { game: tools.name })}</p>
        {#if !gameTools.shown?.switched_on}
          <p class="small">{t("game-tools-off")}</p>
        {/if}
      {/if}
      {#if why && !gameTools.fetching}
        <p class="small why">{t("game-tools-failed", { reason: why })}</p>
      {/if}
    </div>
    <div class="buttons">
      {#if gameTools.shown?.switched_on}
        <button
          type="button"
          class="action"
          disabled={gameTools.fetching}
          onclick={fetchAgain}>{t("action-try-again")}</button
        >
      {:else}
        <button
          type="button"
          class="action"
          onclick={() => goPage("settings", { panel: "online" })}
          >{t("plugin-list-online")}</button
        >
      {/if}
      <button
        type="button"
        class="action"
        disabled={gameTools.fetching}
        onclick={() => void fromFile()}>{t("game-tools-file")}</button
      >
    </div>
  </section>
{:else if settings}
  <p class="muted small">
    {#if !tools.version}
      {t("game-tools-later", {
        game: tools.name,
        size: formatSize(tools.bytes, LOCALE),
      })}
    {:else}
      {t(tools.newer ? "game-tools-newer" : "game-tools-here", {
        game: tools.name,
        version: tools.version,
      })}
    {/if}
  </p>
{/if}

<style>
  .missing {
    margin: 10px 0 16px;
    padding: 10px 16px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-inline-start: 3px solid var(--colour-accent);
    border-radius: 4px;
  }

  p {
    margin: 0 0 6px;
  }

  .why {
    overflow-wrap: anywhere;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
