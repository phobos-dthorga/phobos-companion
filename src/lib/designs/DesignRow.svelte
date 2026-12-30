<script lang="ts">
  import { t } from "../i18n/runtime";
  import { formatIsoDate } from "../shell/dates";
  import { countStates, scalesOf, stateOf, type Found } from "./finding";
  import Marked from "./Marked.svelte";
  import { isFinished, once, sliceKey, totals } from "./presentation";
  import Scales from "./Scales.svelte";
  import SliceRow from "./SliceRow.svelte";
  import type { DesignsList, Slice } from "./types";

  /**
   * One design as a row that opens (0.234.0): its name, what it waits for in a few words, its tail of scales and how much is built.
   * Open, what is still to do comes first and its built slices wait in a fold; while something is searched for, only the slices found
   * show, with no folds between.
   */
  let {
    found,
    list,
    typed,
    asking,
    open,
    several,
    handing = $bindable(),
    ontoggle,
  }: {
    found: Found;
    list: DesignsList;
    typed: string;
    /** Something is searched for or filtered by: only the slices found are lit and shown. */
    asking: boolean;
    open: boolean;
    /** Designs come from more than one repository, so each row says which. */
    several: boolean;
    handing: string | null;
    ontoggle: () => void;
  } = $props();

  /** More records than this wait in a fold, or a big design's own slices start off the screen. */
  const RECORDS_SHOWN = 3;

  const repository = $derived(found.placed.repository);
  const project = $derived(found.placed.project);
  const counts = $derived(countStates(project.slices));
  const sums = $derived(totals(project));
  const scales = $derived(
    scalesOf(project.slices, asking ? new Set(found.slices) : null),
  );
  const at = (states: string[], slices: Slice[]) =>
    slices.filter((slice) => states.includes(stateOf(slice)));
  const todo = $derived(at(["needs", "ready", "waits"], found.slices));
  const done = $derived(at(["built", "seen"], found.slices));
  const sketches = $derived(at(["sketch"], found.slices));
  /** Dropped and merged slices are in a fold whatever is shown, so their names are never lost. */
  const gone = $derived(
    asking ? at(["gone"], found.slices) : at(["gone"], project.slices),
  );
  const records = $derived(once(project.records, String));
  const id = $derived(`design-${repository}-${project.id}`);
</script>

