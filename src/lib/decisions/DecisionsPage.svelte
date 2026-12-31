<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import GuideLink from "../guide/GuideLink.svelte";
  import AskSession from "../notes/AskSession.svelte";
  import CopyWords from "../shell/CopyWords.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { formatWhen } from "../shell/dates";
  import type { Failure } from "../shell/types";
  import DecisionCard from "./DecisionCard.svelte";
  import {
    answerKey,
    answersToTell,
    byRecord,
    chosenLabel,
    grouped,
  } from "./presentation";
  import type { Decision, DecisionsList } from "./types";
  import { readSetUp } from "../sessions/desktopClient";
  import { answerDecision, readDecisions } from "./desktopClient";
  import { thisPage } from "../shell/thisPage.svelte";
  import { tellUnfinished } from "../unfinished/unfinished.svelte";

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

  /**
   * What to tell a session that is not told by itself (0.240.0). A question raised here is kept by this program and is in no file of the
   * repository, so its words are its own, with the command that takes it off the page.
   */
  async function toTell(answered: readonly Decision[]): Promise<string> {
    const listing = (some: readonly Decision[]) =>
      answersToTell(
        some,
        (question, choice) => t("decisions-tell-line", { question, choice }),
        t("decisions-other"),
      );
    const asked = answered.filter((one) => !one.raised);
    const raised = answered.filter((one) => one.raised);
    const parts = asked.length > 0 ? [t("decisions-tell"), listing(asked)] : [];
    if (raised.length > 0) {
      const read = await readSetUp();
      const begins = read.state === "ready" ? read.answer.begins : null;
      parts.push(t("decisions-tell-raised"), listing(raised));
      if (begins)
        parts.push(
          `${t("decisions-tell-settle")}\n\n${begins} decisions settle --root . --id NAME`,
        );
    }
    return `${parts.join("\n\n")}\n`;
  }

  async function decide(
    key: string,
    repository: string,
    id: string,
    question: string,
    option: string,
    words: string,
  ) {
    busy = `${key}/${id}`;
    told = null;
    const answer = await answerDecision(repository, key, id, option, words);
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
      const hears = groups.find((group) => group.key === key)?.told ?? true;
      told = {
        ok: true,
        words: hears
          ? t("decisions-done", { question })
          : t("decisions-done-untold", { question, repository }),
      };
      changing = null;
      tellUnfinished(answerKey(repository, id), null);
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
  <p>{t("decisions-none-how")}</p>
  <div class="buttons">
    <GuideLink entry="term-decision" words={t("decisions-none-guide")} />
    <GuideLink
      entry="task-sessions-together"
      words={t("sessions-setup-title")}
    />
  </div>
{:else}
  <p class="count">
    {reading.list.waiting > 0
      ? t("decisions-waiting", { count: reading.list.waiting })
      : t("decisions-none-waiting")}
  </p>
  {#each groups as group, at (group.key)}
    <section aria-labelledby={`decisions-of-${at}`}>
      <h2 id={`decisions-of-${at}`}>
        {group.repository}{#if group.worktree}<span class="small muted"
            >{" "}{t("decisions-worktree", { name: group.worktree })}</span
          >{/if}
      </h2>
      {#if group.refusal}
        <div class="panel-part refused-file" data-ask>
          <p class="problem">
            {t("decisions-refused", { repository: group.repository })}
          </p>
          <p>{t("decisions-refused-safe")}</p>
          <p>
            {group.told
              ? t("decisions-refused-next", { repository: group.repository })
              : t("decisions-refused-untold", { repository: group.repository })}
          </p>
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
            busy={busy === `${group.key}/${decision.id}`}
            ondecide={(option, words) =>
              decide(
                group.key,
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
        {#if group.told}
          <p class="small muted">
            {t("decisions-answered-who", { repository: group.repository })}
          </p>
        {:else}
          <div class="untold">
            <p>{t("decisions-untold", { repository: group.repository })}</p>
            <div class="buttons">
              <CopyWords
                words={t("decisions-untold-copy")}
                text={() => toTell(group.answered)}
              />
              <button
                type="button"
                class="action"
                onclick={() =>
                  go({
                    page: "sessions",
                    game: here().game,
                    focus: { set: "up" },
                    dialog: null,
                  })}>{t("decisions-untold-setup")}</button
              >
            </div>
          </div>
        {/if}
        {#each byRecord(group.answered) as part (part.record)}
          <h4 class="record">
            {part.record
              ? t("decisions-record", { record: part.record })
              : t("decisions-no-record")}
          </h4>
          <ul class="answered">
            {#each part.decisions as decision (decision.id)}
              {@const key = `${group.key}/${decision.id}`}
              <li>
                {#if changing === key}
                  <DecisionCard
                    {decision}
                    repository={group.repository}
                    busy={busy === key}
                    ondecide={(option, words) =>
                      decide(
                        group.key,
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

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-block: 8px 12px;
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
