<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "../i18n/runtime";
  import { keepUnfinished, texts } from "../unfinished/keepUnfinished.svelte";
  import { sliceDrafts } from "./drafts.svelte";

  /**
   * The person's own words about one slice (0.250.0; CC72, CC106): one box on a line with its buttons. What is typed is kept beside the
   * page, and past a crash, until a button uses it.
   */
  let {
    key,
    name,
    label,
    hint,
    box = $bindable(),
    children,
  }: {
    key: string;
    name: string;
    label: string;
    hint: string;
    box?: HTMLTextAreaElement;
    children: Snippet;
  } = $props();
  /** As many as a handoff has room for; a reason has less, and the tool kit says so. */
  const MAX_LETTERS = 60_000;

  const words = $derived(sliceDrafts.get(key) ?? "");
  keepUnfinished({
    key: () => `next/${key}`,
    read: () => (words.trim() ? { words } : null),
    about: () => t("unfinished-next", { name }),
    words: (held) => held.words,
    bring: (held) => {
      if (held) sliceDrafts.set(key, held.words);
      else sliceDrafts.delete(key);
    },
    whole: texts("words"),
  });
</script>

<div class="with">
  <textarea
    rows="1"
    aria-label={label}
    placeholder={hint}
    maxlength={MAX_LETTERS}
    bind:this={box}
    value={words}
    oninput={(event) => sliceDrafts.set(key, event.currentTarget.value)}
  ></textarea>
  <div class="buttons">{@render children()}</div>
</div>

<style>
  .with {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: flex-start;
  }
  textarea {
    box-sizing: border-box;
    flex: 1 1 15rem;
    field-sizing: content;
    min-width: 0;
    min-height: var(--control-min);
    max-height: 14rem;
    padding: 9px 12px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    resize: vertical;
  }
  textarea::placeholder {
    color: var(--colour-text-muted);
    opacity: 1;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
