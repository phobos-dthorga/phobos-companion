<script lang="ts">
  import { keptLog } from "./desktopClient";
  import KeptNote from "../shell/KeptNote.svelte";
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import Placeholder from "../shell/Placeholder.svelte";
  import { onMount, untrack } from "svelte";
  import Pager from "../shell/Pager.svelte";
  import { pageHolding, pageOf } from "../shell/paging";
  import { t } from "../i18n/runtime";
  import type { GameHome } from "../home/types";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import { reveal } from "../shell/reveal";
  import { go } from "../navigation/navigation.svelte";
  import { askConnections } from "../connections/desktopClient";
  import type { Found, Thing } from "../connections/types";
  import { openInEditor } from "../editors/desktopClient";
  import { inBrowser } from "../shell/desktopClient";
  import { frameLine, openedWords } from "../editors/presentation";
  import { readLog } from "./desktopClient";
  import {
    levelRank,
    matchFrame,
    pointsAt,
    searchName,
    shownSignatures,
  } from "./presentation";
  import type { Frame, LogPageReading, Signature } from "./types";
  import ReportLinks from "../online/ReportLinks.svelte";
  import { readReportPlaces } from "../online/desktopClient";
  import type { ReportPlace } from "../online/types";
  import AskAi from "../ai/AskAi.svelte";
  import AskSession from "../notes/AskSession.svelte";
  import { nameOf } from "../notes/notes";
  import { prepareFault } from "../ai/desktopClient";
  import { ai, loadAi } from "../ai/state.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import { lineOf, loadLines } from "../known/known.svelte";
  import StatementLine from "../known/StatementLine.svelte";

  const { here, setFocus, readsAgain, quietly, lockWhile } = thisPage();

  /** Explain this fault shows only once an AI service and its model are ready (0.71.0, Settings → AI). */
  onMount(() => void loadAi());

  /**
   * The Logs page (cross-links L1): the game's log as its tools group it, compared with the run before, and each message's stack
   * leading into the code. A frame found in one of the game's repositories opens on the Code map, where its history (L2) shows
   * the changes that touched it, and from there the Mods page's backup from before the change. A game whose tools have no log
   * reader is read by the signs most logs share (0.141.0), when its log is found.
   */
  let { game }: { game: GameHome } = $props();

  let reading = $state<LogPageReading>({ state: "reading" });
  /** When what is on screen was read, while it is the last answer kept and a fresh one is read (0.213.0). */
  let keptAt = $state<KeptMark | null>(null);
  lockWhile(() => keptAt !== null);
  let progress = $state(started());
  let hidden = $state(new Set<string>());
  let opened = $state(new Set<string>());
  /** Each frame's search, by signature and place in its stack. */
  let finding = $state<
    Record<string, "searching" | "outside" | { failed: string }>
  >({});

  /** Where each mod the log names is reported: ours, theirs or unknown (0.65.0, report links). Empty until asked. */
  let places = $state<ReportPlace[]>([]);

  async function read() {
    // Read again on coming back (0.210.0), what is on screen stays until the answer is in.
    if (!quietly()) {
      reading = { state: "reading" };
      places = [];
    }
    progress = started();
    const kept = quietly() ? null : keptLog(game.id);
    const old = kept && (await toShowAtOnce(kept));
    if (old) {
      reading = old.reading;
      keptAt = old;
    }
    reading = await readLog(game.id, (message) => {
      progress = heard(progress, message);
    });
    keptAt = null;
    if (reading.state === "ready" && reading.reading.data) {
      const mods = [
        ...new Set(
          reading.reading.data.groups.flatMap((group) =>
            pointsAt(group)
              .map((clue) => clue.mod)
              .filter(Boolean),
          ),
        ),
      ].slice(0, 60);
      if (mods.length > 0) {
        const asked = game.id;
        const answer = await readReportPlaces(asked, mods);
        if (answer.state === "ready" && asked === game.id)
          places = answer.places;
      }
    }
  }

  void read();
  // Each error's one line (0.253.0, docs/joined-statements.md), read behind the page.
  $effect(() => void loadLines(game.id, "faults"));
  readsAgain(["game"], () => {
    void loadLines(game.id, "faults", null, true);
    return read();
  });

  const data = $derived(
    reading.state === "ready" && reading.reading.available
      ? reading.reading.data
      : null,
  );
  const levels = $derived(
    data
      ? Object.entries(data.levels).sort(
          ([a], [b]) => levelRank(a) - levelRank(b),
        )
      : [],
  );
  const listedLevels = $derived(
    new Set((data?.groups ?? []).map((group) => group.level)),
  );
  const shown = $derived(
    data
      ? shownSignatures(
          data.groups,
          new Set([...listedLevels].filter((level) => !hidden.has(level))),
        )
      : [],
  );
  const listed = $derived(new Set((data?.groups ?? []).map((g) => g.id)));

  /** Kinds of message a page, most serious first. */
  const PER_PAGE = 20;
  let listPage = $state(1);
  const paged = $derived(pageOf(shown, listPage, PER_PAGE));

  /** Turns to the page that holds a signature, so a link or a jump to it lands. */
  function turnTo(id: string) {
    const index = shown.findIndex((s) => s.id === id);
    if (index >= 0) listPage = pageHolding(index, PER_PAGE);
  }

  function toggleLevel(level: string) {
    const next = new Set(hidden);
    if (next.has(level)) next.delete(level);
    else next.add(level);
    hidden = next;
  }

  function toggleSignature(id: string, open: boolean) {
    const next = new Set(opened);
    if (open) next.add(id);
    else next.delete(id);
    opened = next;
    if (open && here().focus.signature !== id) setFocus({ signature: id });
  }

  function jump(id: string) {
    turnTo(id);
    toggleSignature(id, true);
    void reveal(`log-${id}`);
  }

  // A signature the place names is opened and brought into view once the log is read.
  $effect(() => {
    const id = here().focus.signature;
    if (id && data)
      untrack(() => {
        turnTo(id);
        if (!opened.has(id)) opened = new Set([...opened, id]);
        void reveal(`log-${id}`);
      });
  });

  type Matched =
    | { ours: boolean; repository: string; thing: Thing }
    | { failed: string }
    | null;

  /** Looks the frame's method up in each of the game's repositories: the first match of ours, else the first match at all. */
  async function matchCode(frame: Frame): Promise<Matched> {
    let outside: { repository: string; thing: Thing } | null = null;
    for (const repository of game.repositories) {
      const asked = await askConnections<Found>(
        game.id,
        repository,
        "find",
        searchName(frame.method),
      );
      if (asked.state === "failed") return { failed: asked.failure.detail };
      if (!asked.answer.ok) continue;
      const match = matchFrame(frame.method, asked.answer.data.things);
      if (match && !match.external)
        return { ours: true, repository, thing: match };
      if (match && !outside) outside = { repository, thing: match };
    }
    return outside ? { ours: false, ...outside } : null;
  }

  /** Opens the first match of the frame's method on the Code map. */
  async function findCode(key: string, frame: Frame) {
    finding = { ...finding, [key]: "searching" };
    const matched = await matchCode(frame);
    if (matched && "failed" in matched) {
      finding = { ...finding, [key]: { failed: matched.failed } };
      return;
    }
    if (matched) {
      openOnMap(matched.repository, matched.thing.id);
      return;
    }
    finding = { ...finding, [key]: "outside" };
  }

  /** What Open in your editor said for each frame (0.147.0). */
  let editorSaid = $state<
    Record<string, "opening" | { ok: boolean; words: string }>
  >({});

  /**
   * Opens the frame's method in your editor (0.147.0): found as Find in the code finds it, at the frame's own line when the stack
   * names the method's file, else at the method's first line. Only our own code: the game's or another mod's is not in a repository.
   */
  async function openFrame(key: string, frame: Frame) {
    editorSaid = { ...editorSaid, [key]: "opening" };
    const matched = await matchCode(frame);
    let said: { ok: boolean; words: string };
    if (matched && "failed" in matched)
      said = {
        ok: false,
        words: t("logs-find-failed", { reason: matched.failed }),
      };
    else if (!matched || !matched.ours || !matched.thing.file)
      said = { ok: false, words: t("logs-outside") };
    else {
      const opened = await openInEditor({
        game: game.id,
        repository: matched.repository,
        file: matched.thing.file,
        line: frameLine(frame, matched.thing),
      });
      said =
        opened.state === "opened"
          ? { ok: true, words: openedWords(opened.opened) }
          : {
              ok: false,
              words: t("editors-not-opened", {
                reason: opened.failure.detail,
              }),
            };
    }
    editorSaid = { ...editorSaid, [key]: said };
  }

  function openOnMap(repository: string, node: string) {
    const rest = { ...finding };
    for (const key of Object.keys(rest))
      if (rest[key] === "searching") delete rest[key];
    finding = rest;
    go({
      page: "codemap",
      game: game.id,
      focus: { repository, node },
      dialog: null,
    });
  }

  function where(frame: Frame): string {
    if (frame.file) {
      const name = frame.file.split(/[\\/]/).pop() ?? frame.file;
      return frame.line ? `${name}:${frame.line}` : name;
    }
    return frame.assembly;
  }

  function header(key: string): string | null {
    return data?.log.header[key] ?? null;
  }

  function clueWords(signature: Signature): string {
    return pointsAt(signature)
      .map((clue) => clue.mod || clue.value)
      .join(" · ");
  }
