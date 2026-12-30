<script lang="ts">
  import NoteRow from "../home/NoteRow.svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { toldOnHome } from "./presentation";
  import type { SessionsAnswer } from "./types";
  import When from "./When.svelte";
  import { TURNED_WORDS } from "./words";

  /**
   * On Home once you are back (0.236.0; SC47): which questions, plans and permissions of agent sessions were turned back while you were
   * away, for a day. Only that there was one, when and whose is kept, never its words: those the session writes on Decisions, but for a
   * plan, which stays in the session's own file. The story opens on the last 24 hours, which hold whatever this note tells.
   */
  let { answer, game }: { answer: SessionsAnswer; game: string | null } =
    $props();
  const now = $derived(new Date(answer.at));
  const told = $derived(
    answer.away.away ? [] : toldOnHome(answer.away.turned, now),
  );
  const plans = $derived(told.filter((one) => one.kind === "plan").length);
</script>

{#if told.length > 0}
  <NoteRow title={t("sessions-turned-title", { count: told.length })}>
    {#if plans < told.length}<p>{t("sessions-turned-how")}</p>{/if}
    {#if plans > 0}<p>{t("sessions-turned-plans", { count: plans })}</p>{/if}
    <details>
      <summary>{t("sessions-turned-each")}</summary>
      <ul>
        {#each told as one, i (i)}
          <li class="small">
            {t(TURNED_WORDS[one.kind] ?? "sessions-turned-question")}
            · {one.by} · {one.repository} · <When iso={one.at} {now} />
          </li>
        {/each}
      </ul>
    </details>
    {#snippet actions()}
      {#if plans < told.length}
        <button
          type="button"
          class="action"
          onclick={() =>
            go({ page: "decisions", game, focus: {}, dialog: null })}
          >{t("sessions-turned-open")}</button
        >
      {/if}
      {#if plans > 0}
        <button
          type="button"
          class="action"
          onclick={() =>
            go({
              page: "story",
              game,
              focus: { time: "24" },
              dialog: null,
            })}>{t("story-open")}</button
        >
      {/if}
    {/snippet}
  </NoteRow>
{/if}

<style>
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  ul {
    margin: 0;
    padding-inline-start: 18px;
  }
</style>
