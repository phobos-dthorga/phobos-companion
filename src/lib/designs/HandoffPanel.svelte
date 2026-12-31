<script lang="ts">
  import { onMount } from "svelte";
  import { agents } from "../agents/state.svelte";
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import type { Failure } from "../shell/types";
  import { readQueue } from "../sessions/desktopClient";
  import OpenHandoff from "../sessions/OpenHandoff.svelte";
  import type { Handoff as Waiting, Queue } from "../sessions/starting";
  import { readHandoff, saveToQueue } from "./desktopClient";
  import { reportMarkdown } from "./presentation";
  import type { Handoff } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { locked } = thisPage();

  /**
   * One slice's handoff (0.202.0; phobos-rimworld's slice ho-s4, HO7 and HO8 of its `docs/development/design-handoffs.md`): the
   * kit's `design-progress handoff ID` as the prompt a session is given, with Copy. It says first whether it hands off to build, to
   * plan (no go yet) or to build with warnings. **Save to the queue** (kit 1.295.0), shown where agent sessions are in use, keeps
   * the handoff in this program's handoffs folder on a press, so a session starting in the repository the slice is built in is told
   * of it: the list's own, or another where all of it is built there (kit 1.312.0). Once saved, the same button as on Sessions opens it
   * in the person's editor (0.244.0). It never writes a list, a card or a claim.
   */
  let {
    repository,
    slice,
    onclose,
  }: { repository: string; slice: string; onclose: () => void } = $props();

  type Reading =
    | { state: "reading" }
    | { state: "ready"; handoff: Handoff; prompt: string }
    | { state: "failed"; failure: Failure };

  /** Each mode's words, as a message key (written out, so the catalogue check finds each). */
  const MODE_WORDS = {
    build: "designs-handoff-mode-build",
    warn: "designs-handoff-mode-warn",
    plan: "designs-handoff-mode-plan",
    built: "designs-handoff-mode-built",
  } as const;

  let reading = $state<Reading>({ state: "reading" });
  let copied = $state<"done" | "failed" | null>(null);
  /** What saving to the queue said: being saved, saved under an ID, refused with the kit's reason, or a failure. */
  let queued = $state<
    | { state: "saving" }
    | { state: "saved"; id: string; repository: string }
    | { state: "refused"; reason: string }
    | { state: "failed"; failure: Failure }
    | null
  >(null);
  /** The handoff as it waits in the queue, once it is saved there. */
  let waiting = $state<{ queue: Queue; handoff: Waiting } | null>(null);

  async function queue() {
    queued = { state: "saving" };
    const answer = await saveToQueue(repository, slice);
    if (answer.state !== "ready")
      queued = { state: "failed", failure: answer.failure };
    else if (answer.queued.ok) {
      const { id, repository: builtIn } = answer.queued.handoff;
      queued = { state: "saved", id, repository: builtIn };
      const read = await readQueue();
      const handoff =
        read.state === "ready" &&
        read.answer.handoffs.find((one) => one.id === id);
      if (handoff) waiting = { queue: read.answer, handoff };
    } else queued = { state: "refused", reason: answer.queued.refusal };
  }

  async function load() {
    reading = { state: "reading" };
    copied = null;
    queued = null;
    waiting = null;
    const answer = await readHandoff(repository, slice);
    reading =
      answer.state === "ready"
        ? {
            state: "ready",
            handoff: answer.handoff,
            prompt: reportMarkdown(answer.handoff.report),
          }
        : { state: "failed", failure: answer.failure };
  }

  async function copy(prompt: string) {
    try {
      await navigator.clipboard.writeText(prompt);
      copied = "done";
    } catch {
      copied = "failed";
    }
  }

  onMount(load);
</script>

<div
  class="handoff"
  role="region"
  aria-label={t("designs-handoff-region", { slice })}
>
  {#if reading.state === "reading"}
    <p class="muted">{t("designs-handoff-reading", { slice })}</p>
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={load} />
  {:else if !reading.handoff.data.ok}
    <p class="problem">
      {t("designs-handoff-refused", {
        slice,
        reason: reading.handoff.data.refusal,
      })}
    </p>
  {:else}
    {@const data = reading.handoff.data}
    <p class="mode">{t(MODE_WORDS[data.mode] ?? MODE_WORDS.build)}</p>
    {#if data.mode !== "built"}
      <div class="actions">
        <button
          type="button"
          class="action"
          onclick={() => reading.state === "ready" && copy(reading.prompt)}
          >{t("designs-handoff-copy")}</button
        >
        <span class="small" role="status"
          >{#if copied === "done"}{t(
              "designs-handoff-copied",
            )}{:else if copied === "failed"}{t("copy-failed")}{/if}</span
        >
        {#if agents.shown}
          <button
            type="button"
            class="action"
            disabled={queued?.state === "saving" || locked()}
            onclick={queue}>{t("designs-handoff-queue")}</button
          >
          <span class="small" role="status"
            >{#if queued?.state === "saving"}{t(
                "designs-handoff-queue-saving",
              )}{:else if queued?.state === "saved"}{t(
                "designs-handoff-queued",
                { id: queued.id, repository: queued.repository },
              )}{:else if queued?.state === "refused"}{t(
                "designs-handoff-queue-refused",
                { reason: queued.reason },
              )}{/if}</span
          >
        {/if}
      </div>
      {#if waiting}
        <div class="actions">
          <OpenHandoff
            handoff={waiting.handoff}
            opensIn={waiting.queue.opensIn}
            way={waiting.queue.way}
          />
        </div>
      {/if}
      {#if queued?.state === "failed"}
        <FailurePanel failure={queued.failure} onretry={queue} />
      {/if}
    {/if}
    <!-- The prompt scrolls, so it takes the keyboard's focus to be read with the arrow keys. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <pre
      class="prompt"
      tabindex="0"
      aria-label={t("designs-handoff-prompt")}>{reading.prompt}</pre>
  {/if}
  <button type="button" class="action" onclick={onclose}
    >{t("designs-handoff-close")}</button
  >
</div>

<style>
  .handoff {
    display: grid;
    gap: 8px;
    padding: 8px 0;
  }
  .mode {
    font-weight: 600;
    margin: 0;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .prompt {
    max-height: 22rem;
    overflow: auto;
    white-space: pre-wrap;
    margin: 0;
    padding: 8px 10px;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    background: var(--colour-canvas);
  }
  .handoff > .action:last-child {
    justify-self: start;
  }
</style>
