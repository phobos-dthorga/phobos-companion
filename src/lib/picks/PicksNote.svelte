<script lang="ts">
  import NoteRow from "../home/NoteRow.svelte";
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { untoldThings } from "../plugins/jobs";
  import { jobs } from "../plugins/jobs.svelte";
  import { readPicks } from "./desktopClient";

  /** On Home (0.55.0): how many pictures and sounds wait for the owner's pick, leading to the Picks page, and
   * how many a job made and could not offer (0.233.0). Nothing shows when there are none of either. */
  let { game }: { game: string } = $props();

  let waiting = $state(0);
  const missed = $derived(untoldThings(jobs.list));

  onMount(() => {
    void readPicks().then((answer) => {
      if (answer.state === "ready") waiting = answer.list.waiting;
    });
  });
</script>

{#if waiting + missed > 0}
  <NoteRow title={t("picks-note-title")} attention={missed > 0}>
    {#if missed > 0}<p>{t("unoffered-note", { count: missed })}</p>{/if}
    {#if waiting > 0}<p>{t("picks-waiting", { count: waiting })}</p>{/if}
    {#snippet actions()}
      <button
        type="button"
        class="action"
        onclick={() => go({ page: "picks", game, focus: {}, dialog: null })}
        >{t("picks-note-go")}</button
      >
    {/snippet}
  </NoteRow>
{/if}
