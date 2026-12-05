<script lang="ts">
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import FilterBox from "../shell/FilterBox.svelte";
  import KeptNote from "../shell/KeptNote.svelte";
  import Pager from "../shell/Pager.svelte";
  import { pageOf } from "../shell/paging";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import type { ProgressState } from "../shell/progress";
  import { keyWords } from "../shortcuts/keys";
  import { keyFor } from "../shortcuts/state.svelte";
  import FamilyCard from "./FamilyCard.svelte";
  import { chosen, foldersOf, namesOf, ranked } from "./presentation";
  import type { Held, RepeatsData } from "./types";

  /**
   * The repeats tab: blocks of code repeated across the repository's files, as families ranked by the lines one shared version
   * would save, drifted families first and marked. Drifted only, a folder, and words typed narrow the list; families the
   * repository left on purpose are listed apart, with why. Only reads.
   */
  let {
    reading,
    busy,
    progress,
    game,
    repository,
    driftedOnly = $bindable(false),
    onretry,
  }: {
    reading: Held<RepeatsData>;
    busy: boolean;
    progress: ProgressState;
    game: string;
    repository: string;
    driftedOnly?: boolean;
    onretry: () => void;
  } = $props();

  const PAGE_SIZE = 25;

  let folder = $state("");
  let filter = $state("");
  let page = $state(1);
  let showAccepted = $state(false);

  const data = $derived(reading.state === "ready" ? reading.data : null);
  const families = $derived(data ? ranked(data.shown ?? []) : []);
  const folders = $derived(foldersOf(families));
  const listed = $derived(chosen(families, { driftedOnly, folder, filter }));
  const paged = $derived(pageOf(listed, page, PAGE_SIZE));
  const driftedKey = $derived(keyFor("codehealth.drifted"));

  // A new choice starts the list again from its first page.
  $effect(() => {
    void driftedOnly;
    void folder;
    void filter;
    page = 1;
  });
</script>

{#if reading.state === "reading"}
  <ProgressBar {progress} fallback={t("codehealth-repeats-reading")} />
  <Placeholder shape="rows" rows={6} />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} {onretry} />
{:else if data}
  {#if reading.keptAt && busy}
    <KeptNote
      at={reading.keptAt}
      {progress}
      fallback={t("codehealth-repeats-reading")}
    />
  {:else if busy}
    <ProgressBar {progress} fallback={t("codehealth-repeats-reading")} />
  {/if}
  {#if reading.again}
    <p class="small muted">{t("codehealth-again-failed")}</p>
    <FailurePanel failure={reading.again} {onretry} />
  {/if}

  {#if data.error}
    <section class="panel" aria-labelledby="codehealth-repeats-broken">
      <h2 id="codehealth-repeats-broken">
        {t("codehealth-repeats-broken-title")}
      </h2>
      <p class="code-text">{data.error}</p>
      <p class="small">{t("codehealth-repeats-broken-how")}</p>
    </section>
  {:else if data.files === 0}
    <p class="lead">{t("codehealth-repeats-no-code", { repository })}</p>
  {:else}
    <p class="summary">
      {t("codehealth-repeats-summary", {
        families: data.families,
        files: data.files,
        lines: data.lines,
        drifted: data.drifted,
        saving: data.saving,
      })}
    </p>
    <p class="small muted">{t("codehealth-repeats-how")}</p>
    {#if data.faint > 0}
      <p class="small muted">
        {t("codehealth-repeats-faint", { count: data.faint })}
      </p>
    {/if}

    {#if families.length === 0}
      <p class="good">{t("codehealth-repeats-none")}</p>
    {:else}
      <div class="controls">
        <button
          type="button"
          class="toggle"
          aria-pressed={driftedOnly}
          onclick={() => (driftedOnly = !driftedOnly)}
        >
          {t("codehealth-drifted-only", { count: data.drifted })}
          {#if driftedKey}<kbd aria-hidden="true">{keyWords(driftedKey)}</kbd
            >{/if}
        </button>
        {#if folders.length > 1}
          <label class="folder">
            <span>{t("codehealth-folder-label")}</span>
            <select bind:value={folder}>
              <option value="">{t("codehealth-folder-every")}</option>
              {#each folders as choice (choice.folder)}
                <option value={choice.folder}
                  >{t("codehealth-folder-option", {
                    folder: choice.folder || t("codehealth-folder-top"),
                    count: choice.families,
                  })}</option
                >
              {/each}
            </select>
          </label>
        {/if}
        <FilterBox
          bind:value={filter}
          label={t("codehealth-filter")}
          shown={listed.length}
          total={families.length}
        />
      </div>

      {#if listed.length === 0}
        <p>{t("codehealth-repeats-none-chosen")}</p>
      {:else}
        <ol class="families" aria-label={t("codehealth-families-label")}>
          {#each paged.items as family (family.shape)}
            <li><FamilyCard {family} {game} {repository} /></li>
          {/each}
        </ol>
        <Pager
          page={paged.page}
          pages={paged.pages}
          first={paged.first}
          last={paged.last}
          total={paged.total}
          label={t("codehealth-families-label")}
          plain
          onchange={(next) => (page = next)}
        />
      {/if}
    {/if}

    {#if data.acceptedFamilies.length > 0}
      <section class="panel" aria-labelledby="codehealth-accepted-title">
        <h2 id="codehealth-accepted-title">
          {t("codehealth-accepted-title", { count: data.accepted })}
        </h2>
        <button
          type="button"
          class="action"
          aria-expanded={showAccepted}
          onclick={() => (showAccepted = !showAccepted)}
          >{showAccepted
            ? t("codehealth-accepted-hide")
            : t("codehealth-accepted-show")}</button
        >
        {#if showAccepted}
          <ul class="accepted">
            {#each data.acceptedFamilies as family (family.shape)}
              <li>
                <span>{namesOf(family)}</span>
                <span class="small muted"
                  >{t("codehealth-why", { why: family.why ?? "" })}</span
                >
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {/if}

    {#if data.stale.length > 0}
      <section class="panel" aria-labelledby="codehealth-accepted-stale">
        <h2 id="codehealth-accepted-stale">
          {t("codehealth-accepted-stale-title", { count: data.stale.length })}
        </h2>
        <ul class="accepted">
          {#each data.stale as entry, index (index)}
            <li>
              <span class="code-text"
                >{entry.shape ?? (entry.files ?? []).join(", ")}</span
              >
              <span class="small muted"
                >{t("codehealth-why", { why: entry.why })}</span
              >
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  {/if}
{/if}

<style>
  .summary {
    margin: 0 0 6px;
  }

  .good {
    margin-block: 12px;
    color: var(--colour-success);
    font-weight: 600;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin-block: 12px;
  }

  .controls kbd {
    margin-inline-start: 6px;
  }

  .folder {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  select {
    min-height: var(--control-min);
    max-width: 100%;
    padding-inline: 8px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-surface-soft);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .families {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0 0 12px;
    padding: 0;
    list-style: none;
  }

  .panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-block: 16px;
    padding: 16px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    min-width: 0;
  }

  .panel h2 {
    margin: 0;
    font-size: 1.25rem;
  }

  .panel > .action {
    align-self: flex-start;
  }

  .accepted {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .accepted li {
    display: flex;
    flex-direction: column;
    gap: 2px;
    overflow-wrap: anywhere;
  }

  .code-text {
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    overflow-wrap: anywhere;
  }
</style>
