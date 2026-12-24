<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { readGameFiles } from "../gamefiles/desktopClient";
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import AskSession from "../notes/AskSession.svelte";
  import { place } from "../navigation/place";
  import ReportView from "../reports/ReportView.svelte";
  import type { Ref } from "../reports/types";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import RichText from "../shell/RichText.svelte";
  import { heard, started } from "../shell/progress";
  import { readSave } from "./desktopClient";
  import { childrenOf, partWords, stepsTo, lastName } from "./presentation";
  import type { Part, Reading } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { here, setFocus, readsAgain, quietly } = thisPage();

  /**
   * The Save explorer (0.121.0; the owner's question of 20 Nov 2026 and their card of 28 Nov 2026, "Save explorer, first slice";
   * `docs/save-explorer.md`): any save opened a part at a time, searched by name, kind or ID, and one thing in full with what
   * holds it and what it holds, each a press from the next. It only reads: the save is never written. Written for players: any
   * save and any mod list.
   */
  let { game }: { game: GameHome } = $props();

  let saves = $state<string[]>([]);
  let parts = $state<Reading>({ state: "reading" });
  let partsFor = $state<string | null>(null);
  let partsProgress = $state(started());
  let found = $state<Reading | null>(null);
  let foundFor = $state<string | null>(null);
  let foundProgress = $state(started());
  let thing = $state<Reading | null>(null);
  let thingFor = $state<string | null>(null);
  let thingProgress = $state(started());
  let searchText = $state("");

  const focus = $derived(here().focus);
  const save = $derived(focus.save || null);
  const at = $derived(focus.place || null);
  const chosenThing = $derived(focus.thing || null);
  const search = $derived(focus.search || null);
  /** Each mod in the save (0.124.0), or one mod's kinds when a mod is named. */
  const showMods = $derived(focus.view === "mods" || !!focus.mod);
  const chosenMod = $derived(focus.mod || null);
  /** Another save to compare this one with (0.125.0). */
  const against = $derived(focus.against || null);
  let diff = $state<Reading | null>(null);
  let diffFor = $state<string | null>(null);
  let diffProgress = $state(started());
  let mods = $state<Reading | null>(null);
  let modsFor = $state<string | null>(null);
  let modsProgress = $state(started());
  /** What fills the save, by size (0.167.0), a level at a time under `under`. */
  const showSizes = $derived(focus.view === "sizes");
  const under = $derived(focus.under || null);
  let sizes = $state<Reading | null>(null);
  let sizesFor = $state<string | null>(null);
  let sizesProgress = $state(started());
  const available = $derived(
    parts.state === "ready" ? parts.reading.available : true,
  );
  const children = $derived.by<Part[]>(() => {
    if (parts.state !== "ready") return [];
    const listed = (parts.reading.data?.paths as Part[] | undefined) ?? [];
    return childrenOf(listed, at);
  });

  async function readSaves() {
    const answer = await readGameFiles(game.id, null);
    if (answer.state === "ready")
      saves = answer.files.saves.list.map((s) => s.name);
  }
  onMount(() => void readSaves());

  /** Everything on screen once more (0.217.0), each part staying until its new answer is in. */
  readsAgain(["game"], () =>
    Promise.all([
      readSaves(),
      partsFor !== null && readParts(partsFor),
      foundFor !== null && search && readFound(foundFor, search),
      thingFor !== null && chosenThing && readThing(thingFor, chosenThing),
      modsFor !== null && readMods(modsFor, chosenMod),
      diffFor !== null && against && readDiff(diffFor, against),
      sizesFor !== null && readSizes(sizesFor, under),
    ]),
  );

  /** Where a row of a search or a thing opens: a thing in full, or a part of the save. */
  function link(ref: Ref) {
    const keep: Record<string, string> = save ? { save } : {};
    if (ref.kind === "thing")
      return place("saves", game.id, { ...keep, thing: ref.id });
    if (ref.kind === "place")
      return place("saves", game.id, { ...keep, place: ref.id });
    // 0.124.0: a mod opens its kinds in this save; a kind is searched for.
    if (ref.kind === "mod")
      return place("saves", game.id, { ...keep, view: "mods", mod: ref.id });
    if (ref.kind === "def")
      return place("saves", game.id, { ...keep, search: ref.id });
    return null;
  }

  async function readParts(key: string) {
    partsFor = key;
    if (!quietly()) parts = { state: "reading" };
    partsProgress = started();
    const answer = await readSave(game.id, save, "parts", at, (m) => {
      partsProgress = heard(partsProgress, m);
    });
    if (partsFor === key) parts = answer;
  }

  async function readFound(key: string, text: string) {
    foundFor = key;
    if (!quietly()) found = { state: "reading" };
    foundProgress = started();
    const answer = await readSave(game.id, save, "search", text, (m) => {
      foundProgress = heard(foundProgress, m);
    });
    if (foundFor === key) found = answer;
  }

  async function readThing(key: string, id: string) {
    thingFor = key;
    if (!quietly()) thing = { state: "reading" };
    thingProgress = started();
    const answer = await readSave(game.id, save, "thing", id, (m) => {
      thingProgress = heard(thingProgress, m);
    });
    if (thingFor === key) thing = answer;
  }

  // A level of the save's parts, read again whenever the save or the place changes.
  $effect(() => {
    const key = `${save ?? ""} ${at ?? ""}`;
    if (key !== untrack(() => partsFor)) void readParts(key);
  });

  // A search the place names, read once each time it changes.
  $effect(() => {
    const text = search;
    if (!text) {
      untrack(() => {
        found = null;
        foundFor = null;
      });
      return;
    }
    untrack(() => (searchText = text));
    const key = `${save ?? ""} ${text}`;
    if (key !== untrack(() => foundFor)) void readFound(key, text);
  });

  async function readMods(key: string, name: string | null) {
    modsFor = key;
    if (!quietly()) mods = { state: "reading" };
    modsProgress = started();
    const answer = await readSave(game.id, save, "mods", name, (m) => {
      modsProgress = heard(modsProgress, m);
    });
    if (modsFor === key) mods = answer;
  }

  // Each mod in the save, or one mod's kinds, when the place asks for them.
  $effect(() => {
    if (!showMods) {
      untrack(() => {
        mods = null;
        modsFor = null;
      });
      return;
    }
    const name = chosenMod;
    const key = `${save ?? ""} ${name ?? ""}`;
    if (key !== untrack(() => modsFor)) void readMods(key, name);
  });

  // setFocus merges into the place, so a choice cleared is written as "" (0.124.0): leaving it out would keep the old one.
  async function readDiff(key: string, other: string) {
    diffFor = key;
    if (!quietly()) diff = { state: "reading" };
    diffProgress = started();
    const answer = await readSave(game.id, save, "diff", other, (m) => {
      diffProgress = heard(diffProgress, m);
    });
    if (diffFor === key) diff = answer;
  }

  // What changed since another save, when one is chosen.
  $effect(() => {
    const other = against;
    if (!other) {
      untrack(() => {
        diff = null;
        diffFor = null;
      });
      return;
    }
    const key = `${save ?? ""} ${other}`;
    if (key !== untrack(() => diffFor)) void readDiff(key, other);
  });

  function chooseAgainst(event: Event) {
    setFocus({ against: (event.currentTarget as HTMLSelectElement).value });
  }

  function openMods() {
    setFocus({ view: "mods", mod: "" });
  }

  function openSizes() {
    setFocus({ view: "sizes", mod: "", under: "" });
  }

  async function readSizes(key: string, path: string | null) {
    sizesFor = key;
    if (!quietly()) sizes = { state: "reading" };
    sizesProgress = started();
    const answer = await readSave(game.id, save, "sizes", path, (m) => {
      sizesProgress = heard(sizesProgress, m);
    });
    if (sizesFor === key) sizes = answer;
  }

  // What fills the save, when the place asks for it, read again for each part opened.
  $effect(() => {
    if (!showSizes) {
      untrack(() => {
        sizes = null;
        sizesFor = null;
      });
      return;
    }
    const path = under;
    const key = `${save ?? ""} ${path ?? ""}`;
    if (key !== untrack(() => sizesFor)) void readSizes(key, path);
  });

  /** In the sizes, a part opens a level deeper there; anything else opens as elsewhere on the page. */
  function sizesLink(ref: Ref) {
    if (ref.kind === "place")
      return place("saves", game.id, {
        ...(save ? { save } : {}),
        view: "sizes",
        under: ref.id,
      });
    return link(ref);
  }

  // One thing in full, when the place names one.
  $effect(() => {
    const id = chosenThing;
    if (!id) {
      untrack(() => {
        thing = null;
        thingFor = null;
      });
      return;
    }
    const key = `${save ?? ""} ${id}`;
    if (key !== untrack(() => thingFor)) void readThing(key, id);
  });

  function chooseSave(event: Event) {
    const value = (event.currentTarget as HTMLSelectElement).value;
    // Another save holds other parts and things: what was open in the last one is let go.
    setFocus({ save: value, place: "", thing: "", mod: "", against: "" });
  }

  function submitSearch(event: SubmitEvent) {
    event.preventDefault();
    const text = searchText.trim();
    if (!text) return;
    setFocus({ search: text });
  }

  function openPart(path: string | null) {
    setFocus({ place: path ?? "" });
  }
