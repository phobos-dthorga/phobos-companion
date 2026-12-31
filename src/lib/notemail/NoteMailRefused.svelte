<script lang="ts">
  import { onMount } from "svelte";
  import NoteRow from "../home/NoteRow.svelte";
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { formatUnixWhen } from "../shell/dates";
  import { readNoteMail } from "./desktopClient";
  import { refusalKey } from "./presentation";
  import type { NoteMail } from "./types";

  /** Home's line while the last note by e-mail did not go (0.246.0; `docs/notes-by-mail.md`, SQ45). Nothing shows otherwise. */
  let status = $state<NoteMail | null>(null);

  onMount(() => {
    void readNoteMail().then((answer) => {
      if (answer.state === "ready") status = answer.status;
    });
  });
</script>

{#if status?.on && status.refused}
  <NoteRow title={t("notemail-home-title")}>
    <p>
      {t(refusalKey(status.refused.why))}
      {t("notemail-home-again", { when: formatUnixWhen(status.refused.at) })}
    </p>
    {#snippet actions()}
      <button
        type="button"
        class="action"
        onclick={() => goPage("settings", { panel: "note-by-mail" })}
        >{t("notemail-home-open")}</button
      >
    {/snippet}
  </NoteRow>
{/if}
