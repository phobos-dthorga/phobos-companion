<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import CopyWords from "../shell/CopyWords.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import { notNeeded, readBeside, readQueue } from "./desktopClient";
  import { handoffDraft } from "./drafts.svelte";
  import OpenHandoff from "./OpenHandoff.svelte";
  import {
    COMPANION,
    longOpen,
    sharedWords,
    UNKNOWN_WORDS,
    type Beside,
    type Handoff,
    type Queue,
  } from "./starting";
  import When from "./When.svelte";
  import WriteHandoff from "./WriteHandoff.svelte";

  /**
   * Waiting to start (0.244.0; phobos-rimworld's slice cc-s5; `docs/starting-and-speaking.md`): the handoffs no session has taken, each
   * opened by one press, and a form to write one. **Nothing starts from here.** What cannot run side by side is the plan's own reckoning,
   * read by itself since it takes some seconds, and again only when the queue has changed.
   */
  let { now, round }: { now: Date; round: number } = $props();
  const { locked } = thisPage();

  let queue = $state<Queue | null>(null);
  let failure = $state<Failure | null>(null);
  let beside = $state<Beside[] | "reading" | "failed" | null>(null);
  let told = $state<{ words: string; refused: boolean } | null>(null);
  let pressing = $state(false);
  let reckoned = "";
  let request = 0;

  async function load() {
    const mine = ++request;
    const answer = await readQueue();
    if (mine !== request) return;
    failure = answer.state === "ready" ? null : answer.failure;
    if (answer.state !== "ready") return;
    queue = answer.answer;
    const which = queue.handoffs.map((one) => one.id).join(" ");
    if (which !== reckoned) await reckon(which);
  }
  async function reckon(which: string) {
    reckoned = which;
    // One alone, or none but those in somebody's own words: there is nothing to reckon.
    if (!which) {
      beside = null;
      return;
    }
    if (!Array.isArray(beside)) beside = "reading";
    const answer = await readBeside();
    if (reckoned !== which) return;
    beside = answer.state === "ready" ? answer.answer : "failed";
  }
  $effect(() => {
    void round;
    untrack(() => void load());
  });

  async function drop(handoff: Handoff) {
    if (pressing) return;
    pressing = true;
    const answer = await notNeeded(handoff.id);
    told =
      answer.state !== "ready"
        ? { words: answer.failure.detail, refused: true }
        : answer.answer.ok
          ? {
              words: t("handoff-dropped", { name: handoff.name }),
              refused: false,
            }
          : {
              words: t("sessions-refused", {
                why: answer.answer.refusal ?? "",
              }),
              refused: true,
            };
    await load();
    pressing = false;
  }

  let form = $state<WriteHandoff>();
  /** Puts words in the form for a handoff of the person's own and opens it (0.252.0, for an unlisted idea). False, and nothing touched,
   *  while another is half written. */
  export async function begin(
    name: string,
    words: string,
    repository: string,
  ): Promise<boolean> {
    if (!queue || handoffDraft.name.trim() || handoffDraft.words.trim())
      return false;
    handoffDraft.name = name.slice(0, queue.maxName);
    handoffDraft.words = words.slice(0, queue.maxWords);
    handoffDraft.root =
      queue.projects.find((one) => one.name === repository)?.root ?? "";
    await form?.show();
    return true;
  }

  const besideOf = (id: string) =>
    Array.isArray(beside) ? beside.find((one) => one.id === id) : undefined;
</script>

