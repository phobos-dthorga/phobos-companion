<script lang="ts">
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import { matchesFilter } from "../shell/filter";
  import FilterBox from "../shell/FilterBox.svelte";
  import Pager from "../shell/Pager.svelte";
  import { pageHolding, pageOf, type Paged } from "../shell/paging";
  import { go } from "../navigation/navigation.svelte";
  import { reveal } from "../shell/reveal";
  import { thisPage } from "../shell/thisPage.svelte";
  import { isText, keepEach } from "../unfinished/keepUnfinished.svelte";
  import { untrack } from "svelte";
  import { onMount } from "svelte";
  import { readList } from "../performance/desktopClient";
  import { recordingsForRow } from "../performance/presentation";
  import type { Summary } from "../performance/types";
  import { pageServes } from "../home/kinds";
  import { place as placeOn } from "../navigation/place";
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import { nameOf } from "../notes/notes";
  import AskSession from "../notes/AskSession.svelte";
  import GuideLink from "../guide/GuideLink.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import KeptNote from "../shell/KeptNote.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { started } from "../shell/progress";
  import {
    keptTestCode,
    keptTestLists,
    readTestCode,
    readTestLists,
    recordKeyDecision,
    recordVerdict,
  } from "./desktopClient";
  import { codeOfRow, type CodePlace } from "./links";
  import { forgetAccount, lineOf } from "../known/known.svelte";
  import StatementLine from "../known/StatementLine.svelte";
  import type { Thing } from "../known/types";
  import OpenInEditor from "../editors/OpenInEditor.svelte";
  import {
    concerns,
    DECISION_WORDS,
    faultsOf,
    formatDay,
    howOften,
    lastSighting,
    LOOKS_A_SITTING,
    OFTEN_WORDS,
    onlyWordsLeft,
    onShelf,
    partsSummary,
    shelfCount,
    shelfOf,
    SHELF_WORDS,
    SHELVES,
    spotRows,
    steps,
    takenBack,
    VERDICT_WORDS,
    yours,
    YOURS_WORDS,
    type Shelf,
  } from "./presentation";
  import type {
    DecisionWord,
    SpotCheck,
    TestList,
    TestRow,
    TestsReading,
    Unrowed,
    VerdictWord,
  } from "./types";

  const { here, setFocus, keepWhile, readsAgain, quietly, locked } = thisPage();

  let { game }: { game: GameHome } = $props();
  /** Ctrl + F's filter over every shelf's rows (0.110.0). */
  let filterText = $state("");

  let reading = $state<TestsReading>({ state: "reading" });
  let shelf = $state<Shelf>("seen");
  /** Rows a page, on each repository's list; back to the first page when the shelf changes. */
  const ROWS_PER_PAGE = 25;
  const perPage = (which: Shelf) =>
    which === "look" ? LOOKS_A_SITTING : ROWS_PER_PAGE;
  let rowPages = $state<Record<string, number>>({});
  let noting = $state<string | null>(null);
  let notes = $state<Record<string, string>>({});
  let busy = $state<string | null>(null);
  // A verdict on its way, or a note typed and not sent.
  keepWhile(
    () => busy !== null || (noting !== null && !!notes[noting]?.trim()),
  );
  keepEach<string>({
    scope: () => `test/${game.id}`,
    read: () =>
      Object.fromEntries(
        Object.entries(notes).filter(([, words]) => words?.trim()),
      ),
    about: (key) => t("unfinished-test", { row: key }),
    words: (words) => words,
    bring: (key, words) => {
      if (words === null) {
        delete notes[key];
        if (noting === key) noting = null;
      } else {
        notes[key] = words;
        noting = key;
      }
    },
    whole: isText,
    focus: (key) => ({
      repository: key.slice(0, key.lastIndexOf("/")),
      row: key.slice(key.lastIndexOf("/") + 1),
    }),
  });
  let said = $state("");
  /** Where each repository's code notes its rows (kit 1.36.0), read after the lists; missing while read or when it fails. */
  let code = $state<Record<string, CodePlace[]>>({});

  /**
   * When the lists on screen were read, while they are the last answer kept and a fresh one is coming (0.116.0; the owner's choice
   * of 28 Nov 2026, "Old at once, then fresh"); null once the fresh answer is in. Every verdict and decision waits for it.
   */
  let keptAt = $state<KeptMark | null>(null);

  function firstShelf(lists: TestList[]): Shelf {
    return (
      SHELVES.find((s) => s !== "unrowed" && shelfCount(lists, s) > 0) ??
      "waiting"
    );
  }

  async function load() {
    // Read again on coming back (0.210.0): what is on screen stays, and its verdicts wait, until the answer is in.
    if (quietly()) {
      const fresh = await readTestLists(game.id);
      // A failure is shown as well: what was there may no longer be so.
      reading = fresh;
      if (fresh.state === "ready")
        for (const list of fresh.lists) void readCode(list.repository);
      return;
    }
    keptAt = null;
    reading = { state: "reading" };
    const kept = await toShowAtOnce(keptTestLists(game.id));
    if (kept && kept.reading.state === "ready" && reading.state === "reading") {
      reading = kept.reading;
      keptAt = kept;
      shelf = firstShelf(kept.reading.lists);
    }
    const fresh = await readTestLists(game.id);
    // The shelf chosen from the kept answer stays, so the page never jumps under the person reading it.
    if (fresh.state === "ready" && keptAt === null)
      shelf = firstShelf(fresh.lists);
    reading = fresh;
    keptAt = null;
    if (fresh.state === "ready")
      for (const list of fresh.lists) void readCode(list.repository);
  }

  /** Where a repository's code notes its rows: as kept at once, then fresh. */
  async function readCode(repository: string) {
    const kept = await toShowAtOnce(keptTestCode(game.id, repository));
    if (kept && kept.reading.state === "ready" && !(repository in code))
      code = { ...code, [repository]: kept.reading.code.places };
    const answer = await readTestCode(game.id, repository);
    if (answer.state === "ready")
      code = { ...code, [repository]: answer.code.places };
  }

  /** Records a decision on a note no row names, then shows it at once; the host's answer decides whether it stands. */
  async function decide(list: TestList, item: Unrowed, decision: DecisionWord) {
    if (keptAt !== null) return;
    const key = `${list.repository}/${item.key}`;
    busy = key;
    const answer = await recordKeyDecision(
      game.id,
      list.repository,
      item.key,
      decision,
      "",
    );
    busy = null;
    if (answer.state === "failed") {
      said = t("tests-decision-failed", { key: item.key });
      reading = { state: "failed", failure: answer.failure };
      return;
    }
    item.decision = decision === "cleared" ? null : decision;
    said = t(DECISION_WORDS[decision], { key: item.key });
  }

  /**
   * Records a verdict, then shows it at once; the host's answer decides whether it stands. `spot` when it answers the week's spot
   * check (0.219.0): a "no" there takes back other rows too, so the lists are read again.
   */
  async function judge(
    list: TestList,
    row: TestRow,
    verdict: VerdictWord,
    spot = false,
  ) {
    if (keptAt !== null) return;
    const key = `${list.repository}/${row.id}`;
    busy = key;
    const note = verdict === "cleared" ? "" : (notes[key] ?? "").trim();
    const answer = await recordVerdict(
      game.id,
      list.repository,
      row.id,
      verdict,
      note,
      spot ? (row.standing?.way ?? null) : null,
    );
    busy = null;
    if (answer.state === "failed") {
      said = t("tests-record-failed", { row: row.id });
      reading = { state: "failed", failure: answer.failure };
      return;
    }
    const back = row.standing?.by_owner ?? false;
    // What was joined before this verdict no longer stands: the list's line goes, and the panel reads its row again.
    row.line = null;
    forgetAccount(game.id, rowThing(list.repository, row.id));
    if (verdict === "cleared") {
      row.verdict = null;
      row.pending = null;
    } else if (verdict === "taken-back") {
      row.standing = takenBack(row);
    } else {
      row.verdict = { verdict, time: answer.recorded.time, note };
      row.pending = verdict;
    }
    noting = null;
    if (note) delete notes[key];
    said = t(VERDICT_WORDS[verdict].recorded, { row: row.id });
    if (spot && list.spot_check) {
      list.spot_check.rows = list.spot_check.rows.filter((id) => id !== row.id);
      list.spot_check.answered += 1;
    }
    // Only the kit knows what stands once a take-back is undone, and which rows a no in the spot check took with it.
    if ((verdict === "cleared" && back) || (spot && verdict === "taken-back")) {
      const fresh = await readTestLists(game.id);
      if (fresh.state === "ready") reading = fresh;
    }
  }

  onMount(load);
  readsAgain(["repositories"], load);

  /** Performance recordings kept for the game (0.119.0, B9), so a row names those made for it. */
  let recordings = $state<Summary[]>([]);
  onMount(() => {
    if (!pageServes(game.kind, "performance")) return;
    void readList(game.id).then((answer) => {
      if (answer.state === "ready") recordings = answer.recordings;
    });
  });

  const rowThing = (repository: string, id: string): Thing => ({
    kind: "rows",
    repository,
    id,
  });

  /** A row pressed here for About this: it is on screen, so nothing moves. */
  let pressedRow: string | null = null;
  function aboutRow(repository: string, row: string) {
    pressedRow = `row-${repository}/${row}`;
    setFocus({ repository, row });
  }

  /** A row the place names is scrolled to and outlined once the lists are read. */
  const focusRow = $derived(
    here().focus.repository && here().focus.row
      ? `row-${here().focus.repository}/${here().focus.row}`
      : null,
  );
  $effect(() => {
    if (focusRow && reading.state === "ready")
      untrack(() => {
        if (pressedRow === focusRow) return;
        pressedRow = null;
        // A row on another shelf is shown on its own shelf first.
        const { repository, row } = here().focus;
        const found =
          reading.state === "ready"
            ? reading.lists
                .find((l) => l.repository === repository)
                ?.rows.find((r) => r.id === row)
            : undefined;
        if (found && reading.state === "ready") {
          shelf = shelfOf(found);
          const list = reading.lists.find((l) => l.repository === repository);
          const index = list
            ? onShelf(list.rows, shelf).findIndex((r) => r.id === row)
            : -1;
          if (list && index >= 0)
            rowPages = {
              ...rowPages,
              [list.repository]: pageHolding(index, perPage(shelf)),
            };
        }
        void reveal(focusRow);
      });
  });

  /** The Code map, at a thing that notes this row. */
  function openCode(repository: string, node: string) {
    go({
      page: "codemap",
      game: game.id,
      focus: { repository, node },
      dialog: null,
    });
  }

  /** What to start asking about a row: why it failed, what a warning means, or how to test it. */
  function askKey(row: TestRow): string {
    if (row.verdict?.verdict === "failed") return "tests-ask-failed-question";
    return concerns(row).length > 0
      ? "tests-ask-concern-question"
      : "tests-ask-question";
  }
