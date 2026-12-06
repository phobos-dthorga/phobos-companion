<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import AddonsPanel from "./AddonsPanel.svelte";
  import {
    chooseEditor,
    chooseFollowAlong,
    readEditors,
  } from "./desktopClient";
  import { followChosen, following } from "./follow.svelte";
  import { editorName } from "./presentation";
  import type { EditorsReading } from "./types";

  /**
   * Your code editor, on Settings → Look and keys (0.147.0): which editor Open in your editor uses. Every editor the program knows
   * for this system is listed, with whether it is here; until one is chosen, the first found is used (VS Code first).
   */
  let reading = $state<EditorsReading>({ state: "reading" });
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);

  async function load() {
    reading = { state: "reading" };
    reading = await readEditors();
  }

  async function choose(id: string | null) {
    busy = true;
    said = null;
    const answer = await chooseEditor(id);
    busy = false;
    if (answer.state === "failed") {
      said = {
        ok: false,
        words: t("editors-choice-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    if (answer.state !== "ready") return;
    reading = answer;
    const row = answer.status.editors.find((e) => e.id === id);
    said = {
      ok: true,
      words: row
        ? t("editors-choice-kept", { editor: editorName(row) })
        : t("editors-choice-first"),
    };
  }

  /** Follow along (0.147.0): whether the window follows the editor; on by default. */
  let followSaid = $state<{ ok: boolean; words: string } | null>(null);
  async function chooseFollow(on: boolean) {
    busy = true;
    followSaid = null;
    const answer = await chooseFollowAlong(on);
    busy = false;
    if (answer.state !== "ready") {
      followSaid = {
        ok: false,
        words: t("follow-setting-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    followChosen(answer.on);
    followSaid = {
      ok: true,
      words: answer.on
        ? t("follow-setting-kept-on")
        : t("follow-setting-kept-off"),
    };
  }

  onMount(() => void load());
</script>

<section
  id="settings-editor"
  class="panel"
  aria-labelledby="editor-setting-title"
>
  <h2 id="editor-setting-title">{t("editors-setting-title")}</h2>
  <p class="small">{t("editors-setting-body")}</p>
  {#if reading.state === "reading"}
    <p class="muted small" role="status">{t("editors-looking")}</p>
  {:else if reading.state === "browser"}
    <p class="muted small">{t("editors-browser")}</p>
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={load} />
  {:else}
    {@const status = reading.status}
    <div class="toggles" role="group" aria-label={t("editors-setting-title")}>
      <button
        type="button"
        class="toggle"
        aria-pressed={status.chosen === null}
        disabled={busy}
        onclick={() => void choose(null)}>{t("editors-first-found")}</button
      >
      {#each status.editors as row (row.id)}
        <button
          type="button"
          class="toggle"
          aria-pressed={status.chosen === row.id}
          disabled={busy || row.found === null}
          onclick={() => void choose(row.id)}
          >{editorName(row)}
          <span class="muted small"
            >{row.found !== null
              ? row.goesToLine
                ? t("editors-here")
                : t("editors-here-no-line")
              : t("editors-not-here")}</span
          ></button
        >
      {/each}
    </div>
    <p class="small">
      {status.inUse
        ? t("editors-in-use", {
            editor: editorName(
              status.editors.find((row) => row.id === status.inUse) ?? {
                label: status.inUse,
                system: false,
              },
            ),
          })
        : t("editors-none-here")}
    </p>
    <button type="button" class="action" disabled={busy} onclick={load}
      >{t("editors-look-again")}</button
    >
  {/if}
  <div aria-live="polite">
    {#if said}
      <p class={said.ok ? "said" : "said refused"} role="status">
        {said.words}
      </p>
    {/if}
  </div>
  {#if reading.state === "ready"}
    <h3 id="follow-setting-title">{t("follow-setting-title")}</h3>
    <p class="small">{t("follow-setting-body")}</p>
    <div class="toggles" role="group" aria-labelledby="follow-setting-title">
      <button
        type="button"
        class="toggle"
        aria-pressed={following.on}
        disabled={busy}
        onclick={() => void chooseFollow(true)}>{t("follow-setting-on")}</button
      >
      <button
        type="button"
        class="toggle"
        aria-pressed={!following.on}
        disabled={busy}
        onclick={() => void chooseFollow(false)}
        >{t("follow-setting-off")}</button
      >
    </div>
    <div aria-live="polite">
      {#if followSaid}
        <p class={followSaid.ok ? "said" : "said refused"} role="status">
          {followSaid.words}
        </p>
      {/if}
    </div>
  {/if}
  <AddonsPanel />
</section>

<style>
  .panel {
    margin-block: 12px;
  }

  h2 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  .small {
    margin-bottom: 8px;
    max-width: 80ch;
  }

  .toggles {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }

  h3 {
    margin-block: 12px 4px;
    font-size: 1.1rem;
    font-weight: 600;
  }

  .said {
    margin-top: 6px;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
