<script lang="ts">
  import KeptNote from "../shell/KeptNote.svelte";
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import { onMount, tick, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import type { Failure } from "../shell/types";
  import { keptDesigns, readDesigns } from "./desktopClient";
  import HandoffPanel from "./HandoffPanel.svelte";
  import RunTogether from "./RunTogether.svelte";
  import {
    STEPS,
    builtKey,
    builtPlace,
    finishedApart,
    gameOf,
    handoffOffer,
    holdsSlice,
    once,
    parts,
    projects,
    seenCount,
    sliceKey,
    stepDone,
    testPlace,
    testRowKey,
    testRows,
    totals,
    waitPlace,
    type Placed,
  } from "./presentation";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Built, DesignsList, Slice, Wait } from "./types";

  const { here, readsAgain, quietly, lockWhile } = thisPage();

  /**
   * Designs (0.197.0; phobos-rimworld's slice dp-s3, the owner's go of 19 Dec 2026; DP10): every design project in every repository
   * that keeps design lists, the most recently worked on first. Each firm slice is a row with its four steps as marks and what it
   * waits on as links; sketches are greyed below; dropped and merged slices wait behind Show all. The page only reads.
   *
   * Finished designs wait in a fold at the foot (0.224.0; the owner, 27 Dec 2026: "Some have reached feature completition and
   * therefore now need to be either archived or deleted"): every slice built and no sketch left. A list is never deleted, so its
   * slices' names stay findable.
   */
  type Reading =
    | { state: "reading" }
    | { state: "ready"; list: DesignsList }
    | { state: "failed"; failure: Failure };

  /** Each step's name, as a message key (written out, so the catalogue check finds each). */
  const STEP_WORDS: Record<(typeof STEPS)[number], string> = {
    designed: "designs-step-designed",
    answered: "designs-step-answered",
    built: "designs-step-built",
    seenInPlay: "designs-step-seen",
  };

  let reading = $state<Reading>({ state: "reading" });
  let showAll = $state(false);
  /** Run together (0.202.0, HO8): the waves in place of the projects, read when switched on. */
  let together = $state(false);
  /** The slice whose handoff is open under its row, by its key; one at a time. */
  let handingOff = $state<string | null>(null);
  /** Whether the finished designs' fold is open: closed at first, opened by a press or by a link to a slice in it. */
  let finishedOpen = $state(false);

  /** Each offer's words, as a message key (written out, so the catalogue check finds each). */
  const OFFER_WORDS = {
    build: "designs-hand-off",
    plan: "designs-hand-off-plan",
    built: "designs-hand-off-built",
  } as const;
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

  /** A slice a link names is gone to once the lists are read, on a page kept in memory too (0.210.0). */
  const wanted = $derived(here().focus.slice ?? null);
  const listed = $derived(reading.state === "ready");
  $effect(() => {
    if (!wanted || !listed) return;
    const key = wanted;
    const id = `slice-${key}`;
    untrack(async () => {
      if (apart.finished.some((placed) => holdsSlice(placed, key)))
        finishedOpen = true;
      await tick();
      document.getElementById(id)?.scrollIntoView({ block: "center" });
    });
  });

  const placed = $derived(
    reading.state === "ready" ? projects(reading.list) : [],
  );
  const apart = $derived(finishedApart(placed));
  const refused = $derived(
    reading.state === "ready"
      ? reading.list.repositories.filter((r) => r.refusal)
      : [],
  );

  /** A step's words, said on hover and to a screen reader: done, not yet, or why it cannot be known yet. */
  function stepWords(slice: Slice, step: (typeof STEPS)[number]): string {
    const done = stepDone(slice, step);
    const name = t(STEP_WORDS[step]);
    if (done === null)
      return t("designs-step-unknown", {
        step: name,
        why:
          slice.notYet[step as "answered" | "seenInPlay"] ??
          t("designs-step-unknown-why"),
      });
    if (!done && step === "seenInPlay" && slice.seen?.unread?.length)
      return t("designs-step-seen-unread", {
        step: name,
        passed: slice.seen.passed,
        named: slice.seen.named,
        unread: slice.seen.unread.length,
      });
    if (!done && step === "seenInPlay" && slice.seen)
      return t("designs-step-seen-count", {
        step: name,
        passed: slice.seen.passed,
        named: slice.seen.named,
        accepted: slice.seen.accepted ?? 0,
      });
    return done
      ? t("designs-step-done", { step: name })
      : t("designs-step-not", { step: name });
  }

  /** A build's words: the mod and version, or the commit (kit 1.292.0). */
  function builtWords(built: Built): string {
    return "commit" in built
      ? t("designs-built-by-commit", { commit: built.commit })
      : t("designs-built-in", { mod: built.mod, version: built.version });
  }

  function open(wait: Wait, repository: string) {
    const where = waitPlace(wait, repository, here().game);
    if (where) go(where);
  }

  onMount(load);
  readsAgain(["everywhere", "own"], load);
