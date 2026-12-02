<script lang="ts">
  import NoteRow from "../home/NoteRow.svelte";
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { added } from "./added.svelte";
  import { needing } from "./added";

  /**
   * On Home (0.136.0): a plugin that was withdrawn on the public list, or a newer version of one that waits to be looked at because
   * it asks for more. A version the person went back from, or one for an unsigned plugin, is said only beside the plugin.
   */
  const needs = $derived(needing(added.status?.plugins ?? []));
</script>

{#snippet see()}
  <button
    type="button"
    class="action"
    onclick={() => goPage("settings", { panel: "added-plugins" })}
    >{t("plugins-note-see")}</button
  >
{/snippet}

{#if needs.withdrawn.length > 0}
  <NoteRow title={t("plugins-note-withdrawn-title")} attention actions={see}>
    {#each needs.withdrawn as plugin (plugin.id)}
      <p>{plugin.name}: {plugin.problem}</p>
    {/each}
  </NoteRow>
{/if}
{#if needs.waiting.length > 0}
  <NoteRow title={t("plugins-note-newer-title")} actions={see}>
    {#each needs.waiting as plugin (plugin.id)}
      <p>
        {t("plugins-note-newer", {
          name: plugin.name,
          version: plugin.newer?.version ?? "",
        })}
      </p>
    {/each}
  </NoteRow>
{/if}
