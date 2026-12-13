<script lang="ts">
  import { t } from "../i18n/runtime";
  import type { Segment } from "./inline";
  import { readToolLines } from "./toolLines";

  /**
   * What a tool printed, folded away under the page's own words for it, and laid out for reading (0.174.0): a part for each
   * `--- Name` line, labels in a column, steps of work run together quietly, warnings and failures marked in words and colour,
   * addresses and paths as code. **Plain text** shows the lines exactly as printed, and **Copy all** copies them. Every line
   * stays; nothing is reworded. The text is never treated as markup.
   */
  let {
    lines,
    summary,
    level = 3,
  }: {
    lines: string[];
    /** The page's words for the fold, such as "What the tools said (123 lines)". */
    summary: string;
    /** The heading level of each part's name, one below the panel it sits in. */
    level?: 2 | 3 | 4 | 5;
  } = $props();

  const reading = $derived(readToolLines(lines));
  let plain = $state(false);
  let copied = $state<"copied" | "refused" | null>(null);

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      copied = "copied";
    } catch {
      copied = "refused";
    }
  }
</script>

{#snippet counts(warnings: number, failures: number)}
  {#if failures > 0}<span class="count failure"
      >{t("tool-lines-failures", { count: failures })}</span
    >{/if}
  {#if warnings > 0}<span class="count warning"
      >{t("tool-lines-warnings", { count: warnings })}</span
    >{/if}
{/snippet}

{#snippet words(pieces: Segment[])}
  <!-- prettier-ignore -->
  {#each pieces as piece, index (index)}{#if piece.style === "code"}<code>{piece.text}</code>{:else}{piece.text}{/if}{/each}
{/snippet}

<details class="tool-lines">
  <summary>
    <span>{summary}</span>
    {@render counts(reading.warnings, reading.failures)}
  </summary>
  <div class="tools toggles">
    <button
      type="button"
      class="toggle"
      aria-pressed={plain}
      onclick={() => (plain = !plain)}>{t("tool-lines-plain")}</button
    >
    <button type="button" class="toggle" onclick={copyAll}
      >{t("tool-lines-copy")}</button
    >
    <span class="copied" role="status"
      >{copied === "copied"
        ? t("tool-lines-copied")
        : copied === "refused"
          ? t("tool-lines-copy-refused")
          : ""}</span
    >
  </div>
  {#if plain}
    <pre class="plain">{lines.join("\n")}</pre>
  {:else}
    {#each reading.sections as section, index (index)}
      <section
        class="part"
        class:warned={section.warnings > 0}
        class:failed={section.failures > 0}
      >
        {#if section.heading !== null}
          <svelte:element this={`h${level}`} class="part-name">
            <span>{section.heading}</span>
            {@render counts(section.warnings, section.failures)}
          </svelte:element>
        {/if}
        <div class="rows">
          {#each section.lines as line, at (at)}
            {#if line.kind === "steps"}
              <p class="steps">
                <span class="sr-only">{t("tool-lines-steps")}</span>
                {#each line.steps as step, n (n)}<span class="step">{step}</span
                  >{/each}
              </p>
            {:else if line.kind === "labelled"}
              <div class="row {line.mark ?? ''}">
                <span class="label">{line.label}</span>
                <span class="value">{@render words(line.value)}</span>
              </div>
            {:else}
              <p class="row whole {line.mark ?? ''}">
                {@render words(line.text)}
              </p>
            {/if}
          {/each}
        </div>
      </section>
    {/each}
  {/if}
</details>

<style>
  .tool-lines {
    margin-top: 8px;
    color: var(--colour-text);
  }

  summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-height: var(--control-min);
    cursor: pointer;
    font-weight: 600;
  }

  .count {
    padding: 1px 8px;
    font-size: var(--type-caption);
    font-weight: 600;
    border: 1px solid currentColor;
    border-radius: 999px;
  }

  .count.warning {
    color: var(--colour-accent);
  }

  .count.failure {
    color: var(--colour-risk);
  }

  .tools {
    align-items: center;
    margin-block: 4px 10px;
  }

  .copied {
    font-size: var(--type-small);
    color: var(--colour-text-muted);
  }

  .plain {
    max-height: 32rem;
    overflow: auto;
    padding: 10px;
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-size: var(--type-caption);
    white-space: pre-wrap;
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .part {
    margin-block: 0 10px;
    padding: 8px 12px;
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-inline-start: 3px solid var(--colour-line);
    border-radius: 4px;
  }

  .part.warned {
    border-inline-start-color: var(--colour-accent);
  }

  .part.failed {
    border-inline-start-color: var(--colour-risk);
  }

  .part-name {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 0 0 6px;
    font-family: var(--font-display);
    font-size: var(--type-body);
  }

  .rows {
    display: grid;
    grid-template-columns: minmax(7rem, max-content) 1fr;
    column-gap: 14px;
    row-gap: 2px;
    font-size: var(--type-small);
  }

  .row {
    display: contents;
  }

  .row.whole,
  .steps {
    grid-column: 1 / -1;
    margin: 0;
  }

  .label {
    color: var(--colour-text-muted);
    font-weight: 600;
  }

  .value,
  .row.whole {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  /* A warning or a failure: its own words say so; the edge and the colour help the eye find it. */
  .row.warning > *,
  .row.whole.warning {
    padding-block: 2px;
    background-image: linear-gradient(var(--tint-accent), var(--tint-accent));
  }

  .row.warning > .label,
  .row.whole.warning {
    color: var(--colour-accent);
  }

  .row.failure > *,
  .row.whole.failure {
    padding-block: 2px;
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
  }

  .row.failure > .label,
  .row.whole.failure {
    color: var(--colour-risk);
  }

  .steps {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 0;
    padding-block: 2px;
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
  }

  .step + .step::before {
    content: "→";
    padding-inline: 8px;
    color: var(--colour-line);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  code {
    padding-inline: 4px;
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-size: 0.92em;
    background: var(--colour-surface-soft);
    border-radius: 3px;
  }
</style>
