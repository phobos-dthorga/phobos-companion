<script lang="ts">
  import { keptChanges } from "./desktopClient";
  import KeptNote from "../shell/KeptNote.svelte";
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import { matchesFilter } from "../shell/filter";
  import FilterBox from "../shell/FilterBox.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { go } from "../navigation/navigation.svelte";
  import { readTestLists } from "../tests/desktopClient";
  import { waitingOn } from "../tests/links";
  import type { TestList } from "../tests/types";
  import { openDialog } from "../navigation/navigation.svelte";
  import { onMount, tick, untrack } from "svelte";
  import { lineOf, loadLines } from "../known/known.svelte";
  import StatementLine from "../known/StatementLine.svelte";
  import type { Thing } from "../known/types";
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import AskSession from "../notes/AskSession.svelte";
  import GuideLink from "../guide/GuideLink.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import { readChanges } from "./desktopClient";
  import {
    codeLabel,
    releasedCount,
    sections,
    UNRELEASED,
    versionWords,
  } from "../changelog/presentation";
  import Clutch from "./Clutch.svelte";
  import { drawEgg } from "./clutchEgg";
  import ClutchEgg from "./ClutchEgg.svelte";
  import { COLOURS, looksOf } from "./clutchLooks";
  import ClutchMark from "./ClutchMark.svelte";
  import RichText from "../shell/RichText.svelte";
  import RepositoryCommits from "./RepositoryCommits.svelte";
  import LargePicture from "../shell/LargePicture.svelte";
  import Pager from "../shell/Pager.svelte";
  import { pageFrom, pageHolding, pageOf } from "../shell/paging";
  import { commitRuns } from "../shell/inline";
  import AskAi from "../ai/AskAi.svelte";
  import { prepareVersion } from "../ai/desktopClient";
  import { ai, loadAi } from "../ai/state.svelte";
  import type {
    ChangelogEntry,
    ChangelogList,
    ChangelogVersion,
    ChangesReading,
    EntryRequest,
  } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { here, setFocus, readsAgain, quietly, lockWhile } = thisPage();

  /**
   * What each of a game's repositories' changelogs say changed lately, with the code behind any entry a press away. It reads
   * changelogs and git only, so it works the same for every game on the owner's list.
   */
  let { game }: { game: GameHome } = $props();

  type Choice = { repository: string; log: ChangelogList };

  let reading = $state<ChangesReading>({ state: "reading" });
  /** When what is on screen was read, while it is the last answer kept and a fresh one is read (0.213.0). */
  let keptAt = $state<KeptMark | null>(null);
  lockWhile(() => keptAt !== null);
  let progress = $state(started());
  /** The chosen changelog is part of the place, so Back returns to it and an address names it. */
  const chosenKey = $derived(
    here().focus.repository && here().focus.changelog
      ? `${here().focus.repository}/${here().focus.changelog}`
      : null,
  );

  const choices = $derived<Choice[]>(
    reading.state === "ready"
      ? reading.repositories.flatMap((r) =>
          r.changelogs.map((log) => ({ repository: r.repository, log })),
        )
      : [],
  );
  /** A link may name the product instead of its changelog (the Home page's "not yet released"). */
  const chosenProduct = $derived(
    here().focus.repository && here().focus.product
      ? choices.find(
          (c) =>
            c.repository === here().focus.repository &&
            c.log.product === here().focus.product,
        )
      : undefined,
  );
  const chosen = $derived(
    choices.find((c) => keyOf(c) === chosenKey) ??
      chosenProduct ??
      choices[0] ??
      null,
  );

  /** Repositories with no changelog (0.53.0): their commits are listed instead, a press away. */
  const bare = $derived(
    reading.state === "ready"
      ? reading.repositories
          .filter((r) => r.changelogs.length === 0)
          .map((r) => r.repository)
      : [],
  );
  /** The repository whose commits are shown: the one the place names, or the only kind there is. */
  const commitsOf = $derived(
    bare.find((r) => r === here().focus.commits) ??
      (choices.length === 0 ? (bare[0] ?? null) : null),
  );

  /** Versions a page: the newest six first; the page is part of the place, so Back returns to it. */
  const VERSIONS_PER_PAGE = 6;
  /** Ctrl + F's filter (0.110.0): versions whose number, heading or any entry holds every word. */
  let filterText = $state("");
  const fitting = $derived(
    (chosen?.log.versions ?? []).filter((v) =>
      matchesFilter(
        [v.version, v.heading, v.summary, ...v.entries.map((e) => e.text)],
        filterText,
      ),
    ),
  );
  /** The version the place names (0.253.0), whose page shows unless the place names a page too. */
  const named = $derived(here().focus.version || null);
  const namedAt = $derived(
    named ? fitting.findIndex((v) => v.version === named) : -1,
  );
  const paged = $derived(
    pageOf(
      fitting,
      here().focus.page || namedAt < 0
        ? pageFrom(here().focus.page)
        : pageHolding(namedAt, VERSIONS_PER_PAGE),
      VERSIONS_PER_PAGE,
    ),
  );

  /** A page turn is a step, so Back turns back. */
  function turn(page: number) {
    go({ ...here(), focus: { ...here().focus, page: String(page) } });
  }

  /** Every section the chosen changelog uses has one look, so it keeps it from page to page (0.241.0). */
  const looks = $derived(
    looksOf(
      (chosen?.log.versions ?? []).flatMap((v) =>
        v.entries.map((e) => e.section),
      ),
    ),
  );
  const pageAt = (page: number) =>
    page < 1 || page > paged.pages
      ? []
      : pageOf(fitting, page, VERSIONS_PER_PAGE).items.map(asEgg);

  function asEgg(version: ChangelogVersion) {
    return {
      version: version.version,
      sections: version.entries.map((e) => e.section),
      waiting: chosen
        ? waitingOn(testLists, chosen.log.product, version.version).length
        : 0,
      hatching: version.version === UNRELEASED,
    };
  }

  /** A section this short is never parted from its heading by the end of a column. */
  const SHORT = 4;

  const uid = $props.id();
  const headingId = (index: number) => `${uid}-version-${index}`;

  /** From an egg to its version's own panel: the keyboard goes to its heading. */
  async function jump(index: number) {
    await tick();
    const heading = document.getElementById(headingId(index));
    heading?.scrollIntoView({ block: "start" });
    heading?.focus({ preventScroll: true });
  }

  const versionThing = (version: string): Thing | null =>
    chosen && {
      kind: "versions",
      repository: chosen.repository,
      changelog: chosen.log.changelog,
      version,
    };

  /** Whether the panel tells of this version now. */
  const isNamed = (version: string) =>
    named === version &&
    !!chosen &&
    here().focus.changelog === chosen.log.changelog;

  /** The version last gone to, so a fresh answer never moves the page again; one pressed here is on screen already. */
  let goneTo: string | null = null;
  function aboutVersion(version: string) {
    if (!chosen) return;
    const { repository, log } = chosen;
    goneTo = `${repository}/${log.changelog}/${version}`;
    setFocus({ repository, changelog: log.changelog, version });
  }

  // A version a link names is gone to once the changelogs are read. A link may name its product: the panel needs the changelog.
  $effect(() => {
    const version = named;
    if (!version) goneTo = null;
    if (!version || reading.state !== "ready") return;
    untrack(() => {
      if (!chosen) return;
      const { repository, log } = chosen;
      if (!here().focus.changelog && chosen === chosenProduct)
        setFocus({ repository, changelog: log.changelog });
      const key = `${repository}/${log.changelog}/${version}`;
      const index = paged.items.findIndex((v) => v.version === version);
      if (goneTo === key || index < 0) return;
      goneTo = key;
      void jump(index);
    });
  });

  // Each version's one line (0.253.0, docs/joined-statements.md), read behind the page.
  const linesFrom = $derived(chosen?.repository ?? null);
  $effect(() => {
    if (linesFrom) void loadLines(game.id, "versions", linesFrom);
  });

  function keyOf(choice: Choice) {
    return `${choice.repository}/${choice.log.changelog}`;
  }

  async function load(fresh = false) {
    // Read again on coming back (0.210.0), what is on screen stays until the answer is in.
    if (!quietly()) reading = { state: "reading" };
    progress = started();
    const kept = quietly() ? null : keptChanges(game.id);
    const old = kept && (await toShowAtOnce(kept));
    if (old) {
      reading = old.reading;
      keptAt = old;
    }
    reading = await readChanges(
      game.id,
      (message) => {
        progress = heard(progress, message);
      },
      fresh,
    );
    keptAt = null;
  }

  function show(choice: Choice, entry: ChangelogEntry) {
    viewCode({
      repository: choice.repository,
      changelog: choice.log.changelog,
      product: choice.log.product,
      entry,
    });
  }

  function viewCode(request: EntryRequest) {
    openDialog({ kind: "code", request });
  }

  /** The game's test lists, for the rows still waiting on each version (cross-links L3); empty until read, or with none. */
  let testLists = $state<TestList[]>([]);

  function openRow(repository: string, row: string) {
    go({
      page: "tests",
      game: game.id,
      focus: { repository, row },
      dialog: null,
    });
  }

  async function loadLists() {
    const read = await readTestLists(game.id);
    if (read.state === "ready") testLists = read.lists;
  }

  onMount(() => {
    void load();
    // Summarise this version shows only once an AI service and its model are ready (0.72.0, Settings → AI).
    void loadAi();
    void loadLists();
  });
  readsAgain(["repositories"], () => {
    if (linesFrom) void loadLines(game.id, "versions", linesFrom, true);
    return Promise.all([load(), loadLists()]);
  });
