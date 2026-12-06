<script lang="ts">
  import { t } from "../i18n/runtime";
  import OpenInEditor from "../editors/OpenInEditor.svelte";
  import { nameOf } from "../notes/notes";
  import AskSession from "../notes/AskSession.svelte";
  import RaiseQuestion from "../decisions/RaiseQuestion.svelte";
  import { questionId } from "../decisions/presentation";
  import {
    fileName,
    KIND_WORDS,
    namesOf,
    percent,
    placeOf,
  } from "./presentation";
  import type { Family } from "./types";

  /**
   * One family of repeated code: its kind in words, who it is and what one shared version would save; opened, every place it is
   * found and, for a drifted family, the lines that differ side by side, a column for each place.
   */
  let {
    family,
    game,
    repository,
  }: { family: Family; game: string; repository: string } = $props();

  let open = $state(false);
  const id = $derived(`codehealth-family-${family.shape}`);
</script>

<article class="family" class:drift={family.kind === "drift"} data-ask>
  <button
    type="button"
    class="head"
    data-family
    aria-expanded={open}
    aria-controls={id}
    onclick={() => (open = !open)}
  >
    <span class="kind">{t(KIND_WORDS[family.kind])}</span>
    <span class="names">{namesOf(family)}</span>
    <span class="facts small muted"
      >{t("codehealth-family-facts", {
        lines: family.lines,
        places: family.places,
        saving: family.saving,
        same: percent(family.same),
      })}</span
    >
  </button>
  {#if open}
    <div class="body" {id}>
      <ul class="members">
        {#each family.members as member (`${member.path}:${member.start}`)}
          <li>
            <span class="where">{placeOf(member)}</span>
            {#if member.in}<span class="small muted">{member.in}</span>{/if}
            <OpenInEditor
              place={{
                game,
                repository,
                file: member.path,
                line: member.start,
              }}
            />
          </li>
        {/each}
      </ul>
      {#if family.why}
        <p class="small">{t("codehealth-why", { why: family.why })}</p>
      {/if}
      {#if family.differences.length > 0}
        <p class="small muted">
          {t("codehealth-differences-how", {
            count: family.differences.length,
          })}
        </p>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (a table wider than the window scrolls sideways, so the keyboard must reach it) -->
        <div
          class="scroll"
          tabindex="0"
          role="region"
          aria-label={t("codehealth-differences-label", {
            names: namesOf(family),
          })}
        >
          <table>
            <thead>
              <tr>
                {#each family.members as member (`${member.path}:${member.start}`)}
                  <th scope="col">
                    <span class="where">{fileName(member.path)}</span>
                    <span class="small muted">{member.in}</span>
                  </th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each family.differences as difference, row (row)}
                <tr>
                  {#each difference as lines, column (column)}
                    <td>
                      {#if lines.length === 0}
                        <span class="small muted"
                          >{t("codehealth-difference-none")}</span
                        >
                      {:else}
                        {#each lines as line (line.line)}
                          <div class="line">
                            <span class="number">{line.line}</span>
                            <code>{line.text}</code>
                          </div>
                        {/each}
                      {/if}
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
      <p class="small muted">
        {t("codehealth-shape-key", { shape: family.shape })}
      </p>
      <AskSession
        about={t("codehealth-ask-family", { names: nameOf(namesOf(family)) })}
        question={t("codehealth-ask-family-question")}
        row
      />
      <RaiseQuestion
        {repository}
        id={questionId("family", family.shape)}
        question={t("raise-family-question", { names: namesOf(family) })}
        context={t("raise-family-context", {
          kind: t(KIND_WORDS[family.kind]),
          lines: family.lines,
          places: family.members.map(placeOf).join(", "),
          shape: family.shape,
        })}
      />
    </div>
  {/if}
</article>

<style>
  .family {
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    background: var(--colour-surface-raised);
    min-width: 0;
  }

  /* A drifted family says so in words; its edge and, from Medium, a little of the risk colour mark it as well. */
  .family.drift {
    border-inline-start: 4px solid var(--colour-risk);
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
    width: 100%;
    min-height: var(--control-min);
    padding: 8px 12px;
    font: inherit;
    color: var(--colour-text);
    text-align: start;
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  .kind {
    font-weight: 700;
  }

  .drift .kind {
    color: var(--colour-risk);
  }

  .names {
    flex: 1 1 20ch;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0 12px 12px;
  }

  .body p {
    margin: 0;
  }

  .members {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .members li {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
  }

  .where,
  code {
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    overflow-wrap: anywhere;
  }

  .scroll {
    max-width: 100%;
    overflow-x: auto;
  }

  table {
    border-collapse: collapse;
    font-size: var(--type-small);
  }

  th,
  td {
    min-width: 24ch;
    max-width: 60ch;
    padding: 6px 8px;
    border-top: 1px solid var(--colour-line);
    border-inline-start: 1px solid var(--colour-line);
    text-align: start;
    vertical-align: top;
  }

  th {
    display: table-cell;
  }

  th .where,
  th .small {
    display: block;
  }

  .line {
    display: flex;
    gap: 8px;
  }

  .number {
    flex: none;
    min-width: 4ch;
    text-align: end;
    color: var(--colour-text-muted);
    font-variant-numeric: tabular-nums;
  }

  code {
    white-space: pre-wrap;
    color: var(--colour-text);
  }
</style>
