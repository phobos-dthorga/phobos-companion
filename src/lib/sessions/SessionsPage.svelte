<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { every } from "../shell/every";
  import CopyWords from "../shell/CopyWords.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import Checkouts from "./Checkouts.svelte";
  import Clashes from "./Clashes.svelte";
  import ClaimsList from "./ClaimsList.svelte";
  import { putNext, readSessions, readSetUp } from "./desktopClient";
  import Dragon from "./Dragon.svelte";
  import Eye from "./Eye.svelte";
  import GoesNext from "./GoesNext.svelte";
  import MessagesList from "./MessagesList.svelte";
  import {
    DOINGS,
    doingFrom,
    keyed,
    leadWords,
    lineUnused,
    linesOf,
    live,
    share,
    stretches,
    turns,
    whole,
    type Stretch,
    type Turn,
  } from "./presentation";
  import SessionRow from "./SessionRow.svelte";
  import SetUpPanel from "./SetUpPanel.svelte";
  import { deafForLines } from "./speaking";
  import type { Landing, Line, Session, SessionsAnswer } from "./types";
  import WaitingToStart from "./WaitingToStart.svelte";
  import When from "./When.svelte";
  import { DOING_WORDS } from "./words";

  const { here, setFocus, offerKeys, readsAgain, quietly, locked, whileShown } =
    thisPage();

  /**
   * Sessions (0.236.0; phobos-rimworld's slices sc-s7.2 and sc-s8, `docs/session-coordination.md`, SC50 to SC59): the day's heavy
   * runs drawn as a dragon, who goes next, whose each unfinished file is, and what every agent session is doing and holds. While it
   * is on screen it reads again each half minute. Where nobody uses the line (0.240.0) the sessions come first, and the line is a
   * folded sentence. Handoffs that wait to be started, and messages left for sessions (0.244.0; `docs/starting-and-speaking.md`), are
   * panels of their own. Nothing here starts a session, stops one or answers one.
   */
  type Reading =
    | { state: "reading" }
    | { state: "ready"; answer: SessionsAnswer }
    | { state: "failed"; failure: Failure };
  const AGAIN_MS = 30_000;

  let reading = $state<Reading>({ state: "reading" });
  let now = $state(new Date());
  let request = 0;
  /** Goes up with each reading, and tells the handoffs and the messages to read again too. */
  let round = $state(0);
  let pressing = $state(false);
  let told = $state<{ words: string; refused: boolean } | null>(null);
  let root = $state<HTMLElement>();

  async function load() {
    const mine = ++request;
    round++;
    if (!quietly() && reading.state !== "ready") reading = { state: "reading" };
    const answer = await readSessions();
    if (mine !== request) return;
    now = new Date();
    // A look by itself that failed leaves what is on screen, which says when it was read.
    if (answer.state === "ready" || reading.state !== "ready") reading = answer;
  }

  onMount(load);
  readsAgain(["sessions"], load);
  whileShown(() =>
    every(AGAIN_MS, () => {
      if (document.visibilityState !== "visible") return;
      now = new Date();
      if (!pressing) return load();
    }),
  );

  async function next(place: string) {
    if (pressing) return;
    pressing = true;
    told = null;
    const answer = await putNext(place);
    if (answer.state !== "ready")
      told = { words: answer.failure.detail, refused: true };
    else if (!answer.answer.ok)
      told = {
        words: t("sessions-refused", { why: answer.answer.refusal ?? "" }),
        refused: true,
      };
    else
      told = {
        words: t(
          answer.answer.marked ? "sessions-told-next" : "sessions-told-back",
          { who: answer.answer.by ?? "" },
        ),
        refused: false,
      };
    await load();
    pressing = false;
  }

  /** The words that tell a session to take claims and wait its turn, read only when they are asked for. */
  async function toldWords(): Promise<string | null> {
    const read = await readSetUp();
    return read.state === "ready" ? (read.answer.told ?? null) : null;
  }

  const wanted = $derived(doingFrom(here().focus.show));

  /** J and K: the keyboard to the next session, or the one before. */
  function step(by: 1 | -1) {
    const rows = [
      ...(root?.querySelectorAll<HTMLElement>("[data-session]") ?? []),
    ];
    if (rows.length === 0) return;
    const at = rows.findIndex((row) => row.contains(document.activeElement));
    const row =
      rows[
        at < 0
          ? by > 0
            ? 0
            : rows.length - 1
          : Math.min(rows.length - 1, Math.max(0, at + by))
      ]!;
    row.focus();
    row.scrollIntoView({ block: "nearest" });
  }
  offerKeys({
    scope: "sessions",
    inDialog: false,
    run: {
      "sessions.next": () => step(1),
      "sessions.previous": () => step(-1),
    },
  });