{#snippet runsBeside(handoff: Handoff)}
  {@const found = besideOf(handoff.id)}
  {#if handoff.own}
    <p class="small muted">{t("handoff-beside-own")}</p>
  {:else if beside === "reading"}
    <p class="small muted">{t("handoff-beside-reading")}</p>
  {:else if beside === "failed"}
    <p class="small muted">{t("handoff-beside-failed")}</p>
  {:else if found}
    {#each found.clashes as shared (`${shared.kind} ${shared.with}`)}
      {@const said = sharedWords(shared, queue?.handoffs)}
      <p class="small not">
        {t(said.key, said.args)}{#if shared.taken}{" "}{t(
            "handoff-beside-taken",
            { with: said.args.with ?? shared.with, who: shared.taken },
          )}{/if}
      </p>
    {/each}
    {#each found.held as words (words)}<p class="small not">{words}</p>{/each}
    {#if found.unknown}
      <p class="small muted">
        {t(UNKNOWN_WORDS[found.unknown] ?? "handoff-beside-unplanned")}
      </p>
    {:else if found.clashes.length === 0 && found.held.length === 0}
      <p class="small muted">{t("handoff-beside-all")}</p>
    {/if}
  {/if}
{/snippet}

<section class="panel" aria-labelledby="waiting-title">
  <h2 id="waiting-title">{t("handoff-title")}</h2>
  {#if failure}
    <FailurePanel {failure} onretry={load} />
  {/if}
  {#if queue}
    <p>
      {queue.handoffs.length > 0
        ? t("handoff-lead", { count: queue.handoffs.length })
        : t("handoff-none")}
    </p>
    {#if told}
      <p class="told small" class:refused={told.refused} role="status">
        {told.words}
      </p>
    {/if}
    <ul>
      {#each queue.handoffs as handoff (handoff.id)}
        <li>
          <h3>{handoff.name}</h3>
          <p class="small muted">
            {handoff.repository} · {handoff.prepared
              ? t("handoff-by-itself")
              : handoff.queuedBy === COMPANION
                ? t("handoff-by-you")
                : t("handoff-by", { who: handoff.queuedBy })}
            <When iso={handoff.queued} {now} />
          </p>
          {#if handoff.mode === "plan"}
            <p class="small">{t("handoff-to-plan")}</p>
          {/if}
          {@render runsBeside(handoff)}
          <div class="buttons">
            <OpenHandoff
              {handoff}
              opensIn={queue.opensIn}
              way={queue.way}
              onopened={load}
            />
            <CopyWords words={t("handoff-copy")} text={handoff.give} />
          </div>
          {#if handoff.opened}
            <p class="small opened">
              {t(
                longOpen(handoff, now)
                  ? "handoff-not-taken-long"
                  : "handoff-not-taken",
              )}
              <When iso={handoff.opened.time} {now} />
            </p>
          {/if}
          <details class="small">
            <summary>{t("handoff-words")}</summary>
            <!-- The words scroll, so they take the keyboard's focus to be read with the arrow keys. -->
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <pre
              tabindex="0"
              aria-label={t("handoff-words-of", {
                name: handoff.name,
              })}>{handoff.give}</pre>
            <p>{t("handoff-not-needed-how")}</p>
            <button
              type="button"
              class="action"
              disabled={pressing || locked()}
              onclick={() => void drop(handoff)}
              >{t("handoff-not-needed")}</button
            >
          </details>
        </li>
      {/each}
    </ul>
    {#each queue.unread as file (file.file)}
      <p class="small not">
        {t("handoff-unread", { file: file.file, why: file.why })}
      </p>
    {/each}
    <WriteHandoff
      bind:this={form}
      projects={queue.projects}
      maxName={queue.maxName}
      maxWords={queue.maxWords}
      onsaved={load}
    />
  {:else if !failure}
    <p class="muted" role="status">{t("handoff-reading")}</p>
  {/if}
</section>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    padding-block: 12px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  li h3 {
    margin-top: 0;
  }
  li p {
    margin-bottom: 6px;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin-block: 8px;
  }
  .not,
  .refused {
    color: var(--colour-risk);
  }
  .opened {
    color: var(--colour-observed);
  }
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  pre {
    max-height: 18rem;
    margin: 0 0 8px;
    overflow: auto;
    white-space: pre-wrap;
  }
</style>
