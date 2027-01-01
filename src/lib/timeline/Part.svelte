<script lang="ts">
  import { sections, versionWords } from "../changelog/presentation";
  import { t } from "../i18n/runtime";
  import RichText from "../shell/RichText.svelte";
  import Crash from "./Crash.svelte";
  import Mark from "./Mark.svelte";
  import { readStood, showCode } from "./opens";
  import {
    canReadAsItStood,
    canShowCode,
    dayWords,
    laneOf,
    timeWords,
    unlisted,
    type DayPart,
  } from "./presentation";
  import type { Fact } from "./types";
  import {
    aboutWords,
    batchWords,
    kindWords,
    settingWords,
    settingsHead,
  } from "./words";

  /**
   * One part of a day (0.242.0): a product's facts under its name, or what several shared. A long one shows its newest rows and a
   * button that says how many more there are. What only kept things safe or quick is drawn quieter.
   */
  let {
    part,
    day,
    title,
    colour,
    most,
    manyRepositories,
    focused,
  }: {
    part: DayPart;
    day: string;
    title: string;
    /** Its river's colour on the chart; none for what is no product's. */
    colour: string | null;
    /** How many rows it shows before it is opened. */
    most: number;
    manyRepositories: boolean;
    /** Its day was asked for: by a link, Back or a mark on the chart. */
    focused: boolean;
  } = $props();

  let open = $state(false);
  // A day gone to shows all it holds: what was followed there may be far down.
  $effect.pre(() => {
    if (focused) open = true;
  });
  /** One more is shown rather than hidden behind a button of its own. */
  const cut = $derived(part.rows.length > most + 1);
  const shown = $derived(cut && !open ? part.rows.slice(0, most) : part.rows);
  /** One commit may add dozens of settings: a row lists the first few until it is opened. */
  const SETTINGS = 6;
  /** The commits whose settings are shown whole. */
  let settingsOpen = $state<string[]>([]);
  const firstBatch = $derived(
    part.rows.findIndex(
      (row) => row.kind === "batch" && row.facts.some(canReadAsItStood),
    ),
  );
  const quiet = $derived(part.kind === "background");

  /** When a fact happened, where, and in which repository when the game has several. */
  function whenWords(fact: Fact): string {
    const parts = [timeWords(fact.time)];
    if (fact.source === "log") parts.push(t("timeline-from-pc"));
    if (manyRepositories && fact.repository) parts.push(fact.repository);
    return parts.join(" · ");
  }
</script>

