<script lang="ts">
  import { onMount, untrack } from "svelte";
  import OpenInEditor from "../editors/OpenInEditor.svelte";
  import { readGameFiles } from "../gamefiles/desktopClient";
  import type { GameHome } from "../home/types";
  import { pageServes } from "../home/kinds";
  import { t } from "../i18n/runtime";
  import { Gathered } from "../navigation/gather.svelte";
  import type { Candidate } from "../navigation/goto";
  import { go } from "../navigation/navigation.svelte";
  import { place } from "../navigation/place";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Pager from "../shell/Pager.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { formatWhen } from "../shell/dates";
  import { heard, started } from "../shell/progress";
  import {
    buildIndexes,
    readAll,
    readGroup,
    readOverview,
    readSnapshot,
  } from "./desktopClient";
  import Marked from "./Marked.svelte";
  import { isOwn, OWN_VIEW, ownIn } from "./own";
  import { OwnRecords } from "./own.svelte";
  import OwnMatches from "./OwnMatches.svelte";
  import OwnOverview from "./OwnOverview.svelte";
  import OwnReading from "./OwnReading.svelte";
  import {
    ASK_AFTER_MS,
    candidateIn,
    CONTEXTS,
    CONTEXT_WORDS,
    contextFrom,
    groupShown,
    hasFilter,
    kindIn,
    MAX_WORDS,
    ownSources,
    pageNumber,
    placeOfTarget,
    snapshotPlace,
    sourceIn,
    SNAPSHOT,
  } from "./presentation";
  import type {
    Asked,
    Context,
    Match,
    Matches,
    Mode,
    Overview,
    SnapshotAnswer,
    SourceState,
  } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { here, setFocus, offerKeys, onReturn, readsAgain, quietly } =
    thisPage();

  /**
   * Search (0.160.0; the owner's request of 21 Nov 2026 for "some sort of global, search functionality", their cards of the same
   * day, and their go-ahead of 6 Dec 2026; `docs/search.md`): everything the program can read for a game, overview first. Counts
   * by source and by mod come first, as you type, from indexes the tool kit builds ahead; a group opens its matches, a match opens
   * where it lives. It only reads. Building and filtering ahead were inspired by ZIPender's Needle (no code of it used).
   *
   * **The person's own records** (0.253.0, `own.svelte.ts`) are searched beside the game's, in Records and Everywhere, and need no game:
   * the page opens with none on the list.
   */
  let { game }: { game: GameHome | null } = $props();

  const OVERVIEW = {
    view: "",
    source: "",
    group: "",
    page: "",
    unit: "",
    spot: "",
  };

  type Kit<T> = Asked<{ available: boolean; data: T; commandLine: string }>;

  /** Own kinds listed on the overview at most, each; the rest are a press away in Go to anything. */
  const OWN_SHOWN = 8;
  /** Kinds of the held snapshot listed on the overview at most. */
  const KINDS_SHOWN = 12;

  const focus = $derived(here().focus);
  const words = $derived((focus.q ?? "").slice(0, MAX_WORDS));
  const mode = $derived<Mode>(focus.mode === "letters" ? "letters" : "words");
  const from = $derived(focus.from || undefined);
  const context = $derived<Context>(contextFrom(focus.context, from));
  const source = $derived(focus.source ?? "");
  /** The list shown of the person's own records, or null: one repository's matches, or every match. */
  const ownView = $derived(
    focus.view === OWN_VIEW || (focus.view === "group" && isOwn(source))
      ? focus.view
      : null,
  );
  const view = $derived(
    !ownView && (focus.view === "group" || focus.view === "all")
      ? focus.view
      : "overview",
  );
  /** The match the reading panel holds, by what it is in and where. */
  const unit = $derived(focus.unit ?? "");
  const spot = $derived(Number.parseInt(focus.spot ?? "", 10) || 0);
  const group = $derived(focus.group ?? "");
  const page = $derived(pageNumber(focus.page));
  const save = $derived(focus.save || null);
  /** The game's ID where a part only a game has is drawn. */
  const gameId = $derived(game?.id ?? "");
  const looksInside = $derived(!!game && pageServes(game.kind, "explorer"));

  let typed = $state(untrack(() => here().focus.q ?? ""));
  let waiting: number | undefined;
  let saves = $state<string[]>([]);

  let built = $state<Kit<{ sources: SourceState[] }>>({ state: "reading" });
  let buildProgress = $state(started());
  let builtTimes = $state(0);

  let overview = $state<Kit<Overview | null> | null>(null);
  let overviewFor = "";
  let snapshot = $state<Asked<SnapshotAnswer> | null>(null);
  let snapshotFor = "";
  let matches = $state<Kit<Matches> | null>(null);
  let matchesFor = "";

  const gathered = new Gathered(untrack(() => game));
  const own = new OwnRecords();
  const ownShown = $derived(ownIn(context));

  const indexes = $derived(
    built.state === "ready" && built.value.available
      ? built.value.data.sources
      : [],
  );
  const kitMissing = $derived(
    built.state === "ready" && !built.value.available,
  );
  const found = $derived(
    overview?.state === "ready" && overview.value.available
      ? overview.value.data
      : null,
  );
  const short = $derived(found?.short ? found : own.short);
  const kitShown = $derived(
    (found?.sources ?? []).filter((s) => sourceIn(s.id, context, from)),
  );
  const snapshotShown = $derived(sourceIn(SNAPSHOT, context, from));
  const snapshotFound = $derived(
    snapshot?.state === "ready" && snapshot.value.held && snapshot.value.ok
      ? snapshot.value.data
      : null,
  );
  /** Go to anything's own things, which have no mods or kinds to filter by, so a filter leaves them out. */
  const things = $derived(
    !words || hasFilter(words)
      ? []
      : ownSources(
          gathered.candidates.filter(
            (c) =>
              candidateIn(c, context, from) &&
              // Said once: the person's own records hold every changelog entry, of every repository.
              !(c.kind === "entry" && ownShown && own.sources.length > 0),
          ),
          words,
        ).filter(
          (o) => !(o.kind === "entry" && ownShown && own.sources.length > 0),
        ),
  );
  const thingsFound = $derived(things.filter((o) => o.count > 0));
  /** What was searched and had nothing, said once at the foot. */
  const nothingIn = $derived([
    ...kitShown
      .filter((s) => s.available && s.built && s.count === 0)
      .map((s) => s.title),
    ...things
      .filter((o) => o.count === 0 && kindIn(o.kind, context))
      .map((o) => t(`goto-kind-${o.kind}`)),
  ]);
  const cannot = $derived(kitShown.filter((s) => !s.available));
  const total = $derived(
    kitShown.reduce((n, s) => n + s.count, 0) +
      thingsFound.reduce((n, o) => n + o.count, 0) +
      (ownShown ? own.count : 0) +
      (snapshotShown ? (snapshotFound?.count ?? 0) : 0),
  );
  /** Matches outside the context, so the person knows when widening is worth it. */
  const outside = $derived(
    context === "everywhere"
      ? 0
      : (found?.sources ?? [])
          .filter((s) => !sourceIn(s.id, context, from))
          .reduce((n, s) => n + s.count, 0) +
          (ownShown ? 0 : own.count) +
          (!words || hasFilter(words)
            ? 0
            : ownSources(
                gathered.candidates.filter(
                  (c) => !candidateIn(c, context, from),
                ),
                words,
              ).reduce((n, o) => n + o.count, 0)),
  );

  function chose(next: Record<string, string>, step = false) {
    if (step) go({ ...here(), focus: { ...here().focus, ...next } });
    else setFocus(next);
  }

  /** The overview of the words in the box, whatever list or panel was open. */
  function search() {
    chose({ q: typed.trim(), ...OVERVIEW });
  }

  function typing() {
    window.clearTimeout(waiting);
    waiting = window.setTimeout(() => {
      search();
    }, ASK_AFTER_MS);
  }

  async function build(rebuild: boolean) {
    if (!game) {
      built = {
        state: "ready",
        value: { available: true, data: { sources: [] }, commandLine: "" },
      };
      return;
    }
    // Read again (0.217.0), the counts and matches on screen stay until the new ones are in.
    if (!quietly()) built = { state: "reading" };
    buildProgress = started(t("search-building"));
    built = await buildIndexes(game.id, save, rebuild, (m) => {
      buildProgress = heard(buildProgress, m);
    });
    builtTimes++;
  }

  async function readSaves() {
    if (!game) return;
    const answer = await readGameFiles(game.id, null);
    if (answer.state === "ready")
      saves = answer.files.saves.list.map((s) => s.name);
  }

  // On the person's press the indexes are built from the start, whatever they say of themselves (0.217.0).
  readsAgain(["installed", "game"], (fresh) => {
    if (game) gathered.start();
    return Promise.all([
      build(fresh),
      readSaves(),
      ...(fresh ? [own.build(true, true)] : []),
    ]);
  });

  // Only what changed is read, so it is done each time the page comes back: a record written meanwhile, or a source switched on or off.
  onReturn(() => void own.build(false, true));

  onMount(() => {
    if (game) gathered.start();
    void build(false);
    void own.build(false);
    void readSaves();
    return () => {
      gathered.stop();
      window.clearTimeout(waiting);
    };
  });
  offerKeys({
    scope: "search",
    inDialog: false,
    run: {
      // In Records, and with no game, the list is of the person's own records.
      "search.every": () =>
        chose(
          view === "all" || ownView === OWN_VIEW
            ? OVERVIEW
            : {
                ...OVERVIEW,
                view: context === "records" || !game ? OWN_VIEW : "all",
              },
          true,
        ),
      "search.widen": () => chose({ context: "everywhere" }),
      "search.mode": () =>
        chose({ mode: mode === "letters" ? "words" : "letters" }),
    },
  });

  // The words in the address are the words in the box, when Back or Go to anything changes them.
  $effect(() => {
    const q = words;
    untrack(() => {
      if (q !== typed.trim()) typed = q;
    });
  });

  // The person's own records: their counts, then one list of them.
  $effect(() => own.look(words, mode));
  $effect(() => own.list(ownView, words, mode, source, group, page));

  // Code is searched by Go to anything's own way, a moment after the words settle.
  $effect(() => {
    gathered.searchCode(
      context === "code" || context === "everywhere" ? words : "",
    );
  });

  // The overview: asked again whenever the words, how they match, the context, the save or the indexes change. New indexes alone
  // leave what is on screen until the answer is in.
  $effect(() => {
    const about = `${words}\n${mode}\n${context}\n${save ?? ""}\n`;
    const key = `${about}${builtTimes}`;
    if (!words || !game || built.state === "reading") {
      untrack(() => (overview = null));
      overviewFor = "";
      return;
    }
    if (key === overviewFor) return;
    if (!overviewFor.startsWith(about))
      untrack(() => (overview = { state: "reading" }));
    overviewFor = key;
    void readOverview(game.id, words, mode, context, save).then((answer) => {
      if (overviewFor === key) overview = answer;
    });
  });

  // The held snapshot, only where its context shows it.
  $effect(() => {
    const key = `${words}\n${mode}`;
    if (!words || !looksInside || !snapshotShown) {
      untrack(() => (snapshot = null));
      snapshotFor = "";
      return;
    }
    if (key === snapshotFor) return;
    snapshotFor = key;
    void readSnapshot(words, mode).then((answer) => {
      if (snapshotFor === key) snapshot = answer;
    });
  });

  // One group's matches, or every match, a page at a time.
  $effect(() => {
    const about = `${view}\n${words}\n${mode}\n${source}\n${group}\n${page}\n${save ?? ""}\n`;
    const key = `${about}${builtTimes}`;
    if (!words || !game || view === "overview" || built.state === "reading") {
      untrack(() => (matches = null));
      matchesFor = "";
      return;
    }
    if (key === matchesFor) return;
    if (!matchesFor.startsWith(about))
      untrack(() => (matches = { state: "reading" }));
    matchesFor = key;
    const asked =
      view === "all"
        ? readAll(game.id, words, mode, page, save)
        : readGroup(game.id, words, mode, source, group, page, save);
    void asked.then((answer) => {
      if (matchesFor === key) matches = answer;
    });
  });

  function openGroup(id: string, name: string) {
    chose({ ...OVERVIEW, view: "group", source: id, group: name }, true);
  }

  /** Opens a match of the person's own records in the reading panel, which takes the list's place. */
  function read(match: Match) {
    chose(
      {
        unit: match.unit ?? "",
        spot: String(match.spot ?? 0),
        source: match.source,
      },
      true,
    );
  }

  function openMatch(match: Match) {
    if (!game) return;
    const where = placeOfTarget(game.id, match.target);
    if (where) go(where);
  }

  function editorPlace(match: Match) {
    const target = match.target;
    return game && target.kind === "file"
      ? {
          game: game.id,
          repository: target.repository,
          file: target.path,
          line: target.line,
        }
      : null;
  }

  function sourceTitle(id: string): string {
    return (
      found?.sources.find((s) => s.id === id)?.title ??
      indexes.find((s) => s.id === id)?.title ??
      id
    );
  }

  function openCandidate(candidate: Candidate) {
    go(candidate.place);
  }
