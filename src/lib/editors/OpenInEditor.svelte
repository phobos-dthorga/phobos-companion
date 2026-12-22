<script lang="ts">
  import { register } from "../shortcuts/registry";
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { pluginOn } from "../plugins/state.svelte";
  import { inBrowser } from "../shell/desktopClient";
  import { keyWords } from "../shortcuts/keys";
  import { keyFor } from "../shortcuts/state.svelte";
  import { openInEditor } from "./desktopClient";
  import { fileName, openedWords } from "./presentation";
  import type { EditorPlace } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { whileShown } = thisPage();

  /**
   * Open in your editor (0.147.0; the owner, 5 Dec 2026, by card; phobos-modkit docs/editors.md): opens a file of one of the game's
   * repositories at a line in the person's own code editor, the one chosen in Settings or the first found. The file as it stands
   * now: at an older commit its lines may have moved. `keyed` offers Shift + E for it while it is on screen; only the place a view
   * is about is keyed, so the key always means the one place in view.
   */
  let {
    place,
    keyed = false,
    inDialog = false,
  }: {
    place: EditorPlace | null;
    keyed?: boolean;
    inDialog?: boolean;
  } = $props();

  const key = $derived(keyed ? keyFor("editor.open") : null);
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);

  // A new place lets the last answer go.
  $effect(() => {
    void place;
    said = null;
  });

  async function open() {
    const target = place;
    if (!target || busy || !pluginOn("code-editors")) return;
    busy = true;
    said = null;
    const answer = await openInEditor(target);
    busy = false;
    said =
      answer.state === "opened"
        ? { ok: true, words: openedWords(answer.opened) }
        : {
            ok: false,
            words: t("editors-not-opened", { reason: answer.failure.detail }),
          };
  }

  whileShown(() => {
    if (!keyed) return;
    return register({
      scope: "everywhere",
      inDialog,
      run: { "editor.open": () => void open() },
    });
  });
</script>

{#if place && !inBrowser() && pluginOn("code-editors")}
  <span class="open-in-editor">
    <button
      type="button"
      class="action"
      disabled={busy}
      aria-label={t("editors-open-label", {
        file: fileName(place.file),
        line: place.line,
      })}
      onclick={() => void open()}
      >{busy ? t("editors-opening") : t("editors-open")}{#if key}<kbd
          aria-hidden="true">{keyWords(key)}</kbd
        >{/if}</button
    >
    <span aria-live="polite">
      {#if said}
        <span class="said small" class:refused={!said.ok} role="status"
          >{said.words}</span
        >
      {/if}
    </span>
  </span>
{/if}

<style>
  .open-in-editor {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
  }

  kbd {
    margin-inline-start: 8px;
  }

  .said {
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