{#snippet paths()}
  <p class="small muted records">
    {#each records as record (record)}<code
        ><Marked text={record} {typed} /></code
      >{/each}
  </p>
{/snippet}

{#snippet slices(shown: Slice[])}
  <ul class="slices">
    {#each shown as slice (slice.id)}
      <SliceRow {slice} {repository} {list} {typed} bind:handing />
    {/each}
  </ul>
{/snippet}

<li class="design" class:open class:needs={counts.needs > 0}>
  <div class="head">
    <div class="words">
      <h3>
        <button
          type="button"
          data-design
          aria-expanded={open}
          aria-controls={id}
          onclick={ontoggle}><Marked text={project.title} {typed} /></button
        >
      </h3>
      <p class="small muted chips">
        <code><Marked text={project.id} {typed} /></code>
        {#if several}<span>{repository}</span>{/if}
        {#if asking}<span class="chip"
            >{t("designs-row-found", { count: found.slices.length })}</span
          >{:else}
          {#if counts.needs > 0}<span class="chip needs"
              >{t("designs-row-needs", { count: counts.needs })}</span
            >{/if}
          {#if counts.ready > 0}<span class="chip ready"
              >{t("designs-row-ready", { count: counts.ready })}</span
            >{/if}
          {#if counts.waits > 0}<span
              >{t("designs-row-waits", { count: counts.waits })}</span
            >{/if}
          {#if counts.sketch > 0}<span
              >{t("designs-row-sketches", { count: counts.sketch })}</span
            >{/if}
          {#if isFinished(project)}<span>{t("designs-row-finished")}</span>{/if}
        {/if}
      </p>
    </div>
    <div class="tail"><Scales {scales} columns={17} /></div>
    <p class="figure">
      {#if sums.slices > 0}
        <span class="number"
          >{t("designs-of", { built: sums.built, slices: sums.slices })}</span
        >
        <span class="small muted">{t("designs-of-built")}</span>
      {:else}
        <span class="small muted">{t("designs-none-firm")}</span>
      {/if}
    </p>
    <span class="turn" aria-hidden="true">▸</span>
  </div>

  {#if open}
    <div class="body" {id}>
      <p class="small muted">
        {t("designs-where", {
          repository,
          when: project.lastChanged
            ? formatIsoDate(project.lastChanged)
            : t("designs-not-committed"),
        })}
      </p>
      {#if records.length > RECORDS_SHOWN}
        <details class="small">
          <summary>{t("designs-records", { count: records.length })}</summary>
          {@render paths()}
        </details>
      {:else if records.length > 0}
        {@render paths()}
      {/if}
      {#if todo.length > 0}{@render slices(todo)}{/if}
      {#if done.length > 0}
        {#if asking || todo.length + sketches.length === 0}
          {@render slices(done)}
        {:else}
          <details>
            <summary>{t("designs-built-fold", { count: done.length })}</summary>
            {@render slices(done)}
          </details>
        {/if}
      {/if}
      {#if sketches.length > 0}
        <h4>{t("designs-sketches")}</h4>
        <ul class="sketches">
          {#each sketches as slice (slice.id)}
            <li id={`slice-${sliceKey(repository, slice)}`}>
              <code><Marked text={slice.id} {typed} /></code>
              <span
                ><Marked text={slice.name} {typed} />
                {#if slice.waitsFor.length > 0}<span class="small muted"
                    >({t("designs-sketch-waits", {
                      waits: slice.waitsFor.map((w) => w.words).join("; "),
                    })})</span
                  >{/if}</span
              >
            </li>
          {/each}
        </ul>
      {/if}
      {#if gone.length > 0}
        <details open={asking}>
          <summary>{t("designs-gone", { count: gone.length })}</summary>
          <ul class="sketches">
            {#each gone as slice (slice.id)}
              <li id={`slice-${sliceKey(repository, slice)}`}>
                <code><Marked text={slice.id} {typed} /></code>
                <span
                  ><Marked text={slice.name} {typed} />:
                  {slice.state === "dropped"
                    ? t("designs-dropped", { why: slice.why ?? "" })
                    : t("designs-merged", { into: slice.into ?? "" })}</span
                >
              </li>
            {/each}
          </ul>
        </details>
      {/if}
    </div>
  {/if}
</li>

<style>
  .design {
    border-top: 1px solid var(--colour-line);
    border-inline-start: 4px solid transparent;
  }
  .design.needs {
    border-inline-start-color: var(--colour-accent);
  }
  .head {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 298px 5.5rem 1.2rem;
    gap: 4px 18px;
    align-items: center;
    min-height: 68px;
    padding: 9px 12px;
  }
  .head:hover,
  .open > .head {
    background: var(--colour-surface-soft);
  }
  h3 {
    margin: 0;
  }
  h3 button {
    padding: 0;
    font: inherit;
    font-size: 1.0625rem;
    text-align: start;
    color: var(--colour-text);
    background: none;
    border: 0;
    cursor: pointer;
  }
  /* The whole row is the button, so there is nothing small to aim at. */
  h3 button::after {
    content: "";
    position: absolute;
    inset: 0;
  }
  h3 button:focus-visible {
    outline: none;
  }
  h3 button:focus-visible::after {
    outline: 3px solid var(--colour-accent);
    outline-offset: -3px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 12px;
    align-items: center;
    margin-top: 2px;
  }
  .chip {
    padding: 0 9px;
    font-weight: 600;
    color: var(--colour-text);
    border: 1px solid var(--colour-line);
    border-radius: 999px;
  }
  .chip.needs {
    color: var(--colour-accent);
    border-color: var(--colour-accent);
  }
  .chip.ready {
    border-color: var(--colour-band-2, var(--colour-observed));
  }
  .figure {
    display: flex;
    flex-direction: column;
    text-align: end;
    line-height: 1.25;
  }
  .number {
    font-size: 1.25rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .turn {
    color: var(--colour-text-muted);
    transition: rotate 160ms ease-out;
  }
  .open .turn {
    rotate: 90deg;
  }
  .body {
    padding: 10px 12px 18px;
    background: var(--colour-surface);
  }
  .records {
    display: flex;
    flex-wrap: wrap;
    gap: 0 14px;
  }
  .slices,
  .sketches {
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
  }
  .sketches li {
    display: grid;
    grid-template-columns: 5.5rem minmax(0, 1fr);
    gap: 10px;
    padding: 5px 10px;
  }
  h4 {
    margin: 16px 0 0;
    font-size: var(--type-body);
    font-weight: 600;
  }
  summary {
    width: fit-content;
    min-height: var(--control-min);
    padding: 11px 8px 0 0;
    font-weight: 600;
    cursor: pointer;
  }
  @container designs (max-width: 44rem) {
    .head {
      grid-template-columns: minmax(0, 1fr) 5.5rem 1.2rem;
    }
    .tail {
      grid-row: 2;
      grid-column: 1 / -1;
    }
  }
</style>
