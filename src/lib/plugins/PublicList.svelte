<script lang="ts">
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { formatUnixWhen } from "../shell/dates";
  import { added, useInstalled } from "./added.svelte";
  import { readPluginList } from "./desktopClient";
  import type { PluginOffers, Standing } from "./types";

  /**
   * The public list of plugins (0.136.0, `docs/plugins.md`, slice 4): what anyone may add, read from the Companion's own GitHub
   * repository on a press. Looking at one fetches it and shows its card, as for a file; nothing is installed here.
   */
  let {
    busy,
    onlook,
  }: { busy: boolean; onlook: (id: string, version: string) => void } =
    $props();

  const STANDING_WORDS: Record<Standing, string | null> = {
    new: null,
    newer: "plugin-list-newer",
    older: "plugin-list-older",
    same: "plugin-list-same",
  };

  let offers = $state<PluginOffers | null>(null);
  let switchedOn = $state(true);
  let reading = $state(false);
  let failed = $state<string | null>(null);

  /** The list as last read, again whenever what is installed changed. Nothing goes online. */
  $effect(() => {
    void added.status;
    void readPluginList(false).then((answer) => {
      if (answer.state === "ready")
        ({ offers, switched_on: switchedOn } = answer.shown);
    });
  });

  async function read() {
    reading = true;
    failed = null;
    const answer = await readPluginList(true);
    reading = false;
    if (answer.state === "ready") await useInstalled(answer.shown.status);
    else failed = answer.failure.detail;
  }
</script>

<section
  id="settings-plugin-list"
  class="list"
  aria-labelledby="plugin-list-title"
>
  <h3 id="plugin-list-title">{t("plugin-list-title")}</h3>
  <p class="small">{t("plugin-list-body")}</p>
  {#if switchedOn}
    <div class="buttons">
      <button
        type="button"
        class="action"
        disabled={busy || reading}
        onclick={() => void read()}
        >{offers?.read ? t("plugin-list-again") : t("plugin-list-show")}</button
      >
    </div>
  {:else}
    <p class="small note" role="note">{t("plugin-list-off")}</p>
    <div class="buttons">
      <button
        type="button"
        class="action"
        onclick={() => goPage("settings", { panel: "online" })}
        >{t("plugin-list-online")}</button
      >
    </div>
  {/if}
  <div aria-live="polite">
    {#if reading}
      <p class="small" role="status">{t("plugin-list-reading")}</p>
    {:else if failed !== null}
      <p class="small refused-line" role="status">
        {t("plugin-list-failed", { reason: failed })}
      </p>
    {:else if offers?.read}
      <p class="small muted" role="status">
        {t(
          offers.plugins.length === 0
            ? "plugin-list-empty"
            : "plugin-list-read",
          { when: formatUnixWhen(offers.read), count: offers.plugins.length },
        )}
      </p>
    {/if}
  </div>
  {#if offers && offers.plugins.length > 0}
    <ul>
      {#each offers.plugins as offer, index (index)}
        {@const standing = STANDING_WORDS[offer.standing]}
        <li>
          <strong>{offer.name}</strong>
          <span class="small muted"
            >{t("added-by", {
              author: offer.author,
              version: offer.version,
            })}</span
          >
          <p class="small">{offer.summary}</p>
          {#if standing}
            <p class="small muted">
              {t(standing, { installed: offer.installed ?? "" })}
            </p>
          {/if}
          {#if offer.unfit}
            <p class="small muted">
              {t("plugin-list-unfit", { reason: offer.unfit })}
            </p>
          {:else if offer.standing !== "same"}
            <button
              type="button"
              class="action"
              disabled={busy || reading || !switchedOn}
              onclick={() => onlook(offer.id, offer.version)}
              >{t("plugin-list-look", { name: offer.name })}</button
            >
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .list {
    margin: 12px 0 0;
    padding: 16px 20px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  h3 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.1rem;
    font-weight: 600;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 10px 0;
  }

  .note {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-accent);
  }

  .refused-line {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
    overflow-wrap: anywhere;
  }

  ul {
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding: 10px 0;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }

  li p {
    margin: 2px 0 6px;
  }
</style>
