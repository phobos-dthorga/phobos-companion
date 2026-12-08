<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started, type ProgressState } from "../shell/progress";
  import type { Failure } from "../shell/types";
  import { openBatchLogs, planBatch, runBatch } from "./desktopClient";
  import {
    BATCH_STATE_WORDS,
    chosenOf,
    goesAs,
    goingOf,
    goingPublic,
    OUTCOME_WORDS,
    planFits,
    toggledIn,
    VISIBILITY_WORDS,
  } from "./presentation";
  import type { BatchPlan, BatchResult, Sender } from "./types";

  /**
   * Several at once (0.156.0; the owner, 7 Dec 2026: "some method of publishing and updating ALL or MULTIPLE mods in one go, with
   * appropriate warnings and such"; `docs/publishing.md`, "Several mods at once"). Every mod of the repository with a tick, those
   * with a version waiting ticked first; the host's plan for the ticks says what goes, libraries first, and why any is left out.
   * **Nothing reaches Steam except on the yes**, for the plan shown: a batch that makes items public asks a second, stronger yes
   * naming every item, its version and everyone. Only mod names are sent; the host checks the plan again before anything goes.
   */
  let {
    game,
    repository,
    uploads,
    via,
    senderWords,
    busy,
    onbusy,
    onfinished,
  }: {
    game: string;
    repository: string;
    uploads: boolean;
    via: Sender;
    senderWords: string;
    busy: boolean;
    onbusy: (busy: boolean) => void;
    onfinished: () => void;
  } = $props();

  let plan = $state<BatchPlan | null>(null);
  let failure = $state<Failure | null>(null);
  let chosen = $state<string[]>([]);
  let publicToo = $state(false);
  let planning = $state<ProgressState | null>(null);
  let sending = $state<ProgressState | null>(null);
  let asking = $state<"first" | "public" | null>(null);
  let results = $state<{
    ok: boolean;
    words: string;
    rows: BatchResult[];
    lines: string[];
  } | null>(null);
  let asked = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const fits = $derived(
    plan !== null && planning === null && planFits(plan, chosen, publicToo),
  );
  const going = $derived(plan && fits ? goingOf(plan) : []);
  const becomingPublic = $derived(plan && fits ? goingPublic(plan) : []);
  const held = $derived(going.filter((row) => row.pastHold));

  /** Asks the host for the plan of the ticks (null: every mod with a version waiting). The newest answer wins. */
  async function ask(mods: string[] | null) {
    const mine = ++asked;
    planning = started(t("publish-batch-planning"));
    asking = null;
    const answer = await planBatch(game, repository, mods, publicToo, (m) => {
      if (planning && mine === asked) planning = heard(planning, m);
    });
    if (mine !== asked) return;
    planning = null;
    if (answer.state === "ready") {
      plan = answer.value;
      failure = null;
      chosen = chosenOf(answer.value);
      publicToo = answer.value.public;
    } else {
      failure = answer.failure;
    }
  }

  /** A change of ticks asks again shortly after, so several quick ticks make one reading. */
  function later(next: string[]) {
    chosen = next;
    asking = null;
    clearTimeout(timer);
    if (next.length === 0) return;
    timer = setTimeout(() => void ask(next), 400);
  }

  function toggle(mod: string) {
    if (plan && !busy) later(toggledIn(plan, chosen, mod));
  }

  function chooseWaiting() {
    if (!busy) {
      clearTimeout(timer);
      void ask(null);
    }
  }

  function chooseAll() {
    if (plan && !busy) later(plan.mods.map((row) => row.mod));
  }

  function chooseNone() {
    if (!busy) later([]);
  }

  function togglePublic() {
    if (busy) return;
    publicToo = !publicToo;
    later([...chosen]);
  }

  function askYes() {
    if (!uploads || busy || !fits || going.length === 0) return;
    asking = "first";
  }

  async function yes() {
    if (!plan || !fits) return;
    if (asking === "first" && becomingPublic.length > 0) {
      asking = "public";
      return;
    }
    asking = null;
    onbusy(true);
    results = null;
    sending = started(t("publish-batch-sending", { count: going.length }));
    const answer = await runBatch(
      game,
      repository,
      chosen,
      publicToo,
      via,
      (m) => {
        if (sending) sending = heard(sending, m);
      },
    );
    sending = null;
    if (answer.state !== "ready") {
      results = {
        ok: false,
        words: t("publish-failed", { reason: answer.failure.detail }),
        rows: [],
        lines: [],
      };
    } else {
      const data = answer.value.data ?? {};
      const rows = data.results ?? [];
      results = {
        ok: answer.value.ok,
        words: answer.value.ok
          ? t("publish-batch-done", {
              count: rows.filter((r) => r.outcome === "sent").length,
            })
          : rows.length > 0
            ? t("publish-batch-done-not-all")
            : t("publish-failed", { reason: answer.value.refusal ?? "" }),
        rows,
        lines: data.lines ?? [],
      };
    }
    onbusy(false);
    onfinished();
    publicToo = false;
    await ask(null);
  }

  /** A check as the plan made it: on, off, or why it could not be made here (the tools' own words). */
  function checkWords(state: string): string {
    if (state === "on") return t("publish-batch-check-on");
    if (state === "off") return t("publish-batch-check-off");
    return state;
  }

  function takeFocus(node: HTMLElement) {
    node.focus();
  }

  onMount(() => {
    void ask(null);
    return () => clearTimeout(timer);
  });
