<script lang="ts">
  import { agents } from "../agents/state.svelte";
  import { ai } from "../ai/state.svelte";
  import { t } from "../i18n/runtime";
  import { askAbout } from "./saves.svelte";

  /**
   * Ask a session (0.130.0; the owner, 3 Dec 2026, of Before you play's answers: "There should be an easier way for me to report
   * that back to you"). Put inside the part it asks about: that part is the nearest element around it marked `data-ask`, and its
   * picture and text go with the question. It opens the window's one note dialog (`ScreenNoteButton.svelte`), and shows where
   * features for agent sessions do. **Since 0.144.0 the AI service the person chose can answer in that dialog** (the owner, 5 Dec
   * 2026: "It might be worthwhile providing AI integration there too"), so it also shows where one is ready and agent sessions are
   * not in use, as Ask the AI.
   *
   * `about` names the part in words, short enough for a title; `question` is what it starts with (0.131.0). A part marked
   * `data-ask="as-shown"` sends only the text on screen, for a long list whose folded rows are better asked about one by one.
   * `row` gives the button a line of its own, where it is not among others.
   */
  let {
    about,
    question = t("note-question-start"),
    row = false,
  }: { about: string; question?: string; row?: boolean } = $props();

  function ask(event: MouseEvent) {
    const button = event.currentTarget;
    const part =
      button instanceof HTMLElement ? button.closest("[data-ask]") : null;
    if (part instanceof HTMLElement) askAbout({ part, name: about, question });
  }
</script>

{#snippet button()}
  <button
    type="button"
    class="action"
    data-no-picture
    aria-label={t(agents.shown ? "ask-session-label" : "ask-ai-label", {
      about,
    })}
    onclick={ask}>{t(agents.shown ? "ask-session" : "ask-ai")}</button
  >
{/snippet}

{#if agents.shown || ai.status?.ready}
  {#if row}
    <div class="row" data-no-picture>{@render button()}</div>
  {:else}
    {@render button()}
  {/if}
{/if}

<style>
  .row {
    margin-block: 4px 10px;
  }
</style>
