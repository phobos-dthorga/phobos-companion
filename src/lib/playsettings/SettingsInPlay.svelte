<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import type { GameHome } from "../home/types";
  import ModLinks from "../modlinks/ModLinks.svelte";
  import { goPage } from "../navigation/navigation.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import FilterBox from "../shell/FilterBox.svelte";
  import Pager from "../shell/Pager.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { formatIsoDate } from "../shell/dates";
  import { pageHolding, pageOf } from "../shell/paging";
  import { heard, started } from "../shell/progress";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failed } from "../shell/types";
  import { readChanges, readSaved, type Read } from "./desktopClient";
  import {
    changedLately,
    leftBehind,
    modRows,
    shownRows,
    type ModRow,
    type Whose,
  } from "./play";
  import PlayChanges from "./PlayChanges.svelte";
  import PlayMod from "./PlayMod.svelte";
  import type { Changes, SavedList } from "./types";

  /**
   * Settings in play (0.220.0; phobos-rimworld's slice cg-s4), a tab of Mod list: the settings the game's mods have saved, in
   * three parts. Values lists every mod that keeps some and opens one; What changed reads the safe copies; Left behind holds the
   * files of mods no longer here. Only What changed's "Put it back as it was" writes. Nothing here is marked `data-ask`: a mod may
   * save a key or a password, so its values are never part of what is sent to an AI.
   */
  let { game }: { game: GameHome } = $props();

  const { here, setFocus, readsAgain, lockWhile } = thisPage();
  const PER_PAGE = 20;
  const PARTS = ["values", "changes", "left"] as const;
  type Part = (typeof PARTS)[number];
  const PART_WORDS: Record<Part, string> = {
    values: "play-part-values",
    changes: "play-part-changes",
    left: "play-part-left",
  };
  const WHOSE: { id: Whose; words: string }[] = [
    { id: "all", words: "play-whose-all" },
    { id: "ours", words: "play-whose-ours" },
    { id: "others", words: "play-whose-others" },
  ];

  type Reading<T> = { state: "reading" } | Read<T> | Failed;
  let saved = $state<Reading<SavedList>>({ state: "reading" });
  let changes = $state<Reading<Changes> | null>(null);
  let progress = $state(started());
  let words = $state("");
  let whose = $state<Whose>("all");
  let lately = $state(false);
  let page = $state(1);
  let leftPage = $state(1);
  let rereading = $state(false);
  let open = $state<ReturnType<typeof PlayMod>>();

  const part = $derived<Part>(
    PARTS.find((one) => one === here().focus.part) ?? "values",
  );
  /** The mod opened: a row's, or one an address or Edit the list names. */
  const opened = $derived(here().focus.mod ?? "");
  const rows = $derived(
    saved.state === "ready" ? modRows(saved.data.files) : [],
  );
  const left = $derived(
    saved.state === "ready" ? leftBehind(saved.data.files) : [],
  );
  const recent = $derived(
    changes?.state === "ready"
      ? changedLately(changes.data.changes, new Date())
      : null,
  );
  const listed = $derived(
    shownRows(rows, { whose, lately: lately ? recent : null, words }),
  );
  const paged = $derived(pageOf(listed, page, PER_PAGE));
  const leftPaged = $derived(pageOf(left, leftPage, PER_PAGE));
  const mixed = $derived(rows.some((r) => r.ours) && rows.some((r) => !r.ours));
  const own = $derived(
    saved.state === "ready"
      ? saved.data.others.filter((o) => o.what.startsWith("a mod's own"))
      : [],
  );

  function hearing() {
    return (m: Parameters<typeof heard>[1]) => {
      progress = heard(progress, m);
    };
  }

  let request = 0;
  async function load() {
    const mine = ++request;
    progress = started(t("play-reading"));
    const answer = await readSaved(game.id, hearing());
    if (mine === request) saved = answer;
  }

  let changesRequest = 0;
  async function loadChanges() {
    const mine = ++changesRequest;
    if (changes === null) changes = { state: "reading" };
    progress = started(t("play-reading-changes"));
    const answer = await readChanges(game.id, hearing());
    if (mine === changesRequest) changes = answer;
  }

  /** Everything on screen again, keeping what is chosen. */
  async function again() {
    rereading = true;
    await Promise.all([
      load(),
      changes === null ? undefined : loadChanges(),
      open?.again(),
    ]);
    rereading = false;
  }

  onMount(() => void load());
  readsAgain(["installed", "game"], again);
  lockWhile(() => rereading);

  // What changed is read when it is first asked for: it goes through every safe copy.
  $effect(() => {
    if ((part === "changes" || lately) && changes === null)
      untrack(() => void loadChanges());
  });

  // A mod an address names is brought to its page of the list, whatever the list was narrowed to.
  let sought = "";
  $effect(() => {
    const name = opened;
    if (!name || name === sought || saved.state !== "ready") return;
    untrack(() => {
      sought = name;
      if (!listed.some((r) => r.id === name)) {
        words = "";
        whose = "all";
        lately = false;
      }
      const at = listed.findIndex((r) => r.id === name);
      if (at >= 0) page = pageHolding(at, PER_PAGE);
    });
  });

  function choose(row: ModRow) {
    const next = opened === row.id ? "" : row.id;
    sought = next;
    setFocus({ mod: next });
  }

  function facts(row: ModRow): string {
    return t(row.active ? "play-row" : "play-row-off", {
      count: row.count,
      day: formatIsoDate(row.saved),
    });
  }