</script>

<div class="eyebrow accent">{t("changes-kicker")}</div>
<h1>{t("changes-title", { game: game.name })}</h1>
<p class="lead">{t("changes-lead")}</p>

{#if keptAt}
  <KeptNote kept={keptAt} {progress} fallback={t("changes-reading")} />
{/if}
{#if reading.state === "reading"}
  <ProgressBar {progress} fallback={t("changes-reading")} />
  <Placeholder shape="rows" rows={6} />
{:else if reading.state === "browser"}
  <p class="muted">{t("changes-browser")}</p>
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else if choices.length === 0 && bare.length === 0}
  <p class="lead">{t("changes-none", { game: game.name })}</p>
  <GuideLink entry="task-repository-ready" words={t("guide-ready-link")} />
{:else if commitsOf}
  {@render toggles()}
  <RepositoryCommits
    game={game.id}
    repository={commitsOf}
    page={pageFrom(here().focus.page)}
    onturn={turn}
  />
{:else if chosen}
  {@render toggles()}
  <div class="tools">
    <FilterBox
      bind:value={filterText}
      label={t("changes-filter")}
      shown={fitting.length}
      total={chosen.log.versions.length}
    />
    <p class="muted where">
      {t("changes-where", {
        repository: chosen.repository,
        path: chosen.log.changelog,
      })}
      <button type="button" class="action" onclick={() => load(true)}>
        {t("changes-read-again")}
      </button>
    </p>
  </div>

  <LargePicture page="changes" name={t("large-picture-changes")}>
    <Clutch
      versions={pageAt(paged.page)}
      older={pageAt(paged.page + 1)}
      newer={pageAt(paged.page - 1)}
      {looks}
      none={t(
        chosen.log.versions.length > 0
          ? "changes-clutch-none-fit"
          : "changes-clutch-none",
      )}
      onpick={(index) => void jump(index)}
      onturn={(way) => turn(paged.page + (way === "older" ? 1 : -1))}
    />
  </LargePicture>
  {@render pager()}
  {#each paged.items as version, index (version.version)}
    {@const runs = commitRuns(version.entries)}
    {@const waiting = waitingOn(testLists, chosen.log.product, version.version)}
    {@const thing = versionThing(version.version)}
    <section class="panel" aria-label={version.version} data-ask>
      <div class="version">
        <header class="about">
          <div class="title">
            {@render egg(version, index)}
            <h2 id={headingId(index)} tabindex="-1">
              <span class="number">{versionWords(version.version)}</span>
              {#if version.heading}
                <span class="muted heading-rest">{version.heading}</span>
              {/if}
            </h2>
          </div>
          {#if thing}
            <StatementLine
              line={lineOf(game.id, thing)}
              name={`${chosen.log.product} ${versionWords(version.version)}`}
              current={isNamed(version.version)}
              onabout={() => aboutVersion(version.version)}
            />
          {/if}
          {#if version.summary}
            <p class="summary">
              <RichText text={version.summary} />
            </p>
          {/if}
          {#if version.entries.length > 0}
            <div class="asks">
              {#if runs.length === 1}
                <button
                  type="button"
                  class="action main"
                  aria-label={t("code-show-version-for", {
                    version: versionWords(version.version),
                  })}
                  onclick={() => show(chosen, runs[0][0])}
                >
                  {t("code-show-version")}
                </button>
              {/if}
              {#if ai.status?.ready}
                <AskAi
                  key={`version-${version.version}`}
                  button={t("summarise-button")}
                  prepare={() =>
                    prepareVersion(
                      game.id,
                      chosen.repository,
                      chosen.log.changelog,
                      version.version,
                    )}
                />
              {/if}
              <AskSession
                about={t("changes-ask", {
                  product: chosen.log.product,
                  version: versionWords(version.version),
                })}
                question={t("changes-ask-question")}
              />
            </div>
          {/if}
        </header>
        <div class="told-in">
          {#if version.entries.length === 0}
            <p class="muted">{t("changes-no-entries")}</p>
          {:else if runs.length === 1}
            <div class="columns">{@render entriesOf(version.entries)}</div>
          {:else}
            <p class="muted small">
              {t("changes-several-commits", { count: runs.length })}
            </p>
            <div class="columns">
              {#each runs as run, runIndex (runIndex)}
                <div class="run">
                  {@render entriesOf(run)}
                  <button
                    type="button"
                    class="action run-button"
                    aria-label={codeLabel(run)}
                    onclick={() => show(chosen, run[0])}
                  >
                    {run.length > 1
                      ? t("code-show-run", { count: run.length })
                      : t("code-show")}
                  </button>
                </div>
              {/each}
            </div>
          {/if}
        </div>
        {#if waiting.length > 0}
          <div class="waiting">
            <span class="muted">{t("changes-tests-waiting")}</span>
            {#each waiting as found (`${found.repository}/${found.row.id}`)}
              <button
                type="button"
                class="action row"
                onclick={() => openRow(found.repository, found.row.id)}
                >{t("changes-test-row", {
                  row: found.row.id,
                  title: found.row.title,
                })}</button
              >
            {/each}
          </div>
        {/if}
      </div>
    </section>
  {/each}
  {@render pager()}
  {#if chosen.log.versionsInAll > releasedCount(chosen.log.versions)}
    <p class="muted how">
      {t("changes-older", {
        count: chosen.log.versionsInAll - releasedCount(chosen.log.versions),
        path: chosen.log.changelog,
      })}
    </p>
  {/if}
  <p class="muted how">{t("changes-how")}</p>
{/if}

{#snippet egg(version: ChangelogVersion, index: number)}
  {@const drawn = drawEgg({
    version: version.version,
    sections: version.entries.map((e) => e.section),
    looks,
    // Drawn at twice its size on the page, so its bands are as many as the large one's.
    height: 184,
    rows: 7,
    hatching: version.version === UNRELEASED,
  })}
  <svg
    class="own-egg"
    viewBox={`-1 -1 ${drawn.width + 2} ${drawn.height + 2}`}
    aria-hidden="true"
  >
    <ClutchEgg egg={drawn} id={`${uid}-own-${index}`} />
  </svg>
{/snippet}

{#snippet entriesOf(entries: ChangelogEntry[])}
  {@const parts = sections(entries)}
  {#each parts as section (section.section)}
    {@const look = looks.get(section.section)}
    <div
      class="section"
      class:whole={parts.length > 1 && section.entries.length <= SHORT}
      style:--look={look && COLOURS[look.colour]}
    >
      {#if section.section}
        <div class="section-head">
          {#if look}<ClutchMark section={section.section} {look} />{/if}
          <h3>{section.section}</h3>
        </div>
      {/if}
      <ul class="entries">
        {#each section.entries as entry, index (index)}
          <li><RichText text={entry.text} /></li>
        {/each}
      </ul>
    </div>
  {/each}
{/snippet}

{#snippet toggles()}
  <div class="toggles" role="group" aria-label={t("changes-products-label")}>
    {#each choices as choice (keyOf(choice))}
      <button
        type="button"
        class="toggle"
        aria-pressed={!commitsOf && !!chosen && keyOf(choice) === keyOf(chosen)}
        onclick={() =>
          setFocus({
            repository: choice.repository,
            changelog: choice.log.changelog,
            commits: "",
            page: "",
            version: "",
          })}
      >
        {choice.log.product}
      </button>
    {/each}
    {#each bare as repository (repository)}
      <button
        type="button"
        class="toggle"
        aria-pressed={commitsOf === repository}
        onclick={() =>
          setFocus({
            repository: "",
            changelog: "",
            commits: repository,
            page: "",
            version: "",
          })}
      >
        {t("changes-commits-of", { repository })}
      </button>
    {/each}
  </div>
{/snippet}

{#snippet pager()}
  <Pager
    page={paged.page}
    pages={paged.pages}
    first={paged.first}
    last={paged.last}
    total={paged.total}
    label={t("changes-pages", { product: chosen?.log.product ?? "" })}
    onchange={turn}
  />
{/snippet}

<style>
  .tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0 24px;
    margin-top: 12px;
  }

  .tools > :global(.filter-box) {
    flex: 1 1 20rem;
    margin-bottom: 0;
  }

  .where {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 16px;
    margin-block: 6px;
    font-size: var(--type-small);
    overflow-wrap: anywhere;
  }

  .panel {
    container-type: inline-size;
  }

  .version {
    display: grid;
    gap: 14px 40px;
  }

  .about {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    min-width: 0;
  }

  .about > :global(*) {
    max-width: 100%;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  .own-egg {
    flex: none;
    width: 74px;
    height: 96px;
  }

  h2 {
    min-width: 0;
    scroll-margin-top: 54px;
    overflow-wrap: anywhere;
  }

  .number {
    display: block;
    font-family: var(--font-display);
    font-size: 2rem;
    font-weight: 600;
    line-height: 1.1;
  }

  .heading-rest {
    display: block;
    margin-top: 6px;
    font-family: var(--font-body);
    font-size: var(--type-small);
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }

  .summary {
    max-width: 68ch;
    line-height: 1.55;
  }

  /* The one press most people come for: the theme's accent, with its background's colour as the words. */
  .main {
    font-weight: 600;
    color: var(--colour-canvas);
    background: var(--colour-accent);
  }

  :global(:root) .main.main:not(:disabled) {
    background-image: none;
  }

  .main:hover {
    background: color-mix(
      in oklab,
      var(--colour-accent),
      var(--colour-text) 22%
    );
  }

  .asks {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 8px;
  }

  .asks :global(.action:not(.main)),
  .row {
    font-size: var(--type-small);
    border-color: var(--colour-line);
  }

  .asks > :global(.ask) {
    margin-block: 0;
  }

  .asks > :global(*) {
    min-width: 0;
    max-width: 100%;
  }

  .waiting {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 8px;
    padding-inline-start: 14px;
    border-inline-start: 3px solid var(--colour-accent);
    font-size: var(--type-small);
    overflow-wrap: anywhere;
  }

  .waiting > .muted {
    flex-basis: 100%;
  }

  .row {
    max-width: 34rem;
    padding-block: 6px;
    text-align: start;
  }

  .told-in {
    min-width: 0;
  }

  /* As many columns as there is room for, none so wide that a line is hard to follow. */
  .columns {
    columns: 3 33rem;
    column-gap: 44px;
  }

  .section {
    margin-bottom: 18px;
  }

  .whole {
    break-inside: avoid;
  }

  .section-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 6px;
    padding-bottom: 5px;
    border-bottom: 2px solid color-mix(in oklab, var(--look), transparent 45%);
    break-inside: avoid;
    break-after: avoid;
  }

  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: 600;
  }

  .entries {
    display: block;
    max-width: 82ch;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--type-small);
    line-height: 1.55;
  }

  .entries li {
    position: relative;
    margin-bottom: 9px;
    padding-inline-start: 22px;
    break-inside: avoid;
  }

  /* A small lozenge in the section's colour; the heading above it carries the word and the pattern. */
  .entries li::before {
    content: "";
    position: absolute;
    inset: 0.42em auto auto 5px;
    width: 9px;
    height: 12px;
    background: var(--look, var(--colour-text-muted));
    clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
  }

  .run {
    margin-bottom: 22px;
    padding-inline-start: 14px;
    border-inline-start: 2px solid var(--colour-line);
  }

  .run-button {
    break-before: avoid;
  }

  .small {
    margin-bottom: 12px;
    font-size: var(--type-small);
  }

  @container (min-width: 1080px) {
    .version {
      grid-template-columns: minmax(20rem, 27rem) minmax(0, 1fr);
    }

    .waiting {
      grid-column: 1 / -1;
    }
  }
</style>
