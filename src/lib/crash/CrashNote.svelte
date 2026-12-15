<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import AskSession from "../notes/AskSession.svelte";
  import { go } from "../navigation/navigation.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import NoteRow from "../home/NoteRow.svelte";
  import { formatWhen } from "../shell/dates";
  import {
    latest,
    putBack,
    putBackFiles,
    refreshIfStale,
    restoreWorkshopMods,
    workshopBack,
  } from "./latest.svelte";
  import { newDumps, newestTime } from "./presentation";
  import { lastSeen, rememberSeen } from "./seenMemory";

  /**
   * On Home (0.105.0; the owner's choice of 27 Nov 2026, "Home notices by itself"): which programs crashed since you last looked,
   * from the crash dumps Windows kept (never opened here), and, after Windows recorded an unexpected shutdown, one look by itself
   * for files it damaged (since 0.149.0, the kit's power-cut look: empty, zero-filled, PNGs cut short, each saying what is wrong
   * and who was writing a claimed one). Both only read; the look runs once after each crash, in the background. Nothing shows
   * when there is nothing to say, or when the tools cannot be read. Since 0.190.0 (phobos-modkit 1.268.0) it also names a game
   * whose Steam Workshop folder went after the cut, with how its mods come back. **Restore from the safe copies** (0.191.0; the
   * owner's answer on the Decisions page, 16 Dec 2026, "Yes: restore straight into the Workshop folder, on my press and yes")
   * writes only after the owner's yes on the card naming the game and its number of mods; the kit refuses while Steam runs.
   */
  let { game }: { game: string } = $props();

  let seen = $state(lastSeen());
  const fresh = $derived(
    latest.status ? newDumps(latest.status.dumps, seen, new Date()) : [],
  );
  const shutdown = $derived(formatWhen(latest.status?.lastShutdown));

  onMount(() => void refreshIfStale());

  function why() {
    go({
      page: "reports",
      game,
      focus: { command: "crash-dump", report: "" },
      dialog: null,
    });
  }

  /** Files a look found that git keeps a real copy of (0.123.0): what Put back can write back. */
  const restorable = $derived(
    latest.look.state === "done"
      ? latest.look.look.files.filter((f) => f.restorable)
      : [],
  );
  let confirming = $state(false);

  function yes() {
    confirming = false;
    void putBackFiles();
  }

  /** Games whose Workshop went after the cut (0.190.0). */
  const workshop = $derived(
    latest.look.state === "done" ? (latest.look.look.workshop ?? []) : [],
  );

  /** The game whose restore card is open, or null. */
  let restoring = $state<string | null>(null);

  function restoreYes(name: string) {
    restoring = null;
    void restoreWorkshopMods(name);
  }

  function gotIt() {
    const newest = newestTime(fresh);
    if (!newest) return;
    rememberSeen(newest);
    seen = newest;
  }
</script>

