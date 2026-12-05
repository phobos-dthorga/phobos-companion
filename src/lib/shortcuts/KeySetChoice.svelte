<script lang="ts">
  import { t } from "../i18n/runtime";
  import { action, KEY_SETS, type KeySet } from "./actions";
  import { resolve } from "./bindings";
  import { keepShortcuts, shortcuts } from "./state.svelte";

  /**
   * Keys, on Settings → Look and keys (0.148.0; the owner's choice by card, 6 Dec 2026): the usual set, or the easier one, which
   * needs no F-key and no Ctrl and holds at most Alt with a key near it on the left. Kept in the shortcuts file with the person's
   * own changes, which win over either set.
   */
  const WORDS: Record<KeySet, string> = {
    usual: "keys-set-usual",
    easier: "keys-set-easier",
  };
  const KEPT: Record<KeySet, string> = {
    usual: "keys-set-kept-usual",
    easier: "keys-set-kept-easier",
  };

  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string[] } | null>(null);

  async function choose(set: KeySet) {
    if (set === shortcuts.saved.set) return;
    busy = true;
    said = null;
    const next = { ...shortcuts.saved, set };
    const problem = await keepShortcuts(next);
    busy = false;
    if (problem) {
      said = {
        ok: false,
        words: [t("keys-set-failed", { reason: problem.detail })],
      };
      return;
    }
    // A key of the set that gave way to one of the person's own is said, so it is never lost silently.
    const gaveWay = resolve(shortcuts.saved).gaveWay.map(({ id, to }) =>
      t("keys-set-gave-way", {
        action: t(action(id)!.words),
        other: t(action(to)!.words),
      }),
    );
    said = { ok: true, words: [t(KEPT[set]), ...gaveWay] };
  }
</script>

<h3 id="keys-set-title">{t("keys-set-title")}</h3>
<p class="small">{t("keys-set-body")}</p>
<div class="toggles" role="group" aria-labelledby="keys-set-title">
  {#each KEY_SETS as set (set)}
    <button
      type="button"
      class="toggle"
      aria-pressed={shortcuts.saved.set === set}
      disabled={busy}
      onclick={() => void choose(set)}>{t(WORDS[set])}</button
    >
  {/each}
</div>
<div aria-live="polite">
  {#if said}
    {#each said.words as words, index (index)}
      <p class={said.ok ? "said" : "said refused"} role="status">{words}</p>
    {/each}
  {/if}
</div>

<style>
  h3 {
    margin-block: 14px 4px;
    font-size: 1.1rem;
    font-weight: 600;
  }

  .toggles {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }

  .said {
    margin: 0 0 6px;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