</script>

{#snippet page(answer: SessionsAnswer)}
  {@const lines = linesOf(answer)}
  {@const main = live(lines.main, now)}
  {@const runs = stretches(answer.runs, now)}
  {@const order = turns(main, runs, now)}
  {@const unused = lineUnused(answer)}
  {@const said = leadWords(answer, main, order)
    .map((words) => t(words.key, words.args))
    .join(" ")}
  {@const stopped = answer.landings.filter((landing) => landing.stopped)}
  {@const shown = answer.sessions.filter(
    (session) => !wanted || session.doing === wanted,
  )}
  <p class="lead">{said}</p>
  {#if answer.trouble}
    <p class="told refused" role="status">
      {answer.trouble.copy && answer.trouble.asOf
        ? t("sessions-board-copy", { why: answer.trouble.why })
        : t("sessions-board-damaged", { why: answer.trouble.why })}
      {#if answer.trouble.copy && answer.trouble.asOf}
        <When iso={answer.trouble.asOf} {now} />
      {/if}
    </p>
  {/if}
  {#if answer.lineTrouble}
    <p class="told refused" role="status">
      {t("sessions-line-damaged", { why: answer.lineTrouble })}
    </p>
  {/if}
  {#if answer.away.away}
    <p class="told" role="status">
      {t(
        answer.away.hook === true
          ? "sessions-away-here"
          : "sessions-away-here-unset",
      )}
      <When iso={answer.away.since} {now} />
    </p>
  {/if}

  <SetUpPanel />

  {#if !unused}{@render picture(answer, main, runs, order, said)}{/if}

  <div class="two">
    <div>
      {#if unused}
        {@render everySession(answer, shown)}
        <MessagesList {now} {round} />
        <section class="panel" aria-label={t("sessions-next-title")}>
          <details>
            <summary>{t("sessions-line-unused")}</summary>
            <p>{t("sessions-line-unused-how")}</p>
            {@render whatToTell()}
          </details>
        </section>
      {:else}
        {@render whoGoesNext(answer, lines, order, stopped)}
        {@render everySession(answer, shown)}
        <MessagesList {now} {round} />
      {/if}
    </div>
    <div>
      <WaitingToStart {now} {round} />
      <section class="panel" aria-labelledby="clashes-title">
        <h2 id="clashes-title">{t("clashes-title")}</h2>
        <Clashes {now} />
      </section>
      <section class="panel" aria-labelledby="sessions-checkouts-title">
        <h2 id="sessions-checkouts-title">{t("sessions-checkouts-title")}</h2>
        <Checkouts />
      </section>
      <ClaimsList claims={answer.claims} />
    </div>
  </div>
  <p class="how muted">
    {t("sessions-how")}
    <When iso={answer.at} {now} />
  </p>
  <p class="how">
    <button
      type="button"
      class="action"
      onclick={() =>
        go({
          page: "guide",
          game: here().game,
          focus: { entry: "page-sessions" },
          dialog: null,
        })}>{t("sessions-guide")}</button
    >
  </p>
{/snippet}

{#snippet picture(
  answer: SessionsAnswer,
  main: Line,
  runs: Stretch[],
  order: Turn[],
  said: string,
)}
  <section class="panel picture" aria-labelledby="sessions-today">
    <h2 id="sessions-today" class="hidden-words">{t("sessions-today")}</h2>
    <div class="now">
      {#if main.holder}
        <span class="number"
          >{main.holder.minutes === null
            ? "–"
            : t("sessions-minutes", {
                count: Math.floor(main.holder.minutes),
              })}</span
        >
        <div>
          <div>
            {main.holder.usual === null
              ? t("sessions-usual-unknown")
              : t("sessions-of-about", { count: whole(main.holder.usual) })},
            <strong>{main.holder.by}</strong>
          </div>
          <div class="small muted">
            {#if main.holder.byHand}{t(
                "sessions-by-hand",
              )}{:else}{#if main.holder.repository}{main.holder
                  .repository},{" "}{/if}{t("sessions-started")}{" "}<When
                iso={main.holder.began}
                {now}
              />{/if}
          </div>
          {#if main.holder.stuck}
            <div class="small stuck">{t("sessions-looks-stuck")}</div>
          {/if}
        </div>
      {:else}
        <span class="number">{t("sessions-free-short")}</span>
        <span class="muted"
          >{runs.length === 0
            ? t("sessions-asleep")
            : t("sessions-nothing-runs")}</span
        >
      {/if}
    </div>
    <Dragon
      {runs}
      running={share(main)}
      turns={order}
      label={t("sessions-picture", { count: runs.length, answer: said })}
    />
    <p class="small muted key dragons">{t("sessions-picture-key")}</p>
    <p class="small muted key plain">{t("sessions-picture-key-plain")}</p>
  </section>
{/snippet}

{#snippet whoGoesNext(
  answer: SessionsAnswer,
  lines: { main: Line; others: Line[] },
  order: Turn[],
  stopped: Landing[],
)}
  <section class="panel" aria-labelledby="sessions-next-title">
    <h2 id="sessions-next-title">{t("sessions-next-title")}</h2>
    {#if told}
      <p class="told" class:refused={told.refused} role="status">
        {told.words}
      </p>
    {/if}
    {#if order.length > 0}
      <GoesNext turns={order} {now} held={pressing || locked()} onnext={next} />
    {:else}
      <p>
        {t(
          answer.runs.length > 0
            ? "sessions-line-empty"
            : "sessions-line-never",
        )}
      </p>
    {/if}
    {#each lines.others as line (line.what)}
      <h3>{t("sessions-line-for", { what: line.what })}</h3>
      <p class="small">
        {line.holder
          ? t("sessions-other-has", { who: line.holder.by })
          : t("sessions-other-free")}
      </p>
      <GoesNext turns={turns(live(line, now), [], now)} {now} held={true} />
    {/each}
    {#if stopped.length > 0}
      <h3>{t("sessions-stopped-title")}</h3>
      <ul class="stopped small">
        {#each stopped as landing (landing.id)}
          <li>
            <strong>{landing.what}</strong>
            <div class="muted">
              {landing.by} · {landing.repository} ·
              <When iso={landing.at} {now} />
            </div>
            <div>{landing.stopped}</div>
          </li>
        {/each}
      </ul>
      <p class="small muted">{t("sessions-stopped-how")}</p>
    {/if}
    <details class="small">
      <summary>{t("sessions-told-title")}</summary>
      {@render whatToTell()}
    </details>
  </section>
{/snippet}

{#snippet whatToTell()}
  <p>{t("sessions-told-how")}</p>
  <CopyWords words={t("sessions-told-copy")} text={toldWords} />
{/snippet}

{#snippet everySession(answer: SessionsAnswer, shown: Session[])}
  <section class="panel" aria-labelledby="sessions-every-title">
    <h2 id="sessions-every-title">{t("sessions-every-title")}</h2>
    {#if answer.namesOnlyAsTyped && answer.sessions.length > 0}
      <p class="small">{t("sessions-names-typed")}</p>
    {/if}
    {#if answer.sessions.length === 0}
      <p>
        {t(
          answer.namesOnlyAsTyped
            ? "sessions-nobody-readable"
            : "sessions-nobody",
        )}
      </p>
    {:else}
      <div class="counts" role="group" aria-label={t("sessions-counts")}>
        {#each DOINGS as doing (doing)}
          <button
            type="button"
            class="count"
            aria-pressed={wanted === doing}
            disabled={answer.counts[doing] === 0 && wanted !== doing}
            onclick={() => setFocus({ show: wanted === doing ? "" : doing })}
          >
            <Eye {doing} />
            <span class="number">{answer.counts[doing]}</span>
            <span class="small">{t(DOING_WORDS[doing])}</span>
          </button>
        {/each}
      </div>
      {#if deafForLines(answer.sessions)}
        <p class="small">{t("message-set-up")}</p>
      {/if}
      <ul class="everyone">
        {#each keyed(shown) as { key, session } (key)}
          <SessionRow {session} {now} onleft={() => round++} />
        {/each}
      </ul>
      {#if shown.length === 0}<p>{t("sessions-none-shown")}</p>{/if}
    {/if}
  </section>
{/snippet}

<div bind:this={root} class="sessions">
  <div class="eyebrow accent">{t("sessions-kicker")}</div>
  <h1>{t("sessions-title")}</h1>
  {#if reading.state === "reading"}
    <p role="status">{t("sessions-reading")}</p>
    <Placeholder shape="rows" />
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={load} />
  {:else}
    {@render page(reading.answer)}
  {/if}
</div>

<style>
  /* The page's own width decides, not the window's: the page list and the notes beside it take theirs. */
  .sessions {
    container: sessions / inline-size;
  }
  .plain,
  :global(:root[data-stark]) .dragons {
    display: none;
  }
  :global(:root[data-stark]) .plain {
    display: block;
  }
  .hidden-words {
    position: absolute;
    clip-path: inset(50%);
  }
  .picture {
    padding: 0;
    overflow: hidden;
  }
  .now {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 22px;
    align-items: center;
    min-height: 84px;
    padding: 16px 20px 12px;
  }
  .now .number {
    font-family: var(--font-display);
    font-size: 2.5rem;
    font-weight: 600;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  .stuck {
    color: var(--colour-risk);
    font-weight: 600;
  }
  .key {
    max-width: none;
    padding: 10px 20px 14px;
  }
  .counts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
    gap: 8px;
    margin-block: 8px 12px;
  }
  .count {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 2px 12px;
    align-items: center;
    min-height: var(--control-min);
    padding: 8px 12px;
    font: inherit;
    color: var(--colour-text);
    text-align: start;
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    cursor: pointer;
  }
  .count .small {
    grid-column: 1 / -1;
  }
  .count .number {
    font-size: 1.5rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .count:disabled {
    color: var(--colour-text-muted);
    cursor: default;
  }
  .count[aria-pressed="true"] {
    background: var(--colour-surface-soft);
    border-color: var(--colour-accent);
    box-shadow: inset 0 0 0 1px var(--colour-accent);
  }
  .everyone,
  .stopped {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .everyone {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
    gap: 0 24px;
    align-items: start;
  }
  .stopped li {
    padding-block: 8px;
    border-top: 1px solid var(--colour-line);
  }
  .told {
    margin-bottom: 12px;
    padding: 10px 14px;
    border: 1px solid var(--colour-success);
    border-radius: 4px;
  }
  .told.refused {
    border-color: var(--colour-risk);
  }
  /* Two stacks of panels side by side, so a short one leaves no empty space under it (0.237.0; the owner's word of 30 Dec 2026). */
  @container sessions (min-width: 74rem) {
    .two {
      display: grid;
      grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
      gap: 0 16px;
      align-items: start;
    }
  }
</style>
