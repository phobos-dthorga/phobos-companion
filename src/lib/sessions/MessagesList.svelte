<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import { messageWords, readMessages, takeBack } from "./desktopClient";
  import ScrollMark from "./ScrollMark.svelte";
  import {
    mayTakeBack,
    since,
    STATE_WORDS,
    type Message,
    type Messages,
  } from "./speaking";
  import When from "./When.svelte";

  /**
   * Messages (0.244.0; CC49 and CC56 of `docs/starting-and-speaking.md`): the last week's, the person's own and those sessions left each
   * other, each with how far it got. Only our own hook and the reading command say so. The words are read from their file as one is opened,
   * and one no session has read can be taken back. Nothing at all while no message was left.
   */
  let { now, round }: { now: Date; round: number } = $props();
  const { locked } = thisPage();

  let found = $state<Messages | null>(null);
  let failure = $state<Failure | null>(null);
  let words = $state<Record<string, string>>({});
  let told = $state<{ words: string; refused: boolean } | null>(null);
  let pressing = $state(false);
  let request = 0;

  async function load() {
    const mine = ++request;
    const answer = await readMessages();
    if (mine !== request) return;
    failure = answer.state === "ready" ? null : answer.failure;
    if (answer.state === "ready") found = answer.answer;
  }
  $effect(() => {
    void round;
    untrack(() => void load());
  });

  const nameOf = (one: { name?: string }) => one.name || t("message-no-name");

  async function open(message: Message) {
    if (words[message.id] !== undefined) return;
    const answer = await messageWords(message.id);
    words[message.id] =
      answer.state !== "ready"
        ? answer.failure.detail
        : (answer.answer.words ?? answer.answer.refusal ?? "");
  }

  async function back(message: Message) {
    if (pressing) return;
    pressing = true;
    const answer = await takeBack(message.id);
    told =
      answer.state !== "ready"
        ? { words: answer.failure.detail, refused: true }
        : answer.answer.ok
          ? { words: t("message-taken-back"), refused: false }
          : {
              words: t("sessions-refused", {
                why: answer.answer.refusal ?? "",
              }),
              refused: true,
            };
    delete words[message.id];
    await load();
    pressing = false;
  }
</script>

{#if failure || (found && (found.messages.length > 0 || found.unread.length > 0))}
  <section class="panel" aria-labelledby="messages-title">
    <h2 id="messages-title">{t("message-title")}</h2>
    {#if failure}<FailurePanel {failure} onretry={load} />{/if}
    <p class="small muted">{t("message-how")}</p>
    {#if told}
      <p class="small" class:refused={told.refused} role="status">
        {told.words}
      </p>
    {/if}
    <ul>
      {#each found?.messages ?? [] as message (message.id)}
        <li>
          <ScrollMark state={message.state} />
          <div>
            <strong>{t(STATE_WORDS[message.state])}</strong>
            <span class="small muted"><When iso={since(message)} {now} /></span>
            <div class="small">
              {message.from.kind === "person"
                ? t("message-from-you", { to: nameOf(message.to) })
                : t("message-from-to", {
                    from: nameOf(message.from),
                    to: nameOf(message.to),
                  })}
            </div>
            {#if message.state !== "takenBack"}
              <details
                class="small"
                ontoggle={(event) => {
                  if (event.currentTarget.open) void open(message);
                }}
              >
                <summary>{t("handoff-words")}</summary>
                <pre>{words[message.id] ?? ""}</pre>
              </details>
            {/if}
            {#if mayTakeBack(message)}
              <button
                type="button"
                class="action"
                disabled={pressing || locked()}
                onclick={() => void back(message)}
                >{t("sessions-take-back")}</button
              >
            {/if}
          </div>
        </li>
      {/each}
    </ul>
    {#each found?.unread ?? [] as file (file.file)}
      <p class="small refused">
        {t("message-unread-file", { file: file.file, why: file.why })}
      </p>
    {/each}
  </section>
{/if}

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    gap: 4px 14px;
    padding-block: 10px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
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
  .refused {
    color: var(--colour-risk);
  }
</style>