</script>

<div class="eyebrow accent">{t("tests-kicker")}</div>
<h1>{t("tests-title", { game: game.name })}</h1>
<p class="lead">
  {game.kind === "tools" ? t("tests-lead-tools") : t("tests-lead")}
</p>

<p class="status" role="status" aria-live="polite">{said}</p>

{#if reading.state === "reading"}
  <ProgressBar progress={started()} fallback={t("tests-reading")} />
  <Placeholder shape="rows" rows={6} />
{:else if reading.state === "browser"}
  <p class="muted">{t("tests-browser")}</p>
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else if reading.lists.length === 0}
  <p class="lead">{t("tests-none", { game: game.name })}</p>
  <GuideLink entry="task-repository-ready" words={t("guide-ready-link")} />
{:else}
  {@const lists = reading.lists}
  {#if keptAt}
    <KeptNote kept={keptAt} fallback={t("tests-reading")} />
  {/if}
  <div class="toggles" role="group" aria-label={t("tests-shelves-label")}>
    {#each SHELVES as which (which)}
      <button
        type="button"
        class="toggle"
        aria-pressed={shelf === which}
        onclick={() => {
          shelf = which;
          rowPages = {};
        }}
      >
        {t(SHELF_WORDS[which].label, { count: shelfCount(lists, which) })}
      </button>
    {/each}
  </div>
  <p class="muted shelf-note">{t(SHELF_WORDS[shelf].note)}</p>
  <FilterBox bind:value={filterText} label={t("tests-filter")} />

  {#each lists as list (list.repository)}
    {@const rows = onShelf(list.rows, shelf).filter((row) =>
      matchesFilter(
        [row.id, row.title, row.section, ...Object.values(row.cells)],
        filterText,
      ),
    )}
    {@const pagedRows = pageOf(
      rows,
      rowPages[list.repository] ?? 1,
      perPage(shelf),
    )}
    {#if lists.length > 1}
      <h2 class="repository">{list.repository}</h2>
    {/if}
    {#if shelf === "accepted" && list.spot_check}
      {@render spotCheck(list, list.spot_check)}
    {/if}
    {#if shelf === "back" && (list.own_errors ?? []).length > 0}
      <section class="spot" aria-labelledby={`errors-${list.repository}`}>
        <h3 id={`errors-${list.repository}`}>{t("tests-errors-heading")}</h3>
        <ul>
          {#each list.own_errors ?? [] as error, index (index)}
            <li>
              {t("tests-errors-line", {
                method: error.method,
                made: `${error.mod} ${error.version}`.trim(),
                day: formatDay(error.last),
                text: error.text,
              })}
            </li>
          {/each}
        </ul>
      </section>
    {/if}
    {#if shelf === "unrowed"}
      {#if (list.unrowed ?? []).length === 0}
        <p class="muted">{t("tests-shelf-empty")}</p>
      {:else}
        <ol class="rows">
          {#each list.unrowed as item (item.key)}
            <li>
              <article class="row" aria-label={item.key} data-ask>
                <h3 class="key">{item.key}</h3>
                <p class="muted section">
                  {t("tests-unrowed-line", {
                    count: item.count,
                    day: formatDay(item.last),
                    detail: item.detail || "—",
                  })}
                </p>
                {#if item.decision === "make-row"}
                  <p class="verdict">{t("tests-unrowed-asked")}</p>
                {:else if item.decision === "no-row"}
                  <p class="verdict">{t("tests-unrowed-none")}</p>
                {/if}
                <div class="buttons">
                  {#if item.decision}
                    <button
                      type="button"
                      class="action"
                      disabled={busy !== null || keptAt !== null || locked()}
                      onclick={() => decide(list, item, "cleared")}
                    >
                      {t("tests-action-undo")}
                    </button>
                  {:else}
                    <button
                      type="button"
                      class="verdict-button"
                      disabled={busy !== null || keptAt !== null || locked()}
                      onclick={() => decide(list, item, "make-row")}
                    >
                      {t("tests-action-make-row")}
                    </button>
                    <button
                      type="button"
                      class="verdict-button"
                      disabled={busy !== null || keptAt !== null || locked()}
                      onclick={() => decide(list, item, "no-row")}
                    >
                      {t("tests-action-no-row")}
                    </button>
                  {/if}
                  <AskSession
                    about={t("tests-ask-unrowed", { key: item.key })}
                    question={t("tests-ask-unrowed-question")}
                  />
                </div>
              </article>
            </li>
          {/each}
        </ol>
      {/if}
    {:else if rows.length === 0}
      <p class="muted">{t("tests-shelf-empty")}</p>
    {:else}
      {@render rowPager(list.repository, pagedRows)}
      <ol class="rows">
        {#each pagedRows.items as row (row.id)}
          {@const key = `${list.repository}/${row.id}`}
          {@const seen = lastSighting(row)}
          {@const often = howOften(row.steady)}
          {@const what = steps(row)}
          {@const parts = partsSummary(row)}
          {@const worries = concerns(row)}
          {@const noted = codeOfRow(code[list.repository] ?? [], row.id)}
          <li>
            <article class="row" aria-labelledby={`row-${key}`} data-ask>
              <h3 id={`row-${key}`}>
                <span class="number">{row.id}</span>
                {row.title}
              </h3>
              <p class="muted section">{row.section}</p>
              <p class="known-line">
                <StatementLine
                  line={lineOf(
                    game.id,
                    rowThing(list.repository, row.id),
                    row.line ?? null,
                  )}
                  name={t("about-thing-row", { id: row.id })}
                  current={focusRow === `row-${key}`}
                  onabout={() => aboutRow(list.repository, row.id)}
                />
              </p>
              {#if row.verdict}
                <p
                  class="verdict"
                  class:failed={row.verdict.verdict === "failed"}
                >
                  {t(VERDICT_WORDS[row.verdict.verdict].shown, {
                    day: formatDay(row.verdict.time),
                  })}
                  {#if row.verdict.note}<span class="note"
                      >“{row.verdict.note}”</span
                    >{/if}
                </p>
              {/if}
              {#if row.standing?.way && !row.verdict}
                <p class="seen">
                  {t(
                    row.standing.way === "proof"
                      ? "tests-way-proof"
                      : "tests-way-often",
                    {
                      made: `${row.standing.mod} ${row.standing.version}`.trim(),
                      day: formatDay(row.standing.last),
                    },
                  )}
                </p>
              {/if}
              {#if row.standing?.by_owner && !row.verdict}
                <p class="seen">{t("tests-took-back")}</p>
              {/if}
              {#if faultsOf(row).length > 0 && !row.verdict}
                <div class="concerns">
                  <p class="concerns-heading">
                    <span aria-hidden="true">⚠</span>
                    {t("tests-back-heading")}
                  </p>
                  <ul>
                    {#each faultsOf(row) as fault, index (index)}
                      <li>
                        {t("tests-back-line", {
                          day: formatDay(fault.time),
                          made:
                            `${fault.mod} ${fault.version}`.trim() || "none",
                          text: fault.text,
                        })}
                      </li>
                    {/each}
                  </ul>
                </div>
              {/if}
              {#if seen}
                <p class="seen">
                  {t("tests-seen", {
                    day: formatDay(seen.last),
                    detail: seen.detail || "—",
                    made: `${seen.mod} ${seen.version}`.trim(),
                  })}
                </p>
              {/if}
              {#if often}
                <p class="seen">
                  {t(OFTEN_WORDS[often.where], {
                    notes: often.notes,
                    days: often.days,
                    count: often.count,
                  })}
                  {#if row.steady?.often}
                    {t("tests-often-reached")}
                  {/if}
                </p>
              {/if}
              {#if parts}
                <p class="parts">
                  {t("tests-parts-seen", {
                    count: parts.seen.length,
                    total: parts.total,
                    names: parts.seen.join(", ") || t("tests-parts-none"),
                  })}
                  {#if parts.missing.length > 0}
                    {t("tests-parts-missing", {
                      names: parts.missing.join(", "),
                    })}
                  {/if}
                </p>
              {/if}
              {#if noted.length > 0}
                <div class="noted">
                  <span class="muted">{t("tests-noted-in")}</span>
                  {#each noted as where (where.thing.id)}
                    <button
                      type="button"
                      class="action"
                      onclick={() => openCode(list.repository, where.thing.id)}
                      >{t("tests-noted-thing", {
                        name: where.thing.name,
                        file: where.file,
                        line: where.line,
                      })}</button
                    >
                    <OpenInEditor
                      place={{
                        game: game.id,
                        repository: list.repository,
                        file: where.file,
                        line: where.line,
                      }}
                    />
                  {/each}
                </div>
              {/if}
              {#if recordingsForRow(recordings, row.id).length > 0}
                <div class="noted">
                  <span class="muted">{t("tests-recordings")}</span>
                  {#each recordingsForRow(recordings, row.id) as made (made.recording)}
                    <button
                      type="button"
                      class="action"
                      onclick={() =>
                        go(
                          placeOn("performance", game.id, {
                            recording: made.recording,
                          }),
                        )}>{made.label} · {made.recorded_at}</button
                    >
                  {/each}
                </div>
              {/if}
              {#if (row.kinds ?? []).length > 0}
                <p class="muted kinds">
                  {t("tests-kinds", { kinds: (row.kinds ?? []).join(", ") })}
                </p>
              {/if}
              {#if worries.length > 0}
                <div class="concerns">
                  <p class="concerns-heading">
                    <span aria-hidden="true">⚠</span>
                    {t("tests-concerns-heading")}
                  </p>
                  <ul>
                    {#each worries as worry, index (index)}
                      <li>
                        {#if worry.kind === "off"}
                          {t("tests-concern-off", {
                            part: worry.part || t("tests-the-row"),
                            saw: worry.saw || t("tests-no-figures"),
                            expects: worry.expects,
                          })}
                        {:else if worry.kind === "stale"}
                          {t("tests-concern-stale", {
                            part: worry.part || t("tests-the-row"),
                            version: worry.version,
                          })}
                        {:else if worry.kind === "fault"}
                          {t("tests-concern-fault", {
                            part: worry.part || t("tests-the-row"),
                          })}
                        {:else}
                          {t("tests-concern-order", {
                            rule: worry.rule,
                            on: worry.on,
                            day: formatDay(worry.time),
                            detail: worry.detail,
                          })}
                        {/if}
                      </li>
                    {/each}
                  </ul>
                </div>
              {/if}
              {#if shelf === "look" && yours(row).length > 0}
                {@render yoursToJudge(row)}
              {/if}
              <dl>
                <dt>{t("tests-what-to-do")}</dt>
                <dd>{what.todo}</dd>
                <dt>{t("tests-what-passes")}</dt>
                <dd>{what.passes}</dd>
              </dl>
              {#if noting === key}
                <label class="note-field">
                  {t("tests-note-label")}
                  <input type="text" maxlength="300" bind:value={notes[key]} />
                </label>
              {/if}
              <div class="buttons">
                <button
                  type="button"
                  class="verdict-button passed"
                  disabled={busy !== null || keptAt !== null || locked()}
                  onclick={() => judge(list, row, "passed")}
                >
                  <span aria-hidden="true">✓</span>
                  {t("tests-action-passed")}
                </button>
                <button
                  type="button"
                  class="verdict-button failed"
                  disabled={busy !== null || keptAt !== null || locked()}
                  onclick={() => judge(list, row, "failed")}
                >
                  <span aria-hidden="true">✕</span>
                  {t("tests-action-failed")}
                </button>
                {#if row.standing?.way && !row.verdict}
                  <button
                    type="button"
                    class="action"
                    disabled={busy !== null || keptAt !== null || locked()}
                    onclick={() => judge(list, row, "taken-back")}
                  >
                    {t("tests-action-take-back")}
                  </button>
                {/if}
                {#if noting !== key}
                  <button
                    type="button"
                    class="action"
                    onclick={() => (noting = key)}
                  >
                    {t("tests-action-note")}
                  </button>
                {/if}
                {#if row.verdict || row.standing?.by_owner}
                  <button
                    type="button"
                    class="action"
                    disabled={busy !== null || keptAt !== null || locked()}
                    onclick={() => judge(list, row, "cleared")}
                  >
                    {t("tests-action-undo")}
                  </button>
                {/if}
                <AskSession
                  about={t("tests-ask", {
                    row: row.id,
                    title: nameOf(row.title),
                  })}
                  question={t(askKey(row))}
                />
              </div>
            </article>
          </li>
        {/each}
      </ol>
      {@render rowPager(list.repository, pagedRows)}
    {/if}
  {/each}
  <p class="muted how">{t("tests-how-written")}</p>
{/if}

{#snippet yoursToJudge(row: TestRow)}
  <div class="mine">
    <p class="concerns-heading">{t("tests-yours-heading")}</p>
    <ul>
      {#each yours(row) as [claim, kind] (claim)}
        <li>{t(YOURS_WORDS[kind], { claim })}</li>
      {/each}
    </ul>
  </div>
{/snippet}

{#snippet spotCheck(list: TestList, check: SpotCheck)}
  {@const left = spotRows(list)}
  <section class="spot" aria-labelledby={`spot-${list.repository}`}>
    <h3 id={`spot-${list.repository}`}>
      {t("tests-spot-heading", {
        left: left.length,
        total: left.length + check.answered,
      })}
    </h3>
    {#if check.stopped}
      <p>
        {t("tests-spot-stopped", {
          no: check.recent.no,
          asked: check.recent.asked,
        })}
      </p>
    {/if}
    {#if left.length === 0}
      <p>{t("tests-spot-done")}</p>
    {:else}
      <p class="muted">{t("tests-spot-why")}</p>
      <ol class="rows">
        {#each left as row (row.id)}
          {@const what = steps(row)}
          <li>
            <article
              class="row"
              aria-labelledby={`spot-${list.repository}/${row.id}`}
              data-ask
            >
              <h4 id={`spot-${list.repository}/${row.id}`}>
                <span class="number">{row.id}</span>
                {row.title}
              </h4>
              {#if onlyWordsLeft(row)}
                {@render yoursToJudge(row)}
                <p class="muted">{t("tests-spot-words")}</p>
              {/if}
              <dl>
                <dt>{t("tests-what-to-do")}</dt>
                <dd>{what.todo}</dd>
                <dt>{t("tests-what-passes")}</dt>
                <dd>{what.passes}</dd>
              </dl>
              <div class="buttons">
                <button
                  type="button"
                  class="verdict-button passed"
                  disabled={busy !== null || keptAt !== null || locked()}
                  onclick={() => judge(list, row, "passed", true)}
                >
                  <span aria-hidden="true">✓</span>
                  {t("tests-spot-yes")}
                </button>
                <button
                  type="button"
                  class="verdict-button failed"
                  disabled={busy !== null || keptAt !== null || locked()}
                  onclick={() => judge(list, row, "taken-back", true)}
                >
                  <span aria-hidden="true">✕</span>
                  {t("tests-spot-no")}
                </button>
              </div>
            </article>
          </li>
        {/each}
      </ol>
    {/if}
  </section>
{/snippet}

{#snippet rowPager(repository: string, paged: Paged<TestRow>)}
  <Pager
    page={paged.page}
    pages={paged.pages}
    first={paged.first}
    last={paged.last}
    total={paged.total}
    label={t("tests-pages", { repository })}
    onchange={(page) => (rowPages = { ...rowPages, [repository]: page })}
  />
{/snippet}

<style>
  .status {
    min-height: 1.5em;
    margin-block: 8px;
    font-weight: 600;
    color: var(--colour-observed);
  }

  .shelf-note {
    margin-block: 8px 16px;
    font-size: var(--type-small);
  }

  .repository {
    margin-block: 20px 8px;
    font-family: var(--font-display);
    font-size: 1.25rem;
  }

  .rows {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .row {
    padding: 16px 18px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  h3 {
    margin: 0;
    font-size: var(--type-lead);
    font-weight: 600;
  }

  .number {
    display: inline-block;
    min-width: 3ch;
    margin-inline-end: 8px;
    color: var(--colour-accent);
  }

  .section {
    margin-block: 2px 8px;
    font-size: var(--type-caption);
  }

  .known-line {
    margin-block: 8px;
  }

  .seen {
    margin-block: 8px;
    padding: 8px 12px;
    color: var(--colour-text);
    border-inline-start: 4px solid var(--colour-observed);
    background: var(--colour-surface-soft);
  }

  .parts,
  .kinds {
    margin-block: 6px;
    font-size: var(--type-small);
  }

  .key {
    font-family: var(--font-mono, monospace);
    overflow-wrap: anywhere;
  }

  h4 {
    margin: 0;
    font-size: var(--type-lead);
    font-weight: 600;
  }

  .spot {
    margin-block: 8px 24px;
    padding: 14px 16px;
    border: 1px solid var(--colour-accent);
    border-radius: 4px;
  }

  .spot ul,
  .mine ul {
    margin: 0;
    padding-inline-start: 20px;
    font-size: var(--type-small);
  }

  .mine {
    margin-block: 8px;
    padding: 8px 12px;
    border-inline-start: 4px solid var(--colour-accent);
    background: var(--colour-surface-soft);
  }

  .concerns {
    margin-block: 8px;
    padding: 8px 12px;
    border-inline-start: 4px solid var(--colour-risk);
    background: var(--colour-surface-soft);
  }

  .concerns-heading {
    margin: 0 0 4px;
    font-weight: 600;
  }

  .concerns ul {
    margin: 0;
    padding-inline-start: 20px;
    font-size: var(--type-small);
  }

  .verdict {
    margin-block: 8px;
    font-weight: 600;
    color: var(--colour-success);
  }

  .verdict.failed {
    color: var(--colour-risk);
  }

  .note {
    margin-inline-start: 6px;
    font-weight: 400;
    color: var(--colour-text);
  }

  dl {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 6px 14px;
    margin-block: 10px;
    font-size: var(--type-small);
  }

  dt {
    font-weight: 600;
    color: var(--colour-text-muted);
  }

  dd {
    margin: 0;
    max-width: 90ch;
  }

  .note-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-block: 8px;
    font-size: var(--type-small);
  }

  .note-field input {
    min-height: var(--control-min);
    padding-inline: 10px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 10px;
  }

  .verdict-button {
    min-height: var(--control-min);
    min-width: 120px;
    padding-inline: 20px;
    font: inherit;
    font-weight: 600;
    color: var(--colour-text);
    background: var(--colour-surface-soft);
    border: 2px solid var(--colour-line);
    border-radius: 4px;
    cursor: pointer;
  }

  .verdict-button.passed {
    border-color: var(--colour-success);
  }

  .verdict-button.failed {
    border-color: var(--colour-risk);
  }

  .verdict-button:disabled {
    cursor: progress;
    opacity: 0.7;
  }
  .noted {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 8px;
    margin-block: 6px;
    overflow-wrap: anywhere;
  }
</style>