{#snippet code(fact: Fact)}
  <button
    type="button"
    class="quiet-action"
    aria-label={t("timeline-show-code-for", { subject: fact.subject ?? "" })}
    title={fact.subject}
    onclick={() => showCode(fact)}>{t("code-show")}</button
  >
{/snippet}

<section
  class="part"
  class:quiet
  class:named={colour !== null}
  style:--river={colour}
>
  <h4>{title}</h4>
  <ol class="facts">
    {#each shown as row, index (index)}
      {#if row.kind === "settings"}
        {@const first = row.facts[0]!}
        {@const long = row.facts.length > SETTINGS + 1}
        {@const whole = !long || settingsOpen.includes(row.commit)}
        <li class="fact">
          <Mark kind={first.kind} />
          <div class="fact-body">
            <div class="fact-top">
              <p class="fact-head">
                {#if laneOf(first) && laneOf(first) !== part.key}<strong
                    >{laneOf(first)}</strong
                  >{/if}
                <strong>{settingsHead(row.facts)}</strong>
                <span class="muted small">{whenWords(first)}</span>
              </p>
              {#if canShowCode(first)}
                <div class="fact-actions">{@render code(first)}</div>
              {/if}
            </div>
            {#if first.subject}
              <p class="small about-line"><RichText text={first.subject} /></p>
            {/if}
            <ul class="settings small">
              {#each whole ? row.facts : row.facts.slice(0, SETTINGS) as fact, settingIndex (settingIndex)}
                <li>
                  <Mark kind={fact.kind} small />
                  <span>
                    {settingWords(fact)}
                    {#if fact.label && fact.key}<code class="key"
                        >{fact.key}</code
                      >{/if}
                  </span>
                </li>
              {/each}
            </ul>
            {#if long}
              <button
                type="button"
                class="quiet-action"
                aria-expanded={whole}
                onclick={() =>
                  (settingsOpen = whole
                    ? settingsOpen.filter((one) => one !== row.commit)
                    : [...settingsOpen, row.commit])}
                >{whole
                  ? t("timeline-settings-fewer")
                  : t("timeline-settings-more", {
                      count: row.facts.length - SETTINGS,
                    })}</button
              >
            {/if}
          </div>
        </li>
      {:else if row.kind === "batch"}
        <li class="fact">
          <Mark kind={row.factKind} small={quiet} />
          <div class="fact-body">
            <p class="fact-head">
              <strong>{batchWords(row.factKind, row.facts.length)}</strong>
              <span class="muted small">{whenWords(row.facts[0]!)}</span>
            </p>
            {#if index === firstBatch}
              <p class="muted small">{t("timeline-batch-hint")}</p>
            {/if}
            <div class="chips">
              {#each row.facts as fact, chipIndex (chipIndex)}
                {#if canReadAsItStood(fact)}
                  <button
                    type="button"
                    class="chip"
                    aria-label={t("timeline-chip-stood-for", {
                      chip: [laneOf(fact), versionWords(fact.version)]
                        .filter(Boolean)
                        .join(" "),
                      day: dayWords(day),
                    })}
                    onclick={() => readStood(fact)}
                  >
                    {laneOf(fact)}
                    {#if fact.version}<span class="version"
                        >{versionWords(fact.version)}</span
                      >{/if}
                  </button>
                {:else}
                  <span class="chip">
                    {laneOf(fact)}
                    {#if fact.version}<span class="version"
                        >{versionWords(fact.version)}</span
                      >{/if}
                  </span>
                {/if}
              {/each}
            </div>
          </div>
        </li>
      {:else}
        {@const fact = row.fact}
        <li class="fact">
          <Mark kind={fact.kind} small={quiet} />
          <div class="fact-body">
            <div class="fact-top">
              <p class="fact-head">
                {#if laneOf(fact) && (part.kind !== "product" || laneOf(fact) !== part.key)}<strong
                    >{laneOf(fact)}</strong
                  >{/if}
                {#if fact.version}<strong class="version"
                    >{versionWords(fact.version)}</strong
                  >{/if}
                <span>{kindWords(fact)}</span>
                <span class="muted small">{whenWords(fact)}</span>
              </p>
              {#if canReadAsItStood(fact) || canShowCode(fact)}
                <div class="fact-actions">
                  {#if canReadAsItStood(fact)}
                    <button
                      type="button"
                      class="quiet-action"
                      aria-label={t("timeline-read-stood-for", {
                        product: laneOf(fact) ?? "",
                        day: dayWords(day),
                      })}
                      onclick={() => readStood(fact)}
                      >{t("timeline-read-stood")}</button
                    >
                  {/if}
                  {#if canShowCode(fact)}{@render code(fact)}{/if}
                </div>
              {/if}
            </div>
            {#if fact.summary || fact.subject}
              <p class="small about-line">
                <RichText text={aboutWords(fact)} />
              </p>
            {/if}
            {#key fact.crash}{#if fact.crash}<Crash {fact} />{/if}{/key}
            {#if fact.kind === "went-back" && fact.fromVersion}
              <p class="muted small">
                {t("timeline-went-back-from", { version: fact.fromVersion })}
              </p>
            {/if}
            {#if fact.entries && fact.entries.length > 0}
              <div class="sections">
                {#each sections(fact.entries) as section, sectionIndex (sectionIndex)}
                  <span class="section-name">{section.section}</span>
                  <ul class="entries">
                    {#each section.entries as entry, entryIndex (entryIndex)}
                      <li>
                        <RichText text={entry.lead} />
                        {#if entry.was && entry.now}
                          <details>
                            <summary>{t("timeline-show-rewording")}</summary>
                            <p class="small">
                              <span class="muted">{t("timeline-was")}</span>
                              <RichText text={entry.was} />
                            </p>
                            <p class="small">
                              <span class="muted">{t("timeline-now")}</span>
                              <RichText text={entry.now} />
                            </p>
                          </details>
                        {/if}
                      </li>
                    {/each}
                  </ul>
                {/each}
              </div>
              {#if unlisted(fact) > 0}
                <p class="muted small">
                  {t("timeline-unlisted", { count: unlisted(fact) })}
                </p>
              {/if}
            {/if}
          </div>
        </li>
      {/if}
    {/each}
  </ol>
  {#if cut}
    <button
      type="button"
      class="quiet-action more"
      aria-expanded={open}
      onclick={() => (open = !open)}
      >{open
        ? t("timeline-part-fewer", { part: title })
        : t("timeline-part-more", {
            count: part.rows.length - most,
            part: title,
          })}</button
    >
  {/if}
</section>

<style>
  .part {
    container-type: inline-size;
    padding: 10px 0 14px;
    border-top: 1px solid
      color-mix(in oklab, var(--colour-line), transparent 45%);
  }
  h4 {
    display: flex;
    gap: 10px;
    align-items: center;
    margin: 0 0 4px;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: 600;
  }
  /* A name's own colour, as its river has on the chart. */
  .named h4::before {
    content: "";
    flex: none;
    width: 1.5rem;
    height: 6px;
    background: var(--river);
    border-radius: 3px;
  }
  .facts {
    column-gap: 32px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  /* A part with the whole width to itself lays its facts in columns, read down each: rows would leave a hole beside a long one. */
  @container (min-width: 65rem) {
    .facts {
      columns: 2;
    }
  }
  @container (min-width: 106rem) {
    .facts {
      columns: 3;
    }
  }
  .fact {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    min-width: 0;
    padding: 4px 0 6px;
    break-inside: avoid;
  }
  .fact > :global(.mark) {
    margin-top: 4px;
  }
  .fact-body {
    flex: 1;
    min-width: 0;
  }
  .fact-body p {
    margin: 0 0 4px;
  }
  .fact-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0 12px;
  }
  .fact-top .fact-head {
    flex: 1 1 15rem;
    margin: 0;
  }
  /* Its words run on as a sentence does: a version, what happened, when. */
  .fact-head {
    align-content: center;
    min-height: var(--control-min);
    line-height: 1.6;
  }
  .fact-head > * {
    display: inline-block;
    margin-inline-end: 7px;
  }
  .version {
    padding: 0 8px;
    font-size: var(--type-small);
    border: 1px solid
      color-mix(
        in oklab,
        var(--river, var(--colour-line)),
        var(--colour-line) 40%
      );
    border-radius: 999px;
    font-variant-numeric: tabular-nums;
  }
  .about-line {
    max-width: 90ch;
  }
  .sections {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 2px 14px;
    margin: 2px 0 4px;
  }
  .section-name {
    padding-top: 2px;
    font-size: var(--type-caption);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--colour-text-muted);
  }
  @container (max-width: 24rem) {
    .sections {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .entries {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding-inline-start: 18px;
    font-size: var(--type-small);
  }
  .settings {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .settings li {
    display: flex;
    gap: 8px;
    align-items: flex-start;
  }
  .settings li > span {
    min-width: 0;
  }
  .key {
    margin-inline-start: 6px;
    color: var(--colour-text-muted);
    overflow-wrap: anywhere;
  }
  .settings + .quiet-action {
    margin-top: 6px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: var(--control-min);
    padding-inline: 12px;
    font: inherit;
    font-size: var(--type-small);
    color: var(--colour-text);
    background: var(--colour-surface-soft);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }
  button.chip {
    cursor: pointer;
    border-color: var(--colour-accent);
  }
  .fact-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  /* A row has up to two buttons, and a day may have forty rows: they are as tall as any other, and quieter. */
  .quiet-action {
    min-height: var(--control-min);
    padding-inline: 12px;
    font: inherit;
    font-size: var(--type-small);
    color: var(--colour-text);
    background: none;
    border: 1px solid color-mix(in oklab, var(--colour-line), transparent 30%);
    border-radius: 4px;
    cursor: pointer;
  }
  .quiet-action:hover,
  button.chip:hover {
    border-color: var(--colour-accent);
    background: var(--colour-surface-soft);
  }
  .more {
    margin-top: 8px;
    border-color: var(--colour-accent);
  }
  details summary {
    min-height: var(--control-min);
    display: flex;
    align-items: center;
    cursor: pointer;
  }
  .quiet h4 {
    font-family: inherit;
    font-size: var(--type-small);
    color: var(--colour-text-muted);
  }
  .quiet .fact {
    padding-block: 0;
  }
  .quiet .fact-head {
    min-height: 1.9rem;
    font-size: var(--type-small);
    color: var(--colour-text-muted);
  }
</style>
