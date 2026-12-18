<script lang="ts">
  import NoteRow from "../home/NoteRow.svelte";
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { readDesigns } from "./desktopClient";
  import { needingYou, ownerWaits, sliceKey } from "./presentation";
  import type { DesignsList } from "./types";

  /**
   * On Home (0.197.0; phobos-rimworld's slice dp-s3, the owner's card dp-page: "a Designs page, plus one Home 'Needs you' row per
   * slice waiting on the owner"): one row for each design slice that waits on the owner, saying what for, leading to the Designs
   * page at that slice. Nothing shows when none waits.
   */
  let { game }: { game: string } = $props();

  let list = $state<DesignsList | null>(null);

  onMount(() => {
    void readDesigns().then((answer) => {
      if (answer.state === "ready") list = answer.list;
    });
  });

  const rows = $derived(list ? needingYou(list) : []);
</script>

{#each rows as row (sliceKey(row.repository, row.slice))}
  <NoteRow
    title={t("designs-note-title", {
      slice: row.slice.id,
      project: row.project.title,
    })}
  >
    <p>{row.slice.name}</p>
    <p class="small">
      {t("designs-note-waits", {
        waits: ownerWaits(row.slice)
          .map((w) => w.words)
          .join("; "),
      })}
    </p>
    {#snippet actions()}
      <button
        type="button"
        class="action"
        onclick={() =>
          go({
            page: "designs",
            game,
            focus: { slice: sliceKey(row.repository, row.slice) },
            dialog: null,
          })}>{t("designs-note-go")}</button
      >
    {/snippet}
  </NoteRow>
{/each}
