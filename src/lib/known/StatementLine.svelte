<script lang="ts">
  import { t } from "../i18n/runtime";
  import { showAbout } from "./known.svelte";
  import { lineWords, sureMark, TONE_MARKS, toneOf } from "./presentation";
  import type { Line } from "./types";

  /**
   * The one line of what is known about a thing (0.253.0; `docs/joined-statements.md`), under its title. Pressed, the thing goes into the
   * address, and the panel beside the page tells the rest. Without `onabout` it is text, for a row that is one press already. A thing
   * with no line still offers the question.
   */
  let {
    line,
    name,
    current = false,
    onabout,
  }: {
    line: Line | null;
    /** What the thing is called, for the button of one with no line. */
    name: string;
    /** The panel tells of this one now. */
    current?: boolean;
    onabout?: () => void;
  } = $props();

  function press() {
    onabout?.();
    void showAbout();
  }
</script>

{#snippet said(shown: Line)}
  {@const mark = sureMark(shown)}
  <span class="mark" aria-hidden="true">{TONE_MARKS[toneOf(shown)]}</span>
  <span class="words"
    >{lineWords(shown)}{#if mark}
      <span class="sure">{mark}</span>{/if}</span
  >
{/snippet}

{#if onabout}
  <button
    type="button"
    class="known tone-{line ? toneOf(line) : 'plain'}"
    aria-current={current ? "true" : undefined}
    aria-label={line ? undefined : t("known-ask-label", { name })}
    onclick={press}
  >
    {#if line}
      {@render said(line)}
      <span class="more">{t("known-more")}</span>
    {:else}
      <span class="words">{t("known-ask")}</span>
    {/if}
  </button>
{:else if line}
  <span class="known text tone-{toneOf(line)}">{@render said(line)}</span>
{/if}

<style>
  .known {
    --tone: var(--colour-line);
    display: inline-flex;
    align-items: baseline;
    gap: 8px;
    max-width: 100%;
    font: inherit;
    font-size: var(--type-small);
    line-height: 1.45;
    color: var(--colour-text);
    text-align: start;
  }

  button.known {
    align-items: center;
    min-height: var(--control-min);
    padding: 6px 12px;
    background: var(--colour-surface-soft);
    border: 1px solid var(--colour-line);
    border-inline-start: 4px solid var(--tone);
    border-radius: 4px;
    cursor: pointer;
  }

  button.known:hover,
  button.known:focus-visible,
  button.known[aria-current] {
    border-color: var(--colour-accent);
  }

  button.known[aria-current] {
    border-inline-start-width: 8px;
  }

  .tone-look {
    --tone: var(--colour-accent);
  }

  .tone-good {
    --tone: var(--colour-success);
  }

  .tone-warn {
    --tone: var(--colour-risk);
  }

  .mark {
    flex: none;
    color: var(--tone);
  }

  .tone-plain .mark {
    color: var(--colour-text-muted);
  }

  .words {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .sure {
    padding-inline: 6px;
    color: var(--colour-text-muted);
    border: 1px solid var(--colour-line);
    border-radius: 3px;
    white-space: nowrap;
  }

  .more {
    flex: none;
    color: var(--colour-text-muted);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
