<script lang="ts">
  import KeptNote from "../shell/KeptNote.svelte";
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import { onMount, tick, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { countUp } from "../shell/countUp";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import FilterBox from "../shell/FilterBox.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import Tabs from "../shell/Tabs.svelte";
  import { tabsOf } from "../shell/tabs";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import { keptDesigns, readDesigns } from "./desktopClient";
  import DesignRow from "./DesignRow.svelte";
  import {
    ORDERS,
    STATES,
    countStates,
    find,
    hideOf,
    inOrder,
    isAsking,
    orderFrom,
    repositoriesOf,
    statesFrom,
    type Found,
    type Order,
    type State,
  } from "./finding";
  import RunTogether from "./RunTogether.svelte";
  import Scales from "./Scales.svelte";
  import { holdsSlice, isFinished, projects, totals } from "./presentation";
  import type { DesignsList } from "./types";

  const { here, setFocus, offerKeys, readsAgain, quietly, lockWhile } =
    thisPage();

  /**
   * Designs (0.197.0; phobos-rimworld's slice dp-s3, DP10), laid out anew in 0.234.0 (the owner, 30 Dec 2026: "neaten and tidy up the
   * Designs page in Companion, maybe even make it look visually striking"): every design in every repository that keeps design lists is
   * one row that opens, its slices drawn as scales. The counts at the top are the key to the scales and the filters too, and one box
   * searches everything a slice says. The page only reads.
   *
   * Finished designs wait in a fold at the foot (0.224.0; the owner, 27 Dec 2026: "Some have reached feature completition and
   * therefore now need to be either archived or deleted"): every slice built and no sketch left. A search looks in them too. A list is
   * never deleted, so its slices' names stay findable.
   */
  type Reading =
    | { state: "reading" }
    | { state: "ready"; list: DesignsList }
    | { state: "failed"; failure: Failure };

  /** Each state's count and each order, as message keys (written out, so the catalogue check finds each). */
  const COUNT_WORDS: Record<State, string> = {
    needs: "designs-count-needs",
    ready: "designs-count-ready",
    waits: "designs-count-waits",
    sketch: "designs-count-sketch",
    built: "designs-count-built",
    seen: "designs-count-seen",
  };
  const ORDER_WORDS: Record<Order, string> = {
    needs: "designs-order-needs",
    newest: "designs-order-newest",
    nearest: "designs-order-nearest",
    most: "designs-order-most",
    name: "designs-order-name",
  };
  /** With this many slices found or fewer, their designs open by themselves: about what a person reads down in one go. */
  const OPENS_BY_ITSELF = 40;
  /** How many scales lie in a row of the whole hide. */
  const HIDE_COLUMNS = 48;

  let reading = $state<Reading>({ state: "reading" });
  let typed = $state("");
  /** The slice whose handoff is open under its row, by its key; one at a time. */
  let handing = $state<string | null>(null);
  /** Whether the finished designs' fold is open: closed at first, opened by a press or by a link to a slice in it. */
  let finishedOpen = $state(false);
  /** The designs the person opened or closed, for one search: another search starts with its own. */
  let pressed = $state<Record<string, boolean>>({});
  let root = $state<HTMLElement>();
  let progress = $state(started());
  let request = 0;
  /** When what is on screen was read, while it is the last answer kept and a fresh one is read (0.213.0). */
  let keptAt = $state<KeptMark | null>(null);
  lockWhile(() => keptAt !== null);

  /** Reads the design lists; a newer request wins, so a slow answer can't replace the one on screen. */
  async function load() {
    const mine = ++request;
    // Read again on coming back (0.210.0), what is on screen stays until the answer is in.
    if (!quietly()) reading = { state: "reading" };
    progress = started();
    const kept = quietly() ? null : keptDesigns();
    const old = kept && (await toShowAtOnce(kept));
    if (mine !== request) return;
    if (old) {
      reading = old.reading;
      keptAt = old;
    }
    const answer = await readDesigns((m) => {
      if (mine === request) progress = heard(progress, m);
    });
    if (mine !== request) return;
    keptAt = null;
    reading =
      answer.state === "ready"
        ? { state: "ready", list: answer.list }
        : { state: "failed", failure: answer.failure };
  }

  const placed = $derived(
    reading.state === "ready" ? projects(reading.list) : [],
  );
  const refused = $derived(
    reading.state === "ready"
      ? reading.list.repositories.filter((r) => r.refusal)
      : [],
  );
  const repositories = $derived(
    reading.state === "ready" ? repositoriesOf(reading.list) : [],
  );

  // What is pressed and chosen is the page's place (`show`, `repository`, `order`), so Back returns to it.
  const states = $derived(statesFrom(here().focus.show));
  const order = $derived(orderFrom(here().focus.order));
  const wanted = $derived({
    text: typed,
    states,
    repository: here().focus.repository || null,
  });
  const asking = $derived(isAsking(wanted));
  const found = $derived(inOrder(find(placed, wanted), order));
  const slicesFound = $derived(
    found.reduce((sum, one) => sum + one.slices.length, 0),
  );
  const going = $derived(found.filter((f) => !isFinished(f.placed.project)));
  const finished = $derived(found.filter((f) => isFinished(f.placed.project)));

  const everySlice = $derived(placed.flatMap((one) => one.project.slices));
  const counts = $derived(countStates(everySlice));
  const hide = $derived(
    hideOf(placed, asking ? new Set(found.flatMap((one) => one.slices)) : null),
  );
  const firm = $derived(
    placed.reduce((sum, one) => sum + totals(one.project).slices, 0),
  );
  const built = $derived(
    placed.reduce((sum, one) => sum + totals(one.project).built, 0),
  );
  let builtShown = $state(0);
  $effect(() => {
    const to = built;
    return countUp(
      untrack(() => builtShown),
      to,
      (value) => (builtShown = value),
    );
  });

  const tabs = $derived(
    tabsOf("designs", {
      each: counts.needs
        ? t("designs-row-needs", { count: counts.needs })
        : null,
    }),
  );

  const search = $derived(
    JSON.stringify([typed.trim().toLowerCase(), states, wanted.repository]),
  );
  const keyOf = (one: Found) =>
    `${one.placed.repository}/${one.placed.project.id}`;
  function isOpen(one: Found): boolean {
    return (
      pressed[`${search} ${keyOf(one)}`] ??
      (asking && slicesFound <= OPENS_BY_ITSELF)
    );
  }
  function openThese(these: Found[], open: boolean) {
    pressed = {
      ...pressed,
      ...Object.fromEntries(
        these.map((one) => [`${search} ${keyOf(one)}`, open]),
      ),
    };
  }

  /** A press moves on from the slice a link opened the page at. */
  function ask(focus: Record<string, string>) {
    setFocus({ ...focus, slice: "" });
  }
  function toggleState(state: State) {
    const next = states.includes(state)
      ? states.filter((one) => one !== state)
      : [...states, state];
    ask({ show: next.join(",") });
  }
  function clear() {
    typed = "";
    ask({ show: "", repository: "" });
  }

  /** A slice a link names is gone to once the lists are read, on a page kept in memory too (0.210.0), its design and folds open. */
  const wantedSlice = $derived(here().focus.slice || null);
  const listed = $derived(reading.state === "ready");
  $effect(() => {
    if (!wantedSlice || !listed) return;
    const key = wantedSlice;
    untrack(async () => {
      typed = "";
      const holding = found.find((one) => holdsSlice(one.placed, key));
      if (!holding) return;
      openThese([holding], true);
      if (isFinished(holding.placed.project)) finishedOpen = true;
      await tick();
      const row = document.getElementById(`slice-${key}`);
      for (
        let fold = row?.closest("details");
        fold;
        fold = fold.parentElement?.closest("details")
      )
        fold.open = true;
      row?.scrollIntoView({ block: "center" });
    });
  });

  /** J and K: the keyboard to the next design's row, or the one before. */
  function step(by: 1 | -1) {
    const rows = [
      ...(root?.querySelectorAll<HTMLElement>("[data-design]") ?? []),
    ].filter((row) => row.getClientRects().length > 0);
    if (rows.length === 0) return;
    const at = rows.findIndex((row) => row === document.activeElement);
    const next =
      at < 0
        ? by > 0
          ? 0
          : rows.length - 1
        : Math.min(rows.length - 1, Math.max(0, at + by));
    rows[next]!.focus();
    rows[next]!.scrollIntoView({ block: "nearest" });
  }
  offerKeys({
    scope: "designs",
    inDialog: false,
    run: { "designs.next": () => step(1), "designs.previous": () => step(-1) },
  });

  onMount(load);
  readsAgain(["everywhere", "own"], load);
</script>

{#snippet rows(these: Found[], list: DesignsList)}
  <ul class="designs">
    {#each these as one (keyOf(one))}
      <DesignRow
        found={one}
        {list}
        {typed}
        {asking}
        open={isOpen(one)}
        several={repositories.length > 1}
        bind:handing
        ontoggle={() => openThese([one], !isOpen(one))}
      />
    {/each}
  </ul>
{/snippet}

{#snippet openers(these: Found[])}
  <div class="openers">
    <button
      type="button"
      class="action"
      disabled={these.every(isOpen)}
      onclick={() => openThese(these, true)}>{t("designs-open-all")}</button
    >
    <button
      type="button"
      class="action"
      disabled={!these.some(isOpen)}
      onclick={() => openThese(these, false)}>{t("designs-close-all")}</button
    >
  </div>
{/snippet}

{#snippet each(list: DesignsList)}
  <section class="panel" aria-label={t("designs-finder")}>
    <div class="whole">
      <p class="figure">
        <span class="number" aria-hidden="true">{builtShown}</span>
        <span
          ><span class="hidden-words">{built}</span>
          {t("designs-whole", { slices: firm })}</span
        >
        <span class="small muted"
          >{t("designs-whole-designs", {
            designs: placed.length,
            finished: placed.filter((one) => isFinished(one.project)).length,
          })}</span
        >
      </p>
      <div class="hide">
        <Scales
          scales={hide}
          columns={HIDE_COLUMNS}
          fill
          settle
          label={t("designs-hide", { slices: hide.length })}
        />
      </div>
    </div>
    <div class="counts" role="group" aria-label={t("designs-counts")}>
      {#each STATES as state (state)}
        <button
          type="button"
          class="count"
          aria-pressed={states.includes(state)}
          disabled={counts[state] === 0 && !states.includes(state)}
          onclick={() => toggleState(state)}
        >
          <Scales
            scales={[{ key: state, state, along: 0.3, lit: true }]}
            columns={1}
          />
          <span class="number">{counts[state]}</span>
          <span class="small">{t(COUNT_WORDS[state])}</span>
        </button>
      {/each}
    </div>
    <div class="ask">
      <div class="choice box">
        <span class="small muted" aria-hidden="true"
          >{t("designs-search-shown")}</span
        >
        <FilterBox bind:value={typed} label={t("designs-search")} />
      </div>
      <label class="choice">
        <span class="small muted">{t("designs-order")}</span>
        <select
          value={order}
          onchange={(event) => setFocus({ order: event.currentTarget.value })}
        >
          {#each ORDERS as one (one)}<option value={one}
              >{t(ORDER_WORDS[one])}</option
            >{/each}
        </select>
      </label>
      {#if repositories.length > 1}
        <label class="choice">
          <span class="small muted">{t("designs-repository")}</span>
          <select
            value={wanted.repository ?? ""}
            onchange={(event) => ask({ repository: event.currentTarget.value })}
          >
            <option value="">{t("designs-every-repository")}</option>
            {#each repositories as name (name)}<option value={name}
                >{name}</option
              >{/each}
          </select>
        </label>
      {/if}
      <button type="button" class="action" disabled={!asking} onclick={clear}
        >{t("designs-clear")}</button
      >
    </div>
  </section>

  <p class="hidden-words" role="status">
    {asking
      ? t("designs-found", { slices: slicesFound, designs: found.length })
      : ""}
  </p>
  {#if asking}
    <section class="panel" aria-labelledby="designs-found">
      <div class="top">
        <h2 id="designs-found">
          {found.length > 0
            ? t("designs-found", {
                slices: slicesFound,
                designs: found.length,
              })
            : t("designs-found-nothing")}
        </h2>
        {#if found.length > 0}{@render openers(found)}{/if}
      </div>
      {#if found.length > 0}
        {@render rows(found, list)}
      {:else}
        <p>{t("designs-found-none")}</p>
      {/if}
    </section>
  {:else}
    {#if going.length > 0}
      <section class="panel" aria-labelledby="designs-going">
        <div class="top">
          <h2 id="designs-going">
            {t("designs-going", { count: going.length })}
          </h2>
          {@render openers(going)}
        </div>
        {@render rows(going, list)}
      </section>
    {/if}
    {#if finished.length > 0}
      <details class="panel finished" bind:open={finishedOpen}>
        <summary>{t("designs-finished", { count: finished.length })}</summary>
        <p class="small muted">{t("designs-finished-how")}</p>
        {@render rows(finished, list)}
      </details>
    {/if}
  {/if}
{/snippet}

<div class="eyebrow accent">{t("designs-kicker")}</div>
<h1>{t("designs-title")}</h1>
<p class="lead">{t("designs-lead")}</p>

<!-- 0.201.0: a list that cannot be drawn says so, rather than leaving the page on "Reading" (the owner's screen note of 20 Dec 2026:
     a slice built by a commit, which 0.200.0 could not draw). -->
<svelte:boundary>
  {#snippet failed(error, reset)}
    <p>
      {t("designs-show-failed", {
        reason: error instanceof Error ? error.message : String(error),
      })}
    </p>
    <button
      type="button"
      class="action"
      onclick={() => {
        reset();
        void load();
      }}>{t("designs-read-again")}</button
    >
  {/snippet}
  {#if keptAt}
    <KeptNote kept={keptAt} {progress} fallback={t("designs-reading")} />
  {/if}
  {#if reading.state === "reading"}
    <ProgressBar {progress} fallback={t("designs-reading")} />
    <Placeholder shape="rows" />
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={load} />
  {:else}
    {#each refused as repository (repository.repository)}
      <div class="panel-part refused-file" data-ask>
        <p class="problem">
          {t("designs-refused", { repository: repository.repository })}
        </p>
        <p>{t("designs-refused-next")}</p>
        <details>
          <summary>{t("failure-details")}</summary>
          <pre>{repository.refusal}</pre>
        </details>
      </div>
    {/each}
    {#if placed.length === 0}
      <!-- Lists that were refused are there, only not read (the owner's screen note of 30 Dec 2026). -->
      {#if refused.length === 0}
        <p class="muted">{t("designs-none")}</p>
      {/if}
    {:else}
      {@const list = reading.list}
      <div class="page" bind:this={root}>
        <Tabs {tabs} id="designs" label={t("designs-tabs-label")}>
          {#snippet children(shown)}
            {#if shown === "together"}
              <RunTogether {list} />
            {:else}
              {@render each(list)}
            {/if}
          {/snippet}
        </Tabs>
      </div>
    {/if}
    <p class="small muted">{t("designs-how")}</p>
  {/if}
</svelte:boundary>

<style>
  .page {
    container: designs / inline-size;
  }
  .whole {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 8px 32px;
    align-items: center;
  }
  .whole .figure {
    display: flex;
    flex-direction: column;
    max-width: 13rem;
  }
  .whole .number {
    font-family: var(--font-display);
    font-size: 4rem;
    font-weight: 600;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    /* Words in the band's own colours, each held to 3:1 by the theme checks, which is what words this large need. */
    color: transparent;
    background: var(--band);
    background-clip: text;
  }
  /* A stark theme keeps its plainness (0.183.0), here and in the scales. */
  :global(:root[data-stark]) .whole .number {
    color: var(--colour-text);
    background: none;
  }
  .counts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
    gap: 8px;
    margin-block: 18px 16px;
  }
  .count {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0 10px;
    align-items: center;
    padding: 8px 12px;
    font: inherit;
    text-align: start;
    color: var(--colour-text);
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    cursor: pointer;
  }
  .count > .small {
    grid-column: 1 / -1;
  }
  .count .number {
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
  }
  .count:hover:not(:disabled) {
    background: var(--colour-surface-soft);
  }
  .count[aria-pressed="true"] {
    font-weight: 600;
    background: var(--colour-surface-soft);
    border-color: var(--colour-accent);
    box-shadow: inset 0 0 0 1px var(--colour-accent);
  }
  .count:disabled {
    color: var(--colour-text-muted);
    cursor: default;
  }
  .ask {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 16px;
    align-items: end;
  }
  .box {
    flex: 1 1 20rem;
  }
  .box > :global(.filter-box) {
    margin: 0;
  }
  .box > :global(.filter-box input) {
    flex: 1 1 auto;
  }
  .choice {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  select {
    min-height: var(--control-min);
    padding: 6px 10px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }
  .ask .action:disabled {
    cursor: default;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }
  .top h2,
  .finished > summary {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
  }
  .openers {
    display: flex;
    gap: 8px;
  }
  .openers .action:disabled {
    cursor: default;
  }
  .finished > summary {
    min-height: var(--control-min);
    padding: 8px 0;
    cursor: pointer;
  }
  .designs {
    margin: 0;
    padding: 0;
    list-style: none;
    border-bottom: 1px solid var(--colour-line);
  }
  .hidden-words {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @container designs (max-width: 44rem) {
    .whole {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
