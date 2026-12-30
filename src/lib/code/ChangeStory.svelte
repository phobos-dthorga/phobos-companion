<script lang="ts">
  import { t } from "../i18n/runtime";
  import { openDialog } from "../navigation/navigation.svelte";
  import RichText from "../shell/RichText.svelte";
  import type { ChangeModel } from "./change";
  import { groupWords } from "./groupWords";
  import {
    entriesWritten,
    formatDay,
    insideRequest,
    insideWords,
    shortHash,
    writtenWords,
  } from "./presentation";
  import type { EntryCodeData } from "./types";

  /**
   * What a change says of itself, under its picture (0.239.0; before, a stack of lines over the code): the entry's own words and the
   * commit's, the entries written with it, and the commits a moved pin brought. Each scrolls by itself, so none pushes the others away.
   */
  let {
    code,
    model,
    rest,
    repository,
  }: {
    code: EntryCodeData;
    /** The change as its picture shows it, for each folder's sums in words. */
    model: ChangeModel;
    /** The entry's words past its bold opening, which is the window's title. */
    rest: string;
    repository: string;
  } = $props();

  const folders = $derived(groupWords(model));
</script>

<div class="story">
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <section tabindex="0" aria-labelledby="change-says">
    <h3 id="change-says">{t("code-says-title")}</h3>
    {#if rest}
      <p class="rest"><RichText text={rest} /></p>
    {/if}
    {#if code.commit}
      <p>
        <span class="muted"
          >{t("code-commit", {
            hash: shortHash(code.commit.hash),
            day: formatDay(code.commit.time),
          })}</span
        >
        <span class="subject">{code.commit.subject}</span>
      </p>
    {:else}
      <p class="attention">
        <span aria-hidden="true">◆</span>
        {t("code-uncommitted")}
      </p>
    {/if}
    {#if code.filesLeftOut > 0}
      <p class="attention">
        <span aria-hidden="true">◆</span>
        {t("code-left-out", { count: code.filesLeftOut })}
      </p>
    {/if}
  </section>

  {#if folders.length > 1}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <section tabindex="0" aria-labelledby="change-folders">
      <h3 id="change-folders">{t("code-folders-title")}</h3>
      <ul class="entries">
        {#each folders as folder, index (index)}
          <li>{folder.name}: {folder.facts}</li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if code.writtenWith.length > 0}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <section tabindex="0" aria-labelledby="change-with">
      <h3 id="change-with">
        {t("code-with-title", { count: code.writtenWith.length })}
      </h3>
      <p class="attention">
        <span aria-hidden="true">◆</span>
        {t("code-written-with", { count: code.writtenWith.length })}
      </p>
      <ul class="entries">
        {#each code.writtenWith as written, index (index)}
          <li><RichText text={writtenWords(written, 160)} /></li>
        {/each}
      </ul>
    </section>
  {/if}

  <!-- Inside a submodule whose pin moved (0.196.0; kit 1.280.0): its own commits, each opened like any other. -->
  {#each code.inside ?? [] as move (move.path)}
    {@const words = insideWords(move)}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <section
      tabindex="0"
      aria-label={t("code-inside-title", { path: move.path })}
    >
      <h3>{t("code-inside-title", { path: move.path })}</h3>
      {#if words}
        <p class="muted">
          {t(words, {
            count: move.commitsInAll,
            old: shortHash(move.old ?? ""),
            new: shortHash(move.new ?? ""),
          })}
        </p>
        <ul class="commits">
          {#each move.commits as commit (commit.hash)}
            {@const written = commit.changelogs.flatMap((log) => log.entries)}
            <li>
              <button
                type="button"
                class="commit"
                onclick={() =>
                  openDialog({
                    kind: "code",
                    request: insideRequest(repository, move, commit),
                  })}
              >
                <span class="subject">{commit.subject}</span>
                <span class="muted caption"
                  >{t("code-inside-facts", {
                    hash: shortHash(commit.hash),
                    day: formatDay(commit.time),
                    files: commit.files,
                    additions: commit.additions,
                    deletions: commit.deletions,
                    entries: entriesWritten(commit),
                  })}</span
                >
              </button>
              {#if written.length > 0}
                <ul class="entries">
                  {#each written as entry, index (index)}
                    <li><RichText text={writtenWords(entry)} /></li>
                  {/each}
                </ul>
              {/if}
            </li>
          {/each}
        </ul>
        {#if move.commits.length < move.commitsInAll}
          <p class="muted">
            {t("code-inside-more", {
              shown: move.commits.length,
              count: move.commitsInAll,
            })}
          </p>
        {/if}
      {:else}
        <p class="muted">
          {t("code-inside-none", {
            reason: move.reason ?? t("code-inside-unmoved"),
          })}
        </p>
      {/if}
    </section>
  {/each}
</div>

<style>
  .story {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
    grid-auto-rows: minmax(140px, 1fr);
    min-height: 0;
    overflow-y: auto;
    font-size: var(--type-small);
    border-top: 1px solid var(--colour-line);
  }
  section {
    min-width: 0;
    min-height: 0;
    padding: 12px 20px 14px;
    overflow-y: auto;
    overflow-wrap: anywhere;
    border-inline-end: 1px solid var(--colour-line);
    /* The line over a second row of cards; over the first it falls on the story's own. */
    box-shadow: 0 -1px 0 var(--colour-line);
  }
  section:last-child {
    border-inline-end: 0;
  }
  section:focus-visible {
    outline-offset: -3px;
  }
  h3 {
    margin: 0 0 6px;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: 600;
  }
  p {
    max-width: 80ch;
    margin: 0 0 6px;
  }
  .rest {
    font-size: var(--type-body);
  }
  .subject {
    font-weight: 600;
  }
  .attention {
    color: var(--colour-accent);
  }
  .caption {
    font-size: var(--type-caption);
  }
  .entries {
    max-width: 80ch;
    margin: 0 0 6px;
    padding-inline-start: 20px;
  }
  .entries li {
    margin-bottom: 3px;
  }
  .commits {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .commit {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    min-height: var(--control-min);
    margin-bottom: 4px;
    padding: 6px 12px;
    font: inherit;
    text-align: start;
    color: var(--colour-text);
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-inline-start: 4px solid var(--colour-accent);
    border-radius: 4px;
    cursor: pointer;
  }
  .commit:hover {
    background: var(--colour-surface-soft);
  }
  /* In a small window the cards stand one under another, each as long as what it says, and scroll with the picture over them. */
  @container window (max-width: 56.25rem) {
    .story {
      grid-auto-rows: auto;
      min-height: auto;
      overflow: visible;
    }
    section {
      overflow: visible;
    }
  }
</style>