</script>

<p>{t("play-lead", { game: game.name })}</p>

{#if saved.state === "reading"}
  <ProgressBar {progress} fallback={t("play-reading")} />
  <Placeholder shape="rows" />
{:else if saved.state === "failed"}
  <FailurePanel failure={saved.failure} onretry={load} />
{:else if saved.state === "none"}
  <p>{t("play-not-this-game", { game: game.name })}</p>
{:else if saved.state === "refused"}
  <p class="refused" role="status">{saved.reason}</p>
{:else}
  <div class="buttons" role="group" aria-label={t("play-parts-label")}>
    {#each PARTS as one (one)}
      <button
        type="button"
        class="action toggle"
        aria-pressed={part === one}
        onclick={() => setFocus({ part: one })}
        >{t(PART_WORDS[one])}{one === "left" && left.length
          ? ` (${left.length})`
          : ""}</button
      >
    {/each}
    {#if rows.some((r) => r.ours)}
      <button
        type="button"
        class="action"
        onclick={() => goPage("mods", { panel: "settings" })}
        >{t("play-to-look")}</button
      >
    {/if}
  </div>
  {#each saved.data.notes ?? [] as note, index (index)}
    <p class="muted small">{note}</p>
  {/each}

  {#if part === "values"}
    {#if rows.length === 0}
      <p>{t("play-none")}</p>
    {:else}
      <FilterBox
        bind:value={words}
        label={t("play-filter")}
        shown={listed.length}
        total={rows.length}
      />
      <div class="buttons" role="group" aria-label={t("play-whose-label")}>
        {#if mixed}
          {#each WHOSE as one (one.id)}
            <button
              type="button"
              class="action toggle"
              aria-pressed={whose === one.id}
              onclick={() => {
                whose = one.id;
                page = 1;
              }}>{t(one.words)}</button
            >
          {/each}
        {/if}
        <button
          type="button"
          class="action toggle"
          aria-pressed={lately}
          onclick={() => {
            lately = !lately;
            page = 1;
          }}>{t("play-lately")}</button
        >
      </div>
      {#if lately && changes?.state === "reading"}
        <ProgressBar {progress} fallback={t("play-reading-changes")} />
      {:else if lately && changes && changes.state !== "ready"}
        <p class="refused" role="status">
          {changes.state === "failed"
            ? changes.failure.detail
            : changes.state === "refused"
              ? changes.reason
              : ""}
        </p>
      {/if}
      {#if opened && !rows.some((r) => r.id === opened)}
        <section class="panel" aria-label={opened}>
          <h3>{opened}</h3>
          <PlayMod bind:this={open} game={game.id} which={opened} />
          <button
            type="button"
            class="action"
            onclick={() => setFocus({ mod: "" })}>{t("play-close")}</button
          >
        </section>
      {/if}
      {#if listed.length === 0}
        <p>{t("play-none-match")}</p>
      {/if}
      <ul class="mods" aria-label={t("play-part-values")}>
        {#each paged.items as row (row.id)}
          <li>
            <button
              type="button"
              class="row"
              aria-expanded={opened === row.id}
              onclick={() => choose(row)}
            >
              <strong>{row.name}</strong>
              <span class="muted small">{facts(row)}</span>
            </button>
            {#if opened === row.id}
              <div class="opened">
                <ModLinks name={row.name} number={row.number} />
                <PlayMod bind:this={open} game={game.id} which={row.id} />
              </div>
            {/if}
          </li>
        {/each}
      </ul>
      <Pager
        page={paged.page}
        pages={paged.pages}
        first={paged.first}
        last={paged.last}
        total={paged.total}
        plain
        label={t("play-part-values")}
        onchange={(next) => (page = next)}
      />
    {/if}
  {:else if part === "changes"}
    {#if changes === null || changes.state === "reading"}
      <ProgressBar {progress} fallback={t("play-reading-changes")} />
      <Placeholder shape="rows" />
    {:else if changes.state === "failed"}
      <FailurePanel failure={changes.failure} onretry={loadChanges} />
    {:else if changes.state === "refused"}
      <p class="refused" role="status">{changes.reason}</p>
      <button type="button" class="action" onclick={() => goPage("safecopies")}
        >{t("play-safe-copies")}</button
      >
    {:else if changes.state === "ready"}
      <PlayChanges
        game={game.id}
        changes={changes.data}
        onchanged={() => void again()}
      />
    {/if}
  {:else}
    <p class="muted small">{t("play-left-how")}</p>
    {#if left.length === 0}
      <p>{t("play-left-none")}</p>
    {/if}
    <ul class="mods" aria-label={t("play-part-left")}>
      {#each leftPaged.items as file (file.key)}
        <li class="left">
          <strong>{file.label}</strong>
          <span class="muted small"
            >{t("play-left-row", {
              file: file.file,
              count: file.count,
              day: formatIsoDate(file.saved),
            })}</span
          >
          {#if file.likelyOwner}
            {@const owner = file.likelyOwner}
            <p>
              {t("play-left-likely", { name: owner.name })}
              <button
                type="button"
                class="action small"
                onclick={() =>
                  setFocus({ part: "values", mod: owner.packageId })}
                >{t("play-left-open")}</button
              >
            </p>
          {/if}
        </li>
      {/each}
    </ul>
    <Pager
      page={leftPaged.page}
      pages={leftPaged.pages}
      first={leftPaged.first}
      last={leftPaged.last}
      total={leftPaged.total}
      plain
      label={t("play-part-left")}
      onchange={(next) => (leftPage = next)}
    />
    {#if own.length}
      <p class="muted small">
        {t("play-own-shape", { names: own.map((o) => o.name).join(", ") })}
      </p>
    {/if}
  {/if}
{/if}

<style>
  .mods {
    list-style: none;
    margin: 12px 0;
    padding: 0;
  }

  .mods > li {
    border-bottom: 1px solid var(--colour-line);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 12px;
    align-items: baseline;
    width: 100%;
    padding: 8px 4px;
    color: inherit;
    background: none;
    border: 0;
    font: inherit;
    text-align: start;
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  .row:hover {
    background: var(--colour-surface-raised);
  }

  .opened {
    padding: 4px 4px 14px 14px;
    border-inline-start: 3px solid var(--colour-accent);
  }

  .left {
    padding: 8px 4px;
    overflow-wrap: anywhere;
  }

  .left p {
    margin: 4px 0 0;
  }

  .refused {
    color: var(--colour-risk);
  }
</style>
