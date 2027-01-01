<script lang="ts">
  import NoteRow from "../home/NoteRow.svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { place } from "../navigation/place";
  import { again } from "./again.svelte";
  import { againOf } from "./presentation";

  /**
   * On Home's "Needs you" (0.253.0; docs/texts.md, slice 2): how many texts want another look, leading to those alone on the Texts page.
   * It reads only what the page list's scan kept and runs nothing itself, so Home opens no later for it. Nothing shows at none.
   */
  let { game }: { game: string } = $props();

  const waits = $derived(againOf(again.found[game] ?? []));
</script>

{#if waits}
  <NoteRow title={t("texts-note-title")}>
    {#if waits.doubted > 0}
      <p>{t("texts-note-doubted", { count: waits.doubted })}</p>
    {/if}
    {#if waits.changed > 0}
      <p>{t("texts-note-changed", { count: waits.changed })}</p>
    {/if}
    {#snippet actions()}
      <button
        type="button"
        class="action"
        onclick={() =>
          go(
            place("texts", game, {
              repository: waits.repository,
              show: "again",
            }),
          )}>{t("texts-note-go")}</button
      >
    {/snippet}
  </NoteRow>
{/if}