</script>

<div class="eyebrow accent">{t("search-kicker")}</div>
<h1>
  {game ? t("search-title", { name: game.name }) : t("search-title-no-game")}
</h1>
<p class="lead">{t(game ? "search-lead" : "search-lead-no-game")}</p>

<div class="box" role="search">
  <label class="words">
    <span class="small muted">{t("search-label")}</span>
    <!-- svelte-ignore a11y_autofocus -->
    <input
      type="search"
      maxlength={MAX_WORDS}
      autocomplete="off"
      spellcheck="false"
      autofocus
      bind:value={typed}
      oninput={typing}
      onkeydown={(event) => {
        if (event.key === "Enter") {
          window.clearTimeout(waiting);
          search();
        }
      }}
    />
  </label>
  <div class="row" role="group" aria-label={t("search-mode-label")}>
    <button
      type="button"
      class="toggle"
      aria-pressed={mode === "words"}
      onclick={() => chose({ mode: "words" })}>{t("search-mode-words")}</button
    >
    <button
      type="button"
      class="toggle"
      aria-pressed={mode === "letters"}
      onclick={() => chose({ mode: "letters" })}
      >{t("search-mode-letters")}</button
    >
  </div>
  <div class="row" role="group" aria-label={t("search-context-label")}>
    {#each CONTEXTS as each (each)}
      <button
        type="button"
        class="toggle"
        aria-pressed={context === each}
        onclick={() => chose({ context: each })}
        >{t(CONTEXT_WORDS[each])}</button
      >
    {/each}
  </div>
  {#if saves.length > 1 && context !== "records"}
    <label class="row small">
      <span class="muted">{t("search-save-label")}</span>
      <select
        value={save ?? ""}
        onchange={(event) =>
          chose({ save: (event.currentTarget as HTMLSelectElement).value })}
      >
        <option value="">{t("search-save-newest")}</option>
        {#each saves as name (name)}
          <option value={name}>{name}</option>
        {/each}
      </select>
    </label>
  {/if}
  <p class="small muted">
    {t(context === "records" ? "own-search-filters" : "search-filters-how")}
  </p>
</div>

{#if built.state === "reading"}
  <ProgressBar progress={buildProgress} fallback={t("search-building")} />
{:else if built.state === "failed"}
  <FailurePanel failure={built.failure} onretry={() => void build(false)} />
{:else if built.state === "browser"}
  <p class="said">{t("search-browser")}</p>
{:else if kitMissing}
  <p class="said">{t("search-kit-missing")}</p>
{/if}

{#if own.built.state === "reading"}
  <ProgressBar progress={own.progress} fallback={t("own-search-building")} />
{:else if own.built.state === "failed"}
  <FailurePanel
    failure={own.built.failure}
    onretry={() => void own.build(false)}
  />
{/if}

{#if !words}
  <p class="said muted">{t("search-empty")}</p>
{:else if ownView && unit}
  {#key unit}
    <OwnReading
      {source}
      {unit}
      {spot}
      game={game?.id ?? null}
      onback={() =>
        chose(
          { unit: "", spot: "", source: ownView === OWN_VIEW ? "" : source },
          true,
        )}
      onspot={(next) => chose({ spot: String(next) })}
    />
  {/key}
{:else if ownView}
  <OwnMatches
    {own}
    title={ownView === OWN_VIEW
      ? t("own-search-every")
      : t("search-group-title", {
          source: own.title(source),
          group: group || t("own-search-no-repository"),
        })}
    every={ownView === OWN_VIEW}
    game={game?.id ?? null}
    onback={() => chose(OVERVIEW, true)}
    onpage={(next) => chose({ page: String(next) })}
    onread={read}
  />
{:else if view !== "overview"}
  <section class="view" aria-labelledby="search-matches">
    <button type="button" class="action" onclick={() => chose(OVERVIEW, true)}
      >{t("search-back-overview")}</button
    >
    <h2 id="search-matches">
      {view === "all"
        ? t("search-every-title")
        : t("search-group-title", {
            source: sourceTitle(source),
            group: groupShown(group, t("search-no-mod")),
          })}
    </h2>
    {#if !matches || matches.state === "reading"}
      <Placeholder shape="rows" rows={6} />
    {:else if matches.state === "failed"}
      <FailurePanel
        failure={matches.failure}
        onretry={() => (matchesFor = "")}
      />
    {:else if matches.state === "ready" && matches.value.available}
      {@const list = matches.value.data}
      <p class="small muted">
        {t("search-matches-count", { count: list.count, ms: list.ms })}
      </p>
      <ul class="matches">
        {#each list.items as match, index (index)}
          {@const opens = placeOfTarget(gameId, match.target)}
          <li>
            {#if opens}
              <button
                type="button"
                class="action match"
                onclick={() => openMatch(match)}
                ><Marked text={match.name} spans={match.marks.name} /></button
              >
            {:else}
              <span class="name"
                ><Marked text={match.name} spans={match.marks.name} /></span
              >
            {/if}
            {#if match.label}
              <span
                ><Marked text={match.label} spans={match.marks.label} /></span
              >
            {/if}
            <span class="small muted">
              {view === "all"
                ? `${sourceTitle(match.source)} · `
                : ""}{match.kind}
              · {groupShown(match.group, t("search-no-mod"))}</span
            >
            {#if match.text}
              <p class="small">
                <Marked text={match.text} spans={match.marks.text} />
              </p>
            {/if}
            {#if editorPlace(match)}
              <OpenInEditor place={editorPlace(match)} />
            {/if}
          </li>
        {/each}
      </ul>
      <Pager
        page={list.page}
        pages={list.pages}
        first={list.count ? (list.page - 1) * list.per + 1 : 0}
        last={(list.page - 1) * list.per + list.items.length}
        total={list.count}
        plain
        label={t("search-matches-label")}
        onchange={(next) => chose({ page: String(next) })}
      />
    {/if}
  </section>
{:else}
  <section class="view" aria-labelledby="search-overview">
    <h2 id="search-overview">
      {t("search-overview-title", { words, count: total })}
    </h2>
    <div class="row">
      {#if context !== "everywhere"}
        <button
          type="button"
          class="action"
          onclick={() => chose({ context: "everywhere" })}
          >{t("search-widen", { count: outside })}</button
        >
      {/if}
      {#if kitShown.length > 0}
        <button
          type="button"
          class="action"
          onclick={() => chose({ ...OVERVIEW, view: "all" }, true)}
          >{t("search-every")}</button
        >
      {/if}
    </div>
    {#if short}
      <p class="said small">
        {short.dropped.length ? t("search-short-letters") : t("search-short")}
      </p>
    {/if}
    {#if overview?.state === "reading"}
      <Placeholder shape="rows" rows={4} />
    {:else if overview?.state === "failed"}
      <FailurePanel
        failure={overview.failure}
        onretry={() => (overviewFor = "")}
      />
    {/if}

    {#each kitShown.filter((s) => s.available && (!s.built || s.count > 0)) as each (each.id)}
      <section class="source" aria-labelledby={`search-source-${each.id}`}>
        <h3 id={`search-source-${each.id}`}>
          {t("search-source-count", { title: each.title, count: each.count })}
        </h3>
        {#if !each.built}
          <p class="small muted">{t("search-not-built")}</p>
        {:else}
          <ul class="groups">
            {#each each.groups as row (row.name)}
              <li>
                <button
                  type="button"
                  class="action"
                  onclick={() => openGroup(each.id, row.name)}
                  >{groupShown(row.name, t("search-no-mod"))}</button
                >
                <span class="count">{row.count}</span>
              </li>
            {/each}
          </ul>
          {#if each.moreGroups}
            <p class="small muted">
              {t("search-more-groups", { count: each.moreGroups })}
            </p>
          {/if}
        {/if}
      </section>
    {/each}

    {#if ownShown}
      <OwnOverview
        {own}
        onopen={openGroup}
        onevery={() => chose({ ...OVERVIEW, view: OWN_VIEW }, true)}
      />
    {/if}

    {#if snapshotShown && looksInside}
      <section class="source" aria-labelledby="search-source-snapshot">
        <h3 id="search-source-snapshot">
          {t("search-source-count", {
            title: t("search-snapshot-title"),
            count: snapshotFound?.count ?? 0,
          })}
        </h3>
        {#if snapshot?.state === "ready" && !snapshot.value.held}
          <p class="small muted">
            {t("search-snapshot-none")}
            <button
              type="button"
              class="action"
              onclick={() => go(place("explorer", gameId, {}))}
              >{t("search-snapshot-open")}</button
            >
          </p>
        {:else if snapshot?.state === "ready" && !snapshot.value.ok}
          <p class="small said">
            {t("search-snapshot-failed", {
              reason: snapshot.value.error ?? "",
            })}
          </p>
        {:else if snapshotFound}
          <ul class="groups">
            {#each snapshotFound.types.slice(0, KINDS_SHOWN) as kind (kind.type + kind.module)}
              <li>
                <button
                  type="button"
                  class="action"
                  onclick={() => go(snapshotPlace(gameId, kind.type))}
                  ><Marked text={kind.type} spans={kind.marks} /></button
                >
                <span class="small muted">{kind.owner}</span>
                <span class="count">{kind.count}</span>
              </li>
            {/each}
          </ul>
          {#if snapshotFound.described.length > 0}
            <p class="small muted">{t("search-snapshot-described")}</p>
            <ul class="groups">
              {#each snapshotFound.described.slice(0, KINDS_SHOWN) as one, index (index)}
                <li>
                  <button
                    type="button"
                    class="action"
                    onclick={() => go(snapshotPlace(gameId, one.type, words))}
                    >{one.type}</button
                  >
                  <span class="small"
                    ><Marked text={one.summary} spans={one.marks} /></span
                  >
                </li>
              {/each}
            </ul>
          {/if}
        {/if}
      </section>
    {:else if snapshotShown && game && context === "everywhere"}
      <p class="small muted">{t("search-snapshot-not-here")}</p>
    {/if}

    {#each thingsFound as each (each.kind)}
      <section class="source" aria-labelledby={`search-own-${each.kind}`}>
        <h3 id={`search-own-${each.kind}`}>
          {t("search-source-count", {
            title: t(`goto-kind-${each.kind}`),
            count: each.count,
          })}
        </h3>
        {#if each.groups.length > 1}
          <p class="small muted">
            {each.groups
              .map(
                (g) =>
                  `${groupShown(g.name, t("search-no-group"))}: ${g.count}`,
              )
              .join(" · ")}
          </p>
        {/if}
        <ul class="groups">
          {#each each.matches.slice(0, OWN_SHOWN) as candidate, index (index)}
            <li>
              <button
                type="button"
                class="action"
                onclick={() => openCandidate(candidate)}
                >{candidate.label}</button
              >
              {#if candidate.detail}
                <span class="small muted">{candidate.detail}</span>
              {/if}
            </li>
          {/each}
        </ul>
        {#if each.count > OWN_SHOWN}
          <p class="small muted">
            {t("search-own-more", { count: each.count - OWN_SHOWN })}
          </p>
        {/if}
      </section>
    {/each}
    {#if context !== "records" && (gathered.reading || gathered.searchingCode)}
      <p class="small muted">{t("search-gathering")}</p>
    {/if}

    {#if nothingIn.length > 0}
      <p class="small muted foot">
        {t("search-nothing-in", { sources: nothingIn.join(", ") })}
      </p>
    {/if}
    {#each cannot as each (each.id)}
      <p class="small muted">
        {t("search-cannot", { title: each.title, reason: each.reason ?? "" })}
      </p>
    {/each}
  </section>
{/if}

{#if indexes.length > 0 && context !== "records"}
  <section class="ages" aria-labelledby="search-indexes">
    <h2 id="search-indexes">{t("search-indexes-title")}</h2>
    <ul>
      {#each indexes as each (each.id)}
        <li class="small">
          {#if !each.available}
            {t("search-cannot", {
              title: each.title,
              reason: each.reason ?? "",
            })}
          {:else if each.state === "failed"}
            {t("search-index-failed", {
              title: each.title,
              reason: each.reason ?? "",
            })}
          {:else}
            {t("search-index-age", {
              title: each.title,
              count: each.entries ?? 0,
              when: formatWhen(each.builtAt ?? null),
            })}
          {/if}
        </li>
      {/each}
    </ul>
    <button type="button" class="action" onclick={() => void build(true)}
      >{t("search-build-again")}</button
    >
  </section>
{/if}

<style>
  .box {
    display: grid;
    gap: 8px;
    margin-block: 12px;
  }

  .words {
    display: grid;
    gap: 2px;
  }

  .words input,
  select {
    min-height: var(--control-min);
    font-size: var(--type-lead);
    padding: 6px 8px;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .view {
    margin-block: 12px;
    overflow-wrap: anywhere;
  }

  h2 {
    margin: 0 0 8px;
    font-size: var(--type-lead);
  }

  h3 {
    margin: 14px 0 4px;
    font-size: var(--type-body);
  }

  .groups,
  .matches {
    margin: 4px 0;
    padding-inline-start: 0;
    list-style: none;
  }

  .groups li,
  .matches li {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: baseline;
    padding: 2px 0;
  }

  .matches li {
    padding: 6px 0;
    border-bottom: 1px solid var(--colour-line);
  }

  .matches p {
    flex-basis: 100%;
    margin: 2px 0 0;
  }

  .count {
    font-variant-numeric: tabular-nums;
    color: var(--colour-text-muted);
  }

  .match,
  .name {
    font-weight: 600;
    text-align: start;
  }

  .foot {
    margin-top: 14px;
  }

  .ages {
    margin-block: 18px;
  }

  .ages ul {
    margin: 4px 0 8px;
    padding-inline-start: 20px;
  }
</style>
