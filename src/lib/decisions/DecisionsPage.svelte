<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import AskSession from "../notes/AskSession.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { formatWhen } from "../shell/dates";
  import type { Failure } from "../shell/types";
  import DecisionCard from "./DecisionCard.svelte";
  import { byRecord, chosenLabel, grouped } from "./presentation";
  import type { DecisionsList } from "./types";
  import { answerDecision, readDecisions } from "./desktopClient";
  import { thisPage } from "../shell/thisPage.svelte";

  const { here, readsAgain } = thisPage();

  /**
   * Decisions (0.22.0; docs/later.md, item 4): every question the agents left for the owner, in every repository, with options and
   * the agent's lean; answered ones wait below until an agent acts on them. Pressing Decide records the answer through the kit; the
   * page changes nothing else.
   */
  type Reading =
    | { state: "reading" }
    | { state: "ready"; list: DecisionsList }
    | { state: "failed"; failure: Failure };

  let reading = $state<Reading>({ state: "reading" });
  let busy = $state<string | null>(null);
  let changing = $state<string | null>(null);
  let told = $state<{ ok: boolean; words: string } | null>(null);

  async function load() {
    const answer = await readDecisions();
    reading =
      answer.state === "ready"
        ? { state: "ready", list: answer.list }
        : { state: "failed", failure: answer.failure };
  }

  /**
   * A link to one card (0.197.0, from the Designs page): `decision` is `repository/id`; the card's id joins them with a dash. Gone to
   * once for each link, on a page kept in memory too (0.210.0), so reading again after Decide stays put.
   */
  const wanted = $derived(here().focus.decision ?? null);
  const listed = $derived(reading.state === "ready");
  $effect(() => {
    if (!wanted || !listed) return;
    const id = `decision-${wanted.replace("/", "-")}`;
    untrack(async () => {
      await tick();
      document.getElementById(id)?.scrollIntoView({ block: "center" });
    });
  });

  async function decide(
    repository: string,
    id: string,
    question: string,
    option: string,
    words: string,
  ) {
    busy = `${repository}/${id}`;
    told = null;
    const answer = await answerDecision(repository, id, option, words);
    busy = null;
    if (answer.state !== "done") {
      told = {
        ok: false,
        words: t("decisions-failed", { reason: answer.failure.detail }),
      };
    } else if (!answer.result.ok) {
      told = {
        ok: false,
        words: t("decisions-failed", { reason: answer.result.refusal ?? "" }),
      };
    } else {
      told = { ok: true, words: t("decisions-done", { question }) };
      changing = null;
    }
    await load();
  }

  const groups = $derived(
    reading.state === "ready" ? grouped(reading.list) : [],
  );

  onMount(load);
  readsAgain(["everywhere", "own"], load);
</script>

<div class="eyebrow accent">{t("decisions-kicker")}</div>
<h1>{t("decisions-title")}</h1>
<p class="lead">{t("decisions-lead")}</p>

<div aria-live="polite">
  {#if told}
    <p class={told.ok ? "told" : "told refused"} role="status">{told.words}</p>
  {/if}
</div>

{#if reading.state === "reading"}
  <p class="muted">{t("decisions-reading")}</p>
  <Placeholder shape="rows" />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else if groups.length === 0}
  <p class="muted">{t("decisions-none")}</p>
{:else}
  <p class="count">
    {reading.list.waiting > 0
      ? t("decisions-waiting", { count: reading.list.waiting })
      : t("decisions-none-waiting")}
  </p>
  {#each groups as group (group.repository)}
    <section aria-labelledby={`decisions-${group.repository}`}>
      <h2 id={`decisions-${group.repository}`}>{group.repository}</h2>
      {#if group.refusal}
        <div class="panel-part refused-file" data-ask>
          <p class="problem">
            {t("decisions-refused", { repository: group.repository })}
          </p>
          <p>{t("decisions-refused-safe")}</p>
          <p>{t("decisions-refused-next")}</p>
          <div class="buttons">
            <AskSession
              about={t("decisions-refused-ask", {
                repository: group.repository,
              })}
              question={t("decisions-refused-ask-question")}
            />
          </div>
          <details>
            <summary>{t("failure-details")}</summary>
            <pre>{group.refusal}</pre>
          </details>
        </div>
      {/if}
      {#each byRecord(group.open) as part (part.record)}
        <h3 class="record">
          {part.record
            ? t("decisions-record", { record: part.record })
            : t("decisions-no-record")}
        </h3>
        {#each part.decisions as decision (decision.id)}
          <DecisionCard
            {decision}
            repository={group.repository}
            busy={busy === `${group.repository}/${decision.id}`}
            ondecide={(option, words) =>
              decide(
                group.repository,
                decision.id,
                decision.question,
                option,
                words,
              )}
          />
        {/each}
      {/each}
      {#if group.answered.length > 0}
        <h3 class="answered-title">
          {t("decisions-answered", { count: group.answered.length })}
        </h3>
        <p class="small muted">
          {t("decisions-answered-who", { repository: group.repository })}
        </p>
        {#each byRecord(group.answered) as part (part.record)}
          <h4 class="record">
            {part.record
              ? t("decisions-record", { record: part.record })
              : t("decisions-no-record")}
          </h4>
          <ul class="answered">
            {#each part.decisions as decision (decision.id)}
              {@const key = `${group.repository}/${decision.id}`}
              <li>
                {#if changing === key}
                  <DecisionCard
                    {decision}
                    repository={group.repository}
                    busy={busy === key}
                    ondecide={(option, words) =>
                      decide(
                        group.repository,
                        decision.id,
                        decision.question,
                        option,
                        words,
                      )}
                  />
                {:else}
                  <div class="question">{decision.question}</div>
                  <div class="small">
                    {t("decisions-you-chose", {
                      choice: chosenLabel(decision, t("decisions-other")),
                      when: formatWhen(decision.answer?.time),
                    })}
                    {#if decision.answer?.words}
                      <span class="muted"> · {decision.answer.words}</span>
                    {/if}
                  </div>
                  <button
                    type="button"
                    class="action"
                    onclick={() => (changing = key)}
                    >{t("decisions-change")}</button
                  >
                {/if}
              </li>
            {/each}
          </ul>
        {/each}
      {/if}
    </section>
  {/each}
{/if}

<style>
  h2 {
    margin: 22px 0 10px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  .count {
    color: var(--colour-comparison);
  }

  .record {
    margin: 14px 0 6px;
    font-size: 0.9375rem;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .answered-title {
    margin: 18px 0 6px;
    font-size: 1rem;
    font-weight: 600;
    color: var(--colour-text-muted);
  }

  .answered {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .answered li {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    padding-block: 10px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }

  .answered li:has(:global(article)) {
    align-items: stretch;
  }

  .refused-file {
    border-color: var(--colour-risk);
  }

  .refused-file .problem {
    color: var(--colour-risk);
    font-weight: 600;
  }

  .refused-file p + p {
    margin-top: 6px;
  }

  .refused-file .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }

  .refused-file details {
    margin-top: 8px;
    font-size: var(--type-small);
  }

  .refused-file summary {
    min-height: var(--control-min);
    display: flex;
    align-items: center;
    cursor: pointer;
  }

  .refused-file pre {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
  }

  .told {
    padding: 6px 10px;
    border: 1px solid var(--colour-success);
    border-radius: 4px;
  }

  .told.refused {
    border-color: var(--colour-risk);
  }
</style>
