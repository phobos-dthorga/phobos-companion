<script lang="ts">
  import NoteRow from "../home/NoteRow.svelte";
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { formatUnixWhen } from "../shell/dates";
  import { added } from "./added.svelte";
  import { notesFor, pageOf } from "./added";

  /**
   * On Home (0.140.0, `docs/plugin-abilities.md`): what the reports of added plugins last said for it. The plugin gives the words and
   * whether they need the person; the Companion draws them, always with whose they are and when they were read.
   */
  let { game }: { game: string } = $props();

  const notes = $derived(notesFor(added.status?.plugins ?? [], game));
</script>

{#each notes as { plugin, note }, index (index)}
  {@const page = pageOf(plugin, note)}
  <NoteRow title={note.title} attention={note.attention}>
    {#if note.text}<p>{note.text}</p>{/if}
    <p class="muted">
      {t("plugins-home-from", {
        name: plugin.name,
        when: formatUnixWhen(note.time),
      })}
    </p>
    {#snippet actions()}
      {#if page}
        <button
          type="button"
          class="action"
          aria-label={t("plugins-home-page-label", { title: page.title })}
          onclick={() =>
            goPage("plugin", { plugin: plugin.id, show: page.name })}
          >{t("plugins-home-page")}</button
        >
      {:else if note.listed}
        <button
          type="button"
          class="action"
          aria-label={t("plugins-home-report-label", { title: note.title })}
          onclick={() =>
            goPage("reports", {
              command: note.command,
              report: note.report ?? "",
            })}>{t("plugins-home-report")}</button
        >
      {:else}
        <button
          type="button"
          class="action"
          aria-label={t("plugins-home-see-label", { name: plugin.name })}
          onclick={() => goPage("settings", { panel: "added-plugins" })}
          >{t("plugins-home-see")}</button
        >
      {/if}
    {/snippet}
  </NoteRow>
{/each}