</script>

<!-- One design's panel, drawn among those going or in the fold of finished ones (0.224.0). -->
{#snippet design({ repository, project }: Placed, list: DesignsList)}
  {@const shown = parts(project)}
  {@const sums = totals(project)}
  <section
    class="panel"
    aria-labelledby={`project-${repository}-${project.id}`}
  >
    <h2 id={`project-${repository}-${project.id}`}>{project.title}</h2>
    <p class="small muted">
      {t("designs-where", {
        repository,
        id: project.id,
        when: project.lastChanged ?? t("designs-not-committed"),
      })}
    </p>
    <p class="totals">
      {t("designs-totals", {
        slices: sums.slices,
        built: sums.built,
        seen: sums.seen,
        waiting: sums.waiting,
      })}
    </p>
    {#if project.records.length > 0}
      <p class="small">
        {t("designs-records")}
        {#each once(project.records, String) as record, n (record)}
          {#if n > 0},
          {/if}<code>{record}</code>
        {/each}
      </p>
    {/if}

    {#if shown.firm.length > 0}
      <table class="slices">
        <caption class="hidden-words"
          >{t("designs-table", { title: project.title })}</caption
        >
        <thead>
          <tr>
            <th scope="col">{t("designs-col-slice")}</th>
            {#each STEPS as step (step)}
              <th scope="col" class="step-col">{t(STEP_WORDS[step])}</th>
            {/each}
            <th scope="col">{t("designs-col-waits")}</th>
          </tr>
        </thead>
        <tbody>
          {#each shown.firm as slice (slice.id)}
            {@const key = sliceKey(repository, slice)}
            {@const offer = handoffOffer(slice)}
            <tr
              id={`slice-${key}`}
              class:focused={here().focus.slice === key}
              class:needs={slice.needsYou}
            >
              <th scope="row">
                <code>{slice.id}</code>
                <span class="name">{slice.name}</span>
                {#if slice.piecesLive > 0}
                  <span class="small muted"
                    >{t("designs-pieces", {
                      built: slice.piecesBuilt,
                      live: slice.piecesLive,
                    })}</span
                  >
                {/if}
                <span class="handoff-offer">
                  <button
                    type="button"
                    class="action"
                    disabled={offer === "built"}
                    aria-expanded={offer === "built"
                      ? undefined
                      : handingOff === key}
                    onclick={() =>
                      (handingOff = handingOff === key ? null : key)}
                    >{t(OFFER_WORDS[offer])}</button
                  >{#if offer === "built"}<span class="small muted"
                      >{t("designs-hand-off-built-why")}</span
                    >{/if}
                </span>
                {#if testRows(slice).length > 0}
                  <span class="tests small"
                    >{t("designs-test-rows")}
                    {#each testRows(slice) as row (testRowKey(row))}
                      {@const where = testPlace(
                        list,
                        row,
                        repository,
                        here().game,
                      )}
                      {#if where}
                        <button
                          type="button"
                          class="action test-row"
                          aria-label={row.repository === null
                            ? t("designs-test-row", { row: row.row })
                            : t("designs-test-row-in", {
                                row: row.row,
                                repository: row.repository,
                              })}
                          onclick={() => go(where)}>{testRowKey(row)}</button
                        >
                      {:else}
                        <span class="muted">{testRowKey(row)}</span>
                      {/if}
                    {/each}</span
                  >
                {/if}
              </th>
              {#each STEPS as step (step)}
                {@const done = stepDone(slice, step)}
                {@const words = stepWords(slice, step)}
                <td class="step-col">
                  <span
                    class="mark"
                    class:done={done === true}
                    class:unknown={done === null}
                    title={words}
                    aria-hidden="true"
                    >{done === true ? "●" : done === null ? "◌" : "○"}</span
                  >{#if step === "seenInPlay" && seenCount(slice)}<span
                      class="count small"
                      aria-hidden="true">{seenCount(slice)}</span
                    >{#if slice.seen?.accepted}<span
                        class="count small"
                        aria-hidden="true"
                        >{t("designs-seen-accepted", {
                          count: slice.seen.accepted,
                        })}</span
                      >{/if}{/if}<span class="hidden-words">{words}</span>
                </td>
              {/each}
              <td class="waits">
                {#if slice.needsYou}
                  <span class="needs-word">{t("designs-needs-you")}</span>
                {/if}
                {#each slice.waitsFor as wait, n (n)}
                  {#if waitPlace(wait, repository, null)}
                    <button
                      type="button"
                      class="action wait"
                      class:owner={wait.owner}
                      onclick={() => open(wait, repository)}
                      >{wait.words}</button
                    >
                  {:else}
                    <span class="wait plain" class:owner={wait.owner}
                      >{wait.words}</span
                    >
                  {/if}
                {/each}
                {#each once(slice.built, builtKey) as built (builtKey(built))}
                  <button
                    type="button"
                    class="action wait built"
                    onclick={() =>
                      go(
                        builtPlace(
                          built,
                          repository,
                          gameOf(list, built.repository ?? repository) ??
                            here().game,
                        ),
                      )}>{builtWords(built)}</button
                  >
                {/each}
              </td>
            </tr>
            {#if handingOff === key}
              <tr class="handoff-row">
                <td colspan={STEPS.length + 2}>
                  <HandoffPanel
                    {repository}
                    slice={slice.id}
                    onclose={() => (handingOff = null)}
                  />
                </td>
              </tr>
            {/if}
          {/each}
        </tbody>
      </table>
    {/if}

    {#if shown.sketches.length > 0}
      <h3 class="small">{t("designs-sketches")}</h3>
      <ul class="sketches">
        {#each shown.sketches as slice (slice.id)}
          <li id={`slice-${sliceKey(repository, slice)}`}>
            <code>{slice.id}</code>
            {slice.name}
            {#if slice.waitsFor.length > 0}
              <span class="small"
                >({t("designs-sketch-waits", {
                  waits: slice.waitsFor.map((w) => w.words).join("; "),
                })})</span
              >
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#if showAll && shown.gone.length > 0}
      <h3 class="small">{t("designs-gone")}</h3>
      <ul class="sketches">
        {#each shown.gone as slice (slice.id)}
          <li>
            <code>{slice.id}</code>
            {slice.name}:
            {slice.state === "dropped"
              ? t("designs-dropped", { why: slice.why ?? "" })
              : t("designs-merged", { into: slice.into ?? "" })}
          </li>
        {/each}
      </ul>
    {:else if shown.gone.length > 0}
      <p class="small muted">
        {t("designs-gone-hidden", { count: shown.gone.length })}
      </p>
    {/if}
  </section>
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
      <p class="muted">{t("designs-none")}</p>
    {:else}
      <div class="switches">
        <label class="show-all">
          <input type="checkbox" bind:checked={together} />
          {t("designs-run-together")}
        </label>
        {#if !together}
          <label class="show-all">
            <input type="checkbox" bind:checked={showAll} />
            {t("designs-show-all")}
          </label>
        {/if}
      </div>
    {/if}
    {#if together && placed.length > 0}
      <RunTogether list={reading.list} />
    {:else if placed.length > 0}
      {@const list = reading.list}
      {#each apart.going as one (`${one.repository}/${one.project.id}`)}
        {@render design(one, list)}
      {/each}
      {#if apart.finished.length > 0}
        <details class="finished" bind:open={finishedOpen}>
          <summary
            >{t("designs-finished", { count: apart.finished.length })}</summary
          >
          <p class="small muted">{t("designs-finished-how")}</p>
          {#each apart.finished as one (`${one.repository}/${one.project.id}`)}
            {@render design(one, list)}
          {/each}
        </details>
      {/if}
    {/if}
    <p class="small muted">{t("designs-how")}</p>
  {/if}
</svelte:boundary>

<style>
  .switches {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 20px;
  }
  .handoff-offer {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    margin-top: 4px;
  }
  .show-all {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    min-height: 44px;
  }
  .finished > summary {
    min-height: 44px;
    padding: 10px 0;
    font-weight: 600;
    cursor: pointer;
  }
  .totals {
    font-weight: 600;
  }
  .slices {
    width: 100%;
    border-collapse: collapse;
  }
  .slices th,
  .slices td {
    padding: 6px 8px;
    border-top: 1px solid var(--colour-line);
    text-align: start;
    vertical-align: top;
  }
  .slices th[scope="row"] {
    font-weight: 400;
  }
  .name {
    display: block;
  }
  .step-col {
    text-align: center;
    width: 6.5em;
  }
  .count {
    margin-inline-start: 4px;
  }
  .tests {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
    margin-top: 4px;
  }
  .mark {
    font-size: 1.2rem;
    color: var(--colour-text-muted);
  }
  .mark.done {
    color: var(--colour-success);
  }
  .waits {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .wait.owner {
    font-weight: 600;
  }
  .plain {
    padding: 4px 0;
  }
  .needs-word {
    font-weight: 600;
    color: var(--colour-accent);
  }
  tr.needs {
    background-image: linear-gradient(var(--tint-accent), var(--tint-accent));
  }
  tr.focused {
    outline: 2px solid var(--colour-accent);
  }
  .sketches {
    color: var(--colour-text-muted);
    padding-inline-start: 1.2em;
  }
  .hidden-words {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
