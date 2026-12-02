<script lang="ts">
  import { agents } from "../agents/state.svelte";
  import { t } from "../i18n/runtime";
  import { askAbout } from "./saves.svelte";

  /**
   * Ask a session (0.130.0; the owner, 3 Dec 2026, of Before you play's answers: "There should be an easier way for me to report
   * that back to you"). Put inside the part it asks about: that part is the nearest element around it marked `data-ask`, and its
   * picture and text go with the question. It opens the window's one note dialog (`ScreenNoteButton.svelte`), and shows only where
   * features for agent sessions do.
   */
  let { about }: { about: string } = $props();

  function ask(event: MouseEvent) {
    const button = event.currentTarget;
    const part =
      button instanceof HTMLElement ? button.closest("[data-ask]") : null;
    if (part instanceof HTMLElement) askAbout({ part, name: about });
  }
</script>

{#if agents.shown}
  <button
    type="button"
    class="action"
    data-no-picture
    aria-label={t("ask-session-label", { about })}
    onclick={ask}>{t("ask-session")}</button
  >
{/if}