</script>

<section class="batch" aria-labelledby="publish-batch-title">
  <h2 id="publish-batch-title">{t("publish-batch-title")}</h2>
  <p class="small">{t("publish-batch-body")}</p>
  <div class="buttons">
    <button type="button" class="action" disabled={busy} onclick={chooseWaiting}
      >{t("publish-batch-choose-waiting")}</button
    >
    <button
      type="button"
      class="action"
      disabled={busy || !plan}
      onclick={chooseAll}>{t("publish-batch-choose-all")}</button
    >
    <button type="button" class="action" disabled={busy} onclick={chooseNone}
      >{t("publish-batch-choose-none")}</button
    >
    <button
      type="button"
      class="toggle"
      aria-pressed={publicToo}
      disabled={busy}
      onclick={togglePublic}>{t("publish-batch-public-too")}</button
    >
  </div>
  {#if publicToo}
    <p class="small warning">{t("publish-batch-public-how")}</p>
  {/if}

  <div aria-live="polite">
    {#if planning}
      <ProgressBar progress={planning} fallback={t("publish-batch-planning")} />
    {/if}
    {#if sending}
      <ProgressBar progress={sending} fallback={t("publish-working")} />
    {/if}
  </div>
  {#if failure}
    <FailurePanel
      {failure}
      onretry={() => void ask(chosen.length ? chosen : null)}
    />
  {/if}

  {#if plan}
    <ul class="rows" aria-label={t("publish-batch-list-label")}>
      {#each plan.mods as row (row.mod)}
        {@const ticked = chosen.includes(row.mod)}
        <li class={`row state-${fits ? row.state : "waiting"}`}>
          <button
            type="button"
            class="toggle tick"
            aria-pressed={ticked}
            disabled={busy}
            onclick={() => toggle(row.mod)}>{row.mod}</button
          >
          <span class="small">
            {t("publish-card-versions", {
              here: row.version ?? "?",
              steam: row.uploadedVersion ?? t("publish-card-none"),
            })}
          </span>
          {#if fits && ticked}
            <span class={`state state-${row.state}`}
              >{t(BATCH_STATE_WORDS[row.state])}{#if row.state === "go"}
                {@const how = goesAs(row)}: {t(how.key, {
                  visibility: t(how.visibility),
                })}{#if row.pastHold}{t(
                    "publish-batch-past-hold",
                  )}{/if}{/if}</span
            >
          {/if}
          {#if fits && row.blockers.length > 0}
            <ul class="reasons">
              {#each row.blockers as blocker (blocker)}<li>{blocker}</li>{/each}
            </ul>
          {/if}
          {#if fits && ticked && row.notes.length > 0}
            <ul class="reasons muted">
              {#each row.notes as note (note)}<li>{note}</li>{/each}
            </ul>
          {/if}
        </li>
      {/each}
    </ul>

    {#if chosen.length === 0}
      <p class="small">{t("publish-batch-none-chosen")}</p>
    {:else if fits}
      <p class="summary">
        {going.length > 0
          ? t("publish-batch-summary", {
              count: going.length,
              mods: going.map((r) => r.mod).join(", "),
            })
          : t("publish-batch-nothing")}
      </p>
      <p class="small muted">
        {t("publish-batch-checks", {
          installed: checkWords(plan.checks.installed),
          verdicts: checkWords(plan.checks.verdicts),
        })}
      </p>
    {/if}

    {#if uploads}
      <div class="buttons">
        <button
          type="button"
          class="action strong"
          disabled={busy || !fits || going.length === 0}
          onclick={askYes}
          >{t("publish-batch-send", { count: going.length })}</button
        >
        <!-- Open even while a batch runs (0.165.2): a run that seems stuck can be read as it goes. -->
        <button
          type="button"
          class="action"
          onclick={() => void openBatchLogs()}>{t("publish-batch-logs")}</button
        >
      </div>
    {:else}
      <p class="small off">{t("publish-uploads-off")}</p>
    {/if}
  {/if}

  {#if asking && plan}
    <div class="confirm" role="group" aria-label={t("publish-confirm-label")}>
      <p class="confirm-question" tabindex="-1" use:takeFocus>
        {asking === "first"
          ? t("publish-batch-confirm", {
              count: going.length,
              via: senderWords,
            })
          : t("publish-batch-confirm-public", {
              count: becomingPublic.length,
            })}
      </p>
      <ul class="reasons">
        {#if asking === "first"}
          {#each going as row (row.mod)}
            {@const how = goesAs(row)}
            <li>
              {t("publish-batch-confirm-row", {
                mod: row.title ?? row.mod,
                version: row.version ?? "",
                how: t(how.key, { visibility: t(how.visibility) }),
              })}
            </li>
          {/each}
        {:else}
          {#each becomingPublic as row (row.mod)}
            <li>
              {t("publish-batch-confirm-public-row", {
                mod: row.title ?? row.mod,
                version: row.version ?? "",
                item: row.itemId ?? "",
              })}
            </li>
          {/each}
        {/if}
      </ul>
      {#if asking === "first" && held.length > 0}
        <p class="confirm-warning">
          {t("publish-batch-confirm-held", {
            mods: held.map((r) => `${r.mod} (${r.hold ?? ""})`).join("; "),
          })}
        </p>
      {/if}
      <p class="confirm-warning">{t("publish-batch-confirm-failing")}</p>
      <div class="buttons">
        <button type="button" class="action strong" onclick={yes}>
          {asking === "first" && becomingPublic.length > 0
            ? t("publish-yes-public-first")
            : asking === "public"
              ? t("publish-batch-yes-public")
              : t("publish-batch-yes", { count: going.length })}
        </button>
        <button type="button" class="action" onclick={() => (asking = null)}
          >{t("publish-cancel")}</button
        >
      </div>
    </div>
  {/if}

  {#if results}
    <div class={results.ok ? "said" : "said refused"} role="status">
      <p>{results.words}</p>
    </div>
    {#if results.rows.length > 0}
      <table class="results">
        <thead>
          <tr>
            <th scope="col">{t("publish-batch-result-mod")}</th>
            <th scope="col">{t("publish-history-version")}</th>
            <th scope="col">{t("publish-batch-result-outcome")}</th>
            <th scope="col">{t("publish-batch-result-why")}</th>
          </tr>
        </thead>
        <tbody>
          {#each results.rows as row (row.mod)}
            <tr>
              <td>{row.mod}</td>
              <td>{row.version ?? ""}</td>
              <td>{t(OUTCOME_WORDS[row.outcome])}</td>
              <td>{row.why}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
    {#if results.lines.length > 0}
      <details>
        <summary>{t("publish-lines", { count: results.lines.length })}</summary>
        <ul class="lines">
          {#each results.lines as line, index (index)}<li>{line}</li>{/each}
        </ul>
      </details>
    {/if}
  {/if}
</section>

<style>
  .batch {
    margin-block: 12px;
    padding: 12px 16px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  h2 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  .small {
    max-width: 80ch;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
  }

  .action.strong {
    border-width: 2px;
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    padding: 4px 0;
    border-bottom: 1px solid var(--colour-line);
  }

  .tick {
    min-width: 200px;
    text-align: start;
    overflow-wrap: anywhere;
  }

  .state {
    font-size: var(--type-small);
    color: var(--colour-accent);
  }

  .state-go {
    color: var(--colour-success);
  }

  .state-blocked,
  .warning,
  .off,
  .refused,
  .said.refused {
    color: var(--colour-risk);
  }

  .reasons {
    flex-basis: 100%;
    margin: 2px 0 0;
    padding-inline-start: 20px;
    font-size: var(--type-small);
  }

  .summary {
    margin-top: 10px;
    font-weight: 600;
  }

  .confirm {
    margin-block: 10px;
    padding: 10px 14px;
    background: var(--colour-surface-soft);
    border: 2px solid var(--colour-accent);
    border-radius: 4px;
  }

  .confirm-question {
    margin: 0 0 6px;
    font-weight: 600;
    max-width: 80ch;
  }

  .confirm-warning {
    margin-block: 4px;
    font-size: var(--type-small);
  }

  .said {
    margin-block: 8px;
    color: var(--colour-success);
  }

  .said p {
    font-weight: 600;
  }

  .results {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--type-small);
  }

  .results th,
  .results td {
    padding: 4px 8px;
    text-align: start;
    border-bottom: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }

  .lines {
    margin: 4px 0 0;
    padding-inline-start: 20px;
    font-size: var(--type-small);
  }
</style>
