<script lang="ts">
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import { stateOf, type State } from "./finding";
  import HandoffPanel from "./HandoffPanel.svelte";
  import Marked from "./Marked.svelte";
  import Scales from "./Scales.svelte";
  import {
    STEPS,
    builtKey,
    builtPlace,
    gameOf,
    handoffOffer,
    once,
    seenCount,
    sliceKey,
    stepDone,
    testPlace,
    testRowKey,
    testRows,
    waitPlace,
    type Step,
  } from "./presentation";
  import type { Built, DesignsList, Slice } from "./types";

  /**
   * One firm slice of a design (a row of its own since 0.234.0, a table's row before): where it stands in a word and a scale, its four
   * steps, what it waits on, where it was built, its handoff, and its test rows in a fold.
   */
  let {
    slice,
    repository,
    list,
    typed,
    handing = $bindable(),
  }: {
    slice: Slice;
    repository: string;
    list: DesignsList;
    /** The words in the search box, marked where they are found. */
    typed: string;
    /** The key of the slice whose handoff is open; one at a time on the page. */
    handing: string | null;
  } = $props();

  const { here } = thisPage();

  /** Each step's name, as a message key (written out, so the catalogue check finds each). */
  const STEP_WORDS: Record<Step, string> = {
    designed: "designs-step-designed",
    answered: "designs-step-answered",
    built: "designs-step-built",
    seenInPlay: "designs-step-seen",
  };
  const STATE_WORDS: Record<State, string> = {
    needs: "designs-state-needs",
    ready: "designs-state-ready",
    waits: "designs-state-waits",
    sketch: "designs-state-sketch",
    built: "designs-state-built",
    seen: "designs-state-seen",
  };
  const OFFER_WORDS = {
    build: "designs-hand-off",
    plan: "designs-hand-off-plan",
    built: "designs-hand-off-built",
  } as const;

  const key = $derived(sliceKey(repository, slice));
  const standing = $derived(stateOf(slice) as State);
  const offer = $derived(handoffOffer(slice));
  const rows = $derived(testRows(slice));

  /** A step's words, said on hover and to a screen reader: done, not yet, or why it cannot be known yet. */
  function stepWords(step: Step): string {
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
</script>

<li
  id={`slice-${key}`}
  class={`slice ${standing}`}
  class:focused={here().focus.slice === key}
>
  <Scales
    scales={[{ key, state: standing, along: 0.5, lit: true }]}
    columns={1}
  />
  <div class="main">
    <p class="head">
      <code><Marked text={slice.id} {typed} /></code>
      <span class={`standing ${standing}`}>{t(STATE_WORDS[standing])}</span>
      {#if slice.piecesLive > 0}
        <span class="small muted"
          >{t("designs-pieces", {
            built: slice.piecesBuilt,
            live: slice.piecesLive,
          })}</span
        >
      {/if}
    </p>
    <p class="name"><Marked text={slice.name} {typed} /></p>
    {#if slice.waitsFor.length > 0}
      <div class="line">
        <span class="small muted">{t("designs-waits-on")}</span>
        {#each slice.waitsFor as wait, n (n)}
          {@const where = waitPlace(wait, repository, here().game)}
          {#if where}
            <button
              type="button"
              class="action wait"
              class:owner={wait.owner}
              onclick={() => go(where)}
              ><Marked text={wait.words} {typed} /></button
            >
          {:else}
            <span class="small wait" class:owner={wait.owner}
              ><Marked text={wait.words} {typed} /></span
            >
          {/if}
        {/each}
      </div>
    {/if}
    <div class="line">
      {#each once(slice.built, builtKey) as built (builtKey(built))}
        <button
          type="button"
          class="action"
          onclick={() =>
            go(
              builtPlace(
                built,
                repository,
                gameOf(list, built.repository ?? repository) ?? here().game,
              ),
            )}><Marked text={builtWords(built)} {typed} /></button
        >
      {/each}
      <button
        type="button"
        class="action"
        disabled={offer === "built"}
        aria-expanded={offer === "built" ? undefined : handing === key}
        onclick={() => (handing = handing === key ? null : key)}
        >{t(OFFER_WORDS[offer])}</button
      >
      {#if offer === "built"}<span class="small muted"
          >{t("designs-hand-off-built-why")}</span
        >{/if}
    </div>
    {#if rows.length > 0}
      <details class="tests">
        <summary class="small"
          >{t("designs-test-rows", { count: rows.length })}</summary
        >
        <div class="line">
          {#each rows as row (testRowKey(row))}
            {@const where = testPlace(list, row, repository, here().game)}
            {#if where}
              <button
                type="button"
                class="action"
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
          {/each}
        </div>
      </details>
    {/if}
  </div>
  <ol class="steps">
    {#each STEPS as step (step)}
      {@const done = stepDone(slice, step)}
      {@const words = stepWords(step)}
      <li class:done={done === true} title={words}>
        <span class="mark" aria-hidden="true"
          >{done === true ? "●" : done === null ? "◌" : "○"}</span
        >
        <span aria-hidden="true">{t(STEP_WORDS[step])}</span>
        {#if step === "seenInPlay" && seenCount(slice)}
          <span class="count" aria-hidden="true"
            >{seenCount(slice)}{#if slice.seen?.accepted}
              {t("designs-seen-accepted", {
                count: slice.seen.accepted,
              })}{/if}</span
          >
        {/if}
        <span class="hidden-words">{words}</span>
      </li>
    {/each}
  </ol>
  {#if handing === key}
    <div class="handoff">
      <HandoffPanel
        {repository}
        slice={slice.id}
        onclose={() => (handing = null)}
      />
    </div>
  {/if}
</li>

<style>
  .slice {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 4px 14px;
    padding: 12px 10px;
    border-top: 1px solid var(--colour-line);
  }
  .slice.needs {
    background-image: linear-gradient(var(--tint-accent), var(--tint-accent));
  }
  .slice.focused {
    outline: 2px solid var(--colour-accent);
  }
  .head,
  .line {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 10px;
    align-items: center;
  }
  .line {
    margin-top: 8px;
  }
  .standing {
    padding: 0 9px;
    font-size: var(--type-caption);
    font-weight: 600;
    border: 1px solid var(--colour-line);
    border-radius: 999px;
  }
  .standing.needs {
    color: var(--colour-accent);
    border-color: var(--colour-accent);
  }
  .standing.ready {
    border-color: var(--colour-band-2, var(--colour-observed));
  }
  .name {
    max-width: 75ch;
  }
  .wait {
    max-width: 60ch;
    text-align: start;
  }
  .wait.owner {
    font-weight: 600;
  }
  .tests > summary {
    display: list-item;
    width: fit-content;
    min-height: var(--control-min);
    padding: 11px 8px 0 0;
    cursor: pointer;
  }
  .steps {
    display: flex;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
  }
  .steps li {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 5.4rem;
    text-align: center;
  }
  /* The line that joins a step to the one before it, solid once the step is done. */
  .steps li + li::before {
    content: "";
    position: absolute;
    top: 0.85rem;
    inset-inline: calc(-50% + 0.7rem) calc(50% + 0.7rem);
    border-top: 2px dotted var(--colour-line);
  }
  .steps li.done + li.done::before {
    border-top: 2px solid var(--colour-success);
  }
  .steps li.done {
    color: var(--colour-text);
  }
  .mark {
    font-size: 1.2rem;
    line-height: 1.7rem;
  }
  .done .mark {
    color: var(--colour-success);
  }
  .handoff {
    grid-column: 1 / -1;
    min-width: 0;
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
    .slice {
      grid-template-columns: auto minmax(0, 1fr);
    }
    .steps {
      grid-column: 2;
      margin-top: 6px;
    }
  }
</style>
