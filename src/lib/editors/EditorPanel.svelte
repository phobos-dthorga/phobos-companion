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
   * Your code editor, on Settings → Setup since 0.189.0 (Look and keys before; 0.147.0): which editor Open in your editor uses. The
   * editors found are buttons; the ones the program knows that are not on this computer are folded away under one line (0.189.0,
   * the owner's card "Found first, rest folded"). Until one is chosen, the first found is used (VS Code first). One Look again,
   * at the panel's foot, looks for the editors and their add-ons both.
   */
  let reading = $state<EditorsReading>({ state: "reading" });
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);
  /** Counts the looks, so the add-ons look again with the editors (0.189.0). */
  let looks = $state(0);

  async function load() {
    reading = { state: "reading" };
    reading = await readEditors();
  }

  function lookAgain() {
    looks += 1;
    void load();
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
      {#each status.editors.filter((row) => row.found !== null || status.chosen === row.id) as row (row.id)}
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
    {@const absent = status.editors.filter(
      (row) => row.found === null && status.chosen !== row.id,
    )}
    {#if absent.length > 0}
      <details class="absent">
        <summary class="small"
          >{t("editors-absent", { count: absent.length })}</summary
        >
        <p class="small muted">
          {absent.map((row) => editorName(row)).join(", ")}
        </p>
      </details>
    {/if}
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
  <AddonsPanel {looks} />
  {#if reading.state !== "browser"}
    <button
      type="button"
      class="action again"
      disabled={busy || reading.state === "reading"}
      onclick={lookAgain}>{t("editors-look-again")}</button
    >
  {/if}
</section>

<style>
  /* The panel's frame and headings are app.css's .panel (0.189.0). */
  .small {
    margin-bottom: 8px;
  }

  .absent {
    margin-bottom: 8px;
  }

  .absent summary {
    min-height: var(--control-min);
    display: flex;
    align-items: center;
    cursor: pointer;
  }

  .again {
    margin-top: 8px;
  }

  .toggles {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }

  .said {
    margin-top: 6px;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