{#if fresh.length > 0}
  <NoteRow title={t("crash-note-title")} attention>
    <p>
      {t("crash-note-dumps", { count: fresh.length })}
      {fresh
        .map((dump) =>
          t("crash-note-dump", {
            program: dump.program,
            when: formatWhen(dump.time),
          }),
        )
        .join("; ")}
    </p>
    {#snippet actions()}
      <button type="button" class="action" onclick={why}
        >{t("crash-note-why")}</button
      >
      <AskSession about={t("crash-ask")} question={t("crash-ask-question")} />
      <button type="button" class="action" onclick={gotIt}
        >{t("crash-note-got-it")}</button
      >
    {/snippet}
  </NoteRow>
{/if}
{#if latest.look.state === "looking"}
  <NoteRow title={t("crash-note-look-title")}>
    <p>{t("crash-note-looking", { when: shutdown })}</p>
    <ProgressBar
      progress={latest.look.progress}
      fallback={t("crash-note-looking-bar")}
    />
  </NoteRow>
{:else if latest.look.state === "done" && latest.look.look.files.length > 0}
  {@const files = latest.look.look.files}
  <NoteRow title={t("crash-note-look-title")} attention>
    <p>
      {t("crash-note-zeroed", {
        count: files.length,
        when: formatWhen(latest.look.look.lastShutdown),
      })}
    </p>
    <details>
      <summary>{t("crash-note-files", { count: files.length })}</summary>
      <ul class="files">
        {#each files as file (file.path)}
          <li>
            <code>{file.path}</code>
            {#if file.what}<span class="small">{file.what}</span>{/if}
            <span class="small">{file.kind}: {file.advice}</span>
          </li>
        {/each}
      </ul>
      <p class="small muted">{t("crash-note-zeroed-how")}</p>
    </details>
    {#if confirming}
      <div class="confirm" role="group" aria-label={t("crash-put-back-label")}>
        <p class="question">
          {t("crash-put-back-question", { count: restorable.length })}
        </p>
        <p class="small">{t("crash-put-back-warning")}</p>
        <div class="buttons">
          <button type="button" class="action" onclick={yes}
            >{t("crash-put-back-yes")}</button
          >
          <button
            type="button"
            class="action"
            onclick={() => (confirming = false)}
            >{t("crash-put-back-no")}</button
          >
        </div>
      </div>
    {/if}
    {#snippet actions()}
      {#if restorable.length > 0 && !confirming}
        <button
          type="button"
          class="action"
          disabled={putBack.state === "putting"}
          onclick={() => (confirming = true)}
          >{t("crash-put-back", { count: restorable.length })}</button
        >
      {/if}
      <AskSession
        about={t("crash-ask-files")}
        question={t("crash-ask-files-question")}
      />
    {/snippet}
  </NoteRow>
{/if}
{#each workshop as gone (gone.game)}
  <NoteRow title={t("crash-workshop-title", { game: gone.game })} attention>
    <p>
      {t("crash-workshop-gone", {
        game: gone.game,
        when: formatWhen(
          latest.look.state === "done" ? latest.look.look.lastShutdown : null,
        ),
      })}
    </p>
    <ul class="files">
      {#each gone.problems as problem (problem)}
        <li>{problem}</li>
      {/each}
    </ul>
    <p class="question">{t("crash-workshop-how")}</p>
    <ol class="files">
      {#each gone.recover as step (step)}
        <li>{step}</li>
      {/each}
    </ol>
    {#if restoring === gone.game}
      <div
        class="confirm"
        role="group"
        aria-label={t("crash-workshop-restore-label")}
      >
        <p class="question">
          {t("crash-workshop-restore-question", {
            game: gone.game,
            count: gone.copied,
          })}
        </p>
        <p class="small">{t("crash-workshop-restore-warning")}</p>
        <div class="buttons">
          <button
            type="button"
            class="action"
            onclick={() => restoreYes(gone.game)}
            >{t("crash-workshop-restore-yes")}</button
          >
          <button
            type="button"
            class="action"
            onclick={() => (restoring = null)}>{t("crash-put-back-no")}</button
          >
        </div>
      </div>
    {/if}
    {@const back = workshopBack[gone.game]}
    {#if back?.state === "restoring"}
      <p>{t("crash-workshop-restoring")}</p>
    {:else if back?.state === "done"}
      <p>
        {t("crash-workshop-restored", {
          count: back.restored,
          kept: back.kept,
          same: back.same,
        })}
      </p>
    {:else if back?.state === "failed"}
      <p>{t("crash-workshop-restore-failed", { reason: back.reason })}</p>
    {/if}
    {#snippet actions()}
      {#if gone.restorable && restoring !== gone.game && workshopBack[gone.game]?.state !== "restoring"}
        <button
          type="button"
          class="action"
          onclick={() => (restoring = gone.game)}
          >{t("crash-workshop-restore", { count: gone.copied })}</button
        >
      {/if}
      <AskSession
        about={t("crash-ask-workshop")}
        question={t("crash-ask-workshop-question")}
      />
    {/snippet}
  </NoteRow>
{/each}
{#if putBack.state === "done" || putBack.state === "failed"}
  <NoteRow
    title={t("crash-put-back-title")}
    attention={putBack.state === "failed"}
  >
    <p>
      {putBack.state === "done"
        ? t("crash-put-back-done", { count: putBack.restored.length })
        : t("crash-put-back-failed", { reason: putBack.reason })}
    </p>
    {#if putBack.restored.length > 0}
      <ul class="files">
        {#each putBack.restored as path (path)}
          <li><code>{path}</code></li>
        {/each}
      </ul>
    {/if}
  </NoteRow>
{/if}
{#if latest.look.state === "failed"}
  <NoteRow title={t("crash-note-look-title")}>
    <p>{t("crash-note-look-failed", { reason: latest.look.reason })}</p>
  </NoteRow>
{/if}

<style>
  .files {
    margin: 6px 0;
    padding-inline-start: 18px;
  }

  .files li {
    display: grid;
    gap: 2px;
    margin-bottom: 6px;
  }

  code {
    overflow-wrap: anywhere;
  }

  .confirm {
    margin-block: 8px;
    padding: 8px 12px;
    border: 2px solid var(--colour-accent);
    border-radius: 4px;
  }

  .question {
    margin: 0 0 4px;
    font-weight: 600;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 6px;
  }

  summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
  }
</style>