</script>

<div class="eyebrow accent">{t("logs-kicker")}</div>
<h1>{t("logs-title", { game: game.name })}</h1>
<p class="lead">{t("logs-lead")}</p>

{#if keptAt}
  <KeptNote kept={keptAt} {progress} fallback={t("logs-reading")} />
{/if}
{#if reading.state === "reading"}
  <ProgressBar {progress} fallback={t("logs-reading")} />
  <Placeholder shape="rows" rows={6} />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={read} />
{:else if !reading.reading.available}
  <p class="lead">{t("logs-none", { game: game.name })}</p>
{:else if data}
  <div data-ask="as-shown">
    <div class="summary">
      <p>
        <strong>{data.log.name}</strong>
        · {t("logs-size", {
          lines: data.log.lines,
          messages: data.log.messages,
        })}
        {#if header("version")}
          · {t("logs-version", { version: header("version") ?? "" })}{/if}
        {#if header("started")}
          · {t("logs-started", { when: header("started") ?? "" })}{/if}
      </p>
      <button type="button" class="action" onclick={read}
        >{t("logs-read-again")}</button
      >
      <AskSession
        about={t("logs-ask", { game: game.name })}
        question={t("logs-ask-question")}
      />
    </div>

    {#if reading.reading.plain}
      <p class="muted small">
        {t("logs-plain", {
          game: game.name,
          place: reading.reading.place ?? "",
        })}
      </p>
    {/if}

    {#if data.notices.length > 0 || data.limits.length > 0}
      <section class="panel" aria-label={t("logs-notices-title")}>
        <h2>{t("logs-notices-title")}</h2>
        <ul class="notices">
          {#each data.notices as notice, index (index)}
            <li>{notice.text}</li>
          {/each}
          {#each data.limits as limit, index (index)}
            <li class="muted">{limit}</li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if data.comparison && data.comparison.new.length > 0}
      <section class="panel" aria-label={t("logs-new-title")}>
        <h2>
          {t("logs-new-title")}
          <span class="muted small"
            >{t("logs-new-count", {
              count: data.comparison.counts?.new ?? data.comparison.new.length,
              previous: data.comparison.previous,
            })}</span
          >
        </h2>
        <ul class="changes">
          {#each data.comparison.new as change (change.id)}
            <li>
              <span class="level level-{change.level.toLowerCase()}"
                >{change.level}</span
              >
              <span class="count">{change.current}×</span>
              {#if listed.has(change.id)}
                <button
                  type="button"
                  class="link"
                  onclick={() => jump(change.id)}>{change.headline}</button
                >
              {:else}
                <span>{change.headline}</span>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <div class="toggles" role="group" aria-label={t("logs-levels-label")}>
      {#each levels as [level, counts] (level)}
        {#if listedLevels.has(level)}
          <button
            type="button"
            class="toggle"
            aria-pressed={!hidden.has(level)}
            onclick={() => toggleLevel(level)}
          >
            {t("logs-level", {
              level,
              messages: counts.messages,
              signatures: counts.signatures,
            })}
          </button>
        {/if}
      {/each}
    </div>
    {#if data.brief && data.brief.of > data.brief.shown}
      <p class="muted small">
        {t("logs-brief", { shown: data.brief.shown, of: data.brief.of })}
      </p>
    {/if}

    {@render listPager()}
    <ol class="signatures">
      {#each paged.items as signature (signature.id)}
        <li data-ask>
          <details
            id={`log-${signature.id}`}
            open={opened.has(signature.id)}
            ontoggle={(event) =>
              toggleSignature(
                signature.id,
                (event.currentTarget as HTMLDetailsElement).open,
              )}
          >
            <summary>
              <span class="level level-{signature.level.toLowerCase()}"
                >{signature.level}</span
              >
              <span class="count">{signature.count}×</span>
              <span class="headline">{signature.signature}</span>
              <!-- Text, as the row is one press already: opening it is what the panel follows. -->
              <span class="known-line">
                <StatementLine
                  line={lineOf(game.id, { kind: "faults", id: signature.id })}
                  name={t("about-thing-fault")}
                />
              </span>
            </summary>
            <div class="detail">
              <p class="small muted">
                {t("logs-when", {
                  first: signature.first.time || String(signature.first.line),
                  last: signature.last.time || String(signature.last.line),
                })}
              </p>
              {#if signature.evidence.length > 0}
                <p class="small">
                  <strong>{t("logs-points-at")}</strong>
                  {clueWords(signature)}
                </p>
                <ReportLinks
                  game={game.id}
                  {signature}
                  {places}
                  log={data.log}
                />
              {/if}
              {#if ai.status?.ready}
                <AskAi
                  key={`fault-${signature.id}`}
                  button={t("explain-button")}
                  prepare={() => prepareFault(game.id, signature.id)}
                />
              {/if}
              <AskSession
                about={t("logs-ask-fault", {
                  fault: nameOf(signature.signature),
                })}
                question={t("logs-ask-fault-question")}
                row
              />
              {#if (signature.frames ?? []).length > 0}
                <h3>{t("logs-stack-title")}</h3>
                <ol class="frames">
                  {#each signature.frames ?? [] as frame, index (index)}
                    {@const key = `${signature.id}/${index}`}
                    {@const state = finding[key]}
                    <li>
                      <code class="method">{frame.method}</code>
                      {#if where(frame)}<span class="muted small"
                          >{where(frame)}</span
                        >{/if}
                      <button
                        type="button"
                        class="action"
                        disabled={state === "searching"}
                        onclick={() => findCode(key, frame)}
                      >
                        {state === "searching"
                          ? t("logs-finding")
                          : t("logs-find-code")}
                      </button>
                      {#if !inBrowser()}
                        <button
                          type="button"
                          class="action"
                          disabled={editorSaid[key] === "opening"}
                          onclick={() => openFrame(key, frame)}
                        >
                          {editorSaid[key] === "opening"
                            ? t("editors-opening")
                            : t("editors-open")}
                        </button>
                      {/if}
                      {#if editorSaid[key] && editorSaid[key] !== "opening"}
                        {@const said = editorSaid[key] as {
                          ok: boolean;
                          words: string;
                        }}
                        <p class="small" class:muted={!said.ok} role="status">
                          {said.words}
                        </p>
                      {/if}
                      {#if state === "outside"}
                        <p class="small muted" role="status">
                          {t("logs-outside")}
                        </p>
                      {:else if state && typeof state === "object"}
                        <p class="small" role="status">
                          {t("logs-find-failed", { reason: state.failed })}
                        </p>
                      {/if}
                    </li>
                  {/each}
                </ol>
              {/if}
              <details class="as-written">
                <summary>{t("logs-as-written")}</summary>
                <pre>{[
                    signature.example.headline,
                    ...signature.example.body,
                  ].join("\n")}</pre>
                {#if signature.example.bodyLines > signature.example.body.length}
                  <p class="small muted">
                    {t("logs-cut", {
                      shown: signature.example.body.length,
                      of: signature.example.bodyLines,
                    })}
                  </p>
                {/if}
              </details>
            </div>
          </details>
        </li>
      {/each}
    </ol>
    {@render listPager()}
    <p class="small muted">
      {#if reading.reading.command_line}{t("logs-command", {
          command: reading.reading.command_line,
        })}{/if}
    </p>
  </div>
{/if}

{#snippet listPager()}
  <Pager
    page={paged.page}
    pages={paged.pages}
    first={paged.first}
    last={paged.last}
    total={paged.total}
    label={t("logs-pages")}
    onchange={(page) => (listPage = page)}
  />
{/snippet}

<style>
  .summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin-block-end: 12px;
    overflow-wrap: anywhere;
  }

  .summary p {
    margin: 0;
  }

  .panel h2 {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
    margin: 0 0 8px;
    font-size: var(--type-body);
  }

  .notices,
  .changes {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding-inline-start: 18px;
  }

  .changes {
    padding: 0;
    list-style: none;
  }

  .changes li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }

  .link {
    min-height: var(--control-min);
    padding: 0;
    font: inherit;
    color: var(--colour-accent);
    text-align: start;
    text-decoration: underline;
    background: none;
    border: none;
    cursor: pointer;
  }

  .toggles {
    margin-block: 12px 6px;
  }

  .signatures {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 8px 0 12px;
    padding: 0;
    list-style: none;
  }

  .signatures > li > details {
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    overflow-wrap: anywhere;
  }

  .signatures > li > details > summary {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
    min-height: var(--control-min);
    padding: 8px 12px;
    cursor: pointer;
  }

  .known-line {
    flex-basis: 100%;
  }

  .known-line:empty {
    display: none;
  }

  .headline {
    flex: 1 1 18em;
  }

  .level {
    font-size: var(--type-small);
    font-weight: 600;
  }

  .level-fatal,
  .level-error {
    color: var(--colour-risk);
  }

  .level-warn {
    color: var(--colour-comparison);
  }

  .count {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }

  .detail {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 0 12px 12px;
  }

  .detail p,
  .detail h3 {
    margin: 0;
  }

  .detail h3 {
    font-size: var(--type-small);
  }

  .frames {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding-inline-start: 22px;
  }

  .frames li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
  }

  .frames li p {
    flex-basis: 100%;
  }

  .method {
    overflow-wrap: anywhere;
  }

  .as-written summary {
    min-height: var(--control-min);
    padding-block: 8px;
    cursor: pointer;
  }

  .as-written pre {
    max-height: 24em;
    margin: 0;
    padding: 8px;
    overflow: auto;
    font-size: var(--type-small);
    white-space: pre-wrap;
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }
</style>
