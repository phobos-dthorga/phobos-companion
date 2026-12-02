<script lang="ts">
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { PLUGIN_WORDS, type PluginId } from "./list";

  /**
   * Where a part of the window belongs to a plugin that is off (0.133.0): it says which, what it adds and where to switch it on,
   * never a blank. A whole page gets a heading of its own; a panel, or the line over a game's pages, does not.
   */
  let {
    plugin,
    page = null,
    words = "plugins-off-here",
  }: {
    plugin: PluginId;
    /** The page's name, when this stands in for the whole page. */
    page?: string | null;
    /** The sentence said, as a message key with the plugin's name in it. */
    words?: string;
  } = $props();

  const name = $derived(t(PLUGIN_WORDS[plugin].name));
</script>

<section class="off" class:whole={page !== null} role="note">
  {#if page}
    <div class="eyebrow accent">{page}</div>
    <h1>{t("plugins-off-title", { plugin: name })}</h1>
  {:else}
    <p>{t(words, { plugin: name })}</p>
  {/if}
  {#if page}<p class="lead">{t(PLUGIN_WORDS[plugin].body)}</p>{/if}
  <button
    type="button"
    class="action"
    onclick={() => goPage("settings", { panel: `plugin-${plugin}` })}
    >{t("plugins-off-go")}</button
  >
</section>

<style>
  .off:not(.whole) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin-bottom: 16px;
    padding: 10px 16px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .off:not(.whole) p {
    margin: 0;
  }
</style>