</script>

<div class="eyebrow accent">{t("saves-kicker")}</div>
<h1>{t("saves-title", { game: game.name })}</h1>
<p class="lead">{t("saves-lead")}</p>

{#if parts.state === "browser"}
  <p class="lead">{t("saves-browser")}</p>
{:else if parts.state === "ready" && !available}
  <p class="lead">{t("saves-none", { game: game.name })}</p>
{:else}
  <section class="panel gotchas" aria-labelledby="saves-gotchas">
    <h2 id="saves-gotchas">{t("saves-gotchas-title")}</h2>
    <ul>
      <li><RichText text={t("saves-gotcha-reads")} /></li>
      <li><RichText text={t("saves-gotcha-first")} /></li>
      <li><RichText text={t("saves-gotcha-names")} /></li>
    </ul>
  </section>

  <section class="panel" aria-labelledby="saves-which">
    <h2 id="saves-which">{t("saves-which-title")}</h2>
    <label class="field">
      <span class="small muted">{t("saves-which-label")}</span>
      <select value={save ?? ""} onchange={chooseSave}>
        <option value="">{t("saves-which-newest")}</option>
        {#each saves as name (name)}
          <option value={name}>{name}</option>
        {/each}
      </select>
    </label>
    <form class="search" onsubmit={submitSearch}>
      <label for="saves-search">{t("saves-search-label")}</label>
      <div class="row">
        <input
          id="saves-search"
          type="search"
          maxlength="120"
          bind:value={searchText}
          placeholder={t("saves-search-placeholder")}
        />
        <button type="submit" class="action" disabled={!searchText.trim()}
          >{t("saves-search-go")}</button
        >
      </div>
    </form>
    <label class="field">
      <span class="small muted">{t("saves-against-label")}</span>
      <select value={against ?? ""} onchange={chooseAgainst}>
        <option value="">{t("saves-against-none")}</option>
        {#each saves.filter((name) => name !== save) as name (name)}
          <option value={name}>{name}</option>
        {/each}
      </select>
    </label>
    <div class="row">
      <button
        type="button"
        class="action"
        aria-pressed={showMods}
        onclick={openMods}>{t("saves-mods-open")}</button
      >
      <span class="small muted">{t("saves-mods-how")}</span>
    </div>
    <div class="row">
      <button
        type="button"
        class="action"
        aria-pressed={showSizes}
        onclick={openSizes}>{t("saves-sizes-open")}</button
      >
      <span class="small muted">{t("saves-sizes-how")}</span>
    </div>
  </section>

  {#if diff}
    <section class="report" aria-labelledby="saves-diff" data-ask>
      <h2 id="saves-diff">
        {t("saves-diff-title", {
          save: save ?? t("saves-which-newest"),
          other: against ?? "",
        })}
      </h2>
      {#if diff.state === "reading"}
        <ProgressBar progress={diffProgress} fallback={t("saves-reading")} />
        <Placeholder shape="rows" rows={6} />
      {:else if diff.state === "failed"}
        <FailurePanel
          failure={diff.failure}
          onretry={() =>
            against && void readDiff(`${save ?? ""} ${against}`, against)}
        />
      {:else if diff.state === "ready" && diff.reading.report}
        <AskSession
          about={t("saves-ask-diff", {
            save: save ?? "none",
            other: against ?? "",
          })}
          question={t("saves-ask-diff-question")}
          row
        />
        <ReportView report={diff.reading.report} {link} />
      {/if}
    </section>
  {/if}

  {#if mods}
    <section class="report" aria-labelledby="saves-mods" data-ask>
      <h2 id="saves-mods">
        {chosenMod
          ? t("saves-mods-one-title", { mod: chosenMod })
          : t("saves-mods-title")}
      </h2>
      {#if chosenMod}
        <button type="button" class="action" onclick={openMods}
          >{t("saves-mods-back")}</button
        >
      {/if}
      {#if mods.state === "reading"}
        <ProgressBar
          progress={modsProgress}
          fallback={t("saves-mods-reading")}
        />
        <Placeholder shape="rows" rows={6} />
      {:else if mods.state === "failed"}
        <FailurePanel
          failure={mods.failure}
          onretry={() =>
            void readMods(`${save ?? ""} ${chosenMod ?? ""}`, chosenMod)}
        />
      {:else if mods.state === "ready" && mods.reading.report}
        <AskSession
          about={t("saves-ask-mods", {
            mod: chosenMod ?? "none",
            save: save ?? "none",
          })}
          question={t("saves-ask-mods-question")}
          row
        />
        <ReportView report={mods.reading.report} {link} />
      {/if}
    </section>
  {/if}

  {#if sizes}
    <section class="report" aria-labelledby="saves-sizes" data-ask>
      <h2 id="saves-sizes">
        {under
          ? t("saves-sizes-under-title", { part: partWords(lastName(under)) })
          : t("saves-sizes-title")}
      </h2>
      {#if under}
        <button type="button" class="action" onclick={openSizes}
          >{t("saves-sizes-back")}</button
        >
      {/if}
      {#if sizes.state === "reading"}
        <ProgressBar progress={sizesProgress} fallback={t("saves-reading")} />
        <Placeholder shape="rows" rows={6} />
      {:else if sizes.state === "failed"}
        <FailurePanel
          failure={sizes.failure}
          onretry={() => void readSizes(`${save ?? ""} ${under ?? ""}`, under)}
        />
      {:else if sizes.state === "ready" && sizes.reading.report}
        <AskSession
          about={t("saves-ask-sizes", { save: save ?? "none" })}
          question={t("saves-ask-sizes-question")}
          row
        />
        <ReportView report={sizes.reading.report} link={sizesLink} />
      {/if}
    </section>
  {/if}
  {#if found}
    <section class="report" aria-labelledby="saves-found" data-ask>
      <h2 id="saves-found">{t("saves-found-title", { text: search ?? "" })}</h2>
      {#if found.state === "reading"}
        <ProgressBar progress={foundProgress} fallback={t("saves-reading")} />
        <Placeholder shape="rows" rows={4} />
      {:else if found.state === "failed"}
        <FailurePanel
          failure={found.failure}
          onretry={() =>
            search && void readFound(`${save ?? ""} ${search}`, search)}
        />
      {:else if found.state === "ready" && found.reading.report}
        <AskSession
          about={t("saves-ask-found", {
            text: search ?? "",
            save: save ?? "none",
          })}
          question={t("saves-ask-found-question")}
          row
        />
        <ReportView report={found.reading.report} {link} />
      {/if}
    </section>
  {/if}

  {#if thing}
    <section class="report" aria-labelledby="saves-thing" data-ask>
      <h2 id="saves-thing">
        {t("saves-thing-title", { id: chosenThing ?? "" })}
      </h2>
      {#if thing.state === "reading"}
        <ProgressBar progress={thingProgress} fallback={t("saves-reading")} />
        <Placeholder shape="rows" rows={6} />
      {:else if thing.state === "failed"}
        <FailurePanel
          failure={thing.failure}
          onretry={() =>
            chosenThing &&
            void readThing(`${save ?? ""} ${chosenThing}`, chosenThing)}
        />
      {:else if thing.state === "ready" && thing.reading.report}
        <AskSession
          about={t("saves-ask-thing", {
            id: chosenThing ?? "",
            save: save ?? "none",
          })}
          question={t("saves-ask-thing-question")}
          row
        />
        <ReportView report={thing.reading.report} {link} />
        <p class="how muted">
          {t("saves-command-line", { line: thing.reading.command_line })}
        </p>
      {/if}
    </section>
  {/if}

  <section class="panel" aria-labelledby="saves-parts">
    <h2 id="saves-parts">{t("saves-parts-title")}</h2>
    <nav class="steps" aria-label={t("saves-steps-label")}>
      <button type="button" class="action" onclick={() => openPart(null)}
        >{t("saves-steps-top")}</button
      >
      {#each stepsTo(at) as step (step.path)}
        <span aria-hidden="true">›</span>
        <button
          type="button"
          class="action"
          aria-current={step.path === at ? "location" : undefined}
          onclick={() => openPart(step.path)}>{partWords(step.name)}</button
        >
      {/each}
    </nav>
    {#if parts.state === "reading"}
      <ProgressBar progress={partsProgress} fallback={t("saves-reading")} />
      <Placeholder shape="rows" rows={6} />
    {:else if parts.state === "failed"}
      <FailurePanel
        failure={parts.failure}
        onretry={() => void readParts(`${save ?? ""} ${at ?? ""}`)}
      />
    {:else if children.length === 0}
      <p class="muted">{t("saves-parts-none")}</p>
    {:else}
      <ul class="parts">
        {#each children as part (part.path)}
          <li>
            <button
              type="button"
              class="action"
              onclick={() => openPart(part.path)}
            >
              <span class="name">{partWords(lastName(part.path))}</span>
              <span class="count muted"
                >{t("saves-parts-count", { count: part.count })}</span
              >
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
{/if}

<style>
  .gotchas {
    border-inline-start: 4px solid var(--colour-accent);
    background-image: linear-gradient(var(--tint-accent), var(--tint-accent));
  }

  .gotchas ul {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding-inline-start: 20px;
  }

  h2 {
    margin: 0 0 8px;
    font-size: var(--type-body);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-width: 40ch;
  }

  select,
  input[type="search"] {
    min-height: var(--control-min);
    padding-inline: 10px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .search {
    margin-top: 12px;
  }

  .search label {
    font-weight: 600;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 6px;
  }

  .row input {
    flex: 1 1 260px;
  }

  .steps {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 10px;
  }

  .parts {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .parts .action {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    text-align: start;
  }

  .count {
    font-variant-numeric: tabular-nums;
  }

  .report {
    margin-block: 16px;
  }
</style>
