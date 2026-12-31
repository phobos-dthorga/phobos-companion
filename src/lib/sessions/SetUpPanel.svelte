<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import GuideLink from "../guide/GuideLink.svelte";
  import CopyWords from "../shell/CopyWords.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import { readSetUp } from "./desktopClient";
  import type { Failure } from "../shell/types";
  import type { SetUp } from "./types";

  /**
   * Let your sessions work together (0.240.0; `docs/first-run-with-agents.md`): what Claude Code's settings lack for sessions to be told
   * of answers, of what they hold and of time away, with the lines to add. This program writes nothing there: the person adds them,
   * or a session of theirs does. One folded line while anything is missing, open where Home led here; nothing once all is set. A reading
   * that failed is said, since nothing here means that all is set.
   *
   * Since 0.246.0 one command does the same, as a plugin of Claude Code's own (`docs/session-plugin.md`); it comes first. Never both ways at
   * once: where both are there, or the plugin can't find this program, that is said even with nothing missing.
   */
  const { here, readsAgain, onReturn } = thisPage();
  const PART_WORDS: Record<string, string> = {
    away: "sessions-setup-away",
    answers: "sessions-setup-answers",
    notes: "sessions-setup-notes",
    holds: "sessions-setup-holds",
    messages: "sessions-setup-messages",
  };

  let answer = $state<SetUp | null>(null);
  let failure = $state<Failure | null>(null);
  const asked = () => here().focus.set === "up";
  // Its own state: led here twice, a panel folded in between opens again.
  let opened = $state(asked());
  const missing = $derived(answer?.parts.filter((one) => !one.set) ?? []);
  const unread = $derived(answer?.parts.some((one) => one.set === null));
  const plugin = $derived(answer?.plugin ?? null);
  const lost = $derived(plugin !== null && plugin.on && !plugin.works);
  const twice = $derived(plugin !== null && plugin.twice.length > 0);

  async function load() {
    const read = await readSetUp();
    failure = read.state === "ready" ? null : read.failure;
    if (read.state === "ready") answer = read.answer;
  }
  onReturn(() => {
    if (asked()) opened = true;
  });
  onMount(load);
  readsAgain(["sessions"], load);
</script>

{#if failure}
  <section class="panel" aria-label={t("sessions-setup-title")}>
    <h2>{t("sessions-setup-title")}</h2>
    <p>{t("sessions-setup-failed")}</p>
    <FailurePanel {failure} onretry={load} />
  </section>
{:else if plugin && (lost || twice)}
  <section class="panel" aria-label={t("sessions-setup-title")}>
    <h2>{t("sessions-setup-title")}</h2>
    {#if twice}
      <p>{t("sessions-plugin-twice", { name: plugin.name })}</p>
      <ul>
        {#each plugin.twice as id (id)}
          <li>
            <span class="tick" aria-hidden="true">–</span>
            <span>{PART_WORDS[id] ? t(PART_WORDS[id]) : id}</span>
          </li>
        {/each}
      </ul>
      <p>{t("sessions-plugin-twice-how", { path: answer?.file ?? "" })}</p>
    {:else}
      <p>{t("sessions-plugin-lost", { name: plugin.name })}</p>
    {/if}
    <pre>{plugin.remove}</pre>
    <div class="buttons">
      <CopyWords
        words={t("sessions-plugin-copy-remove")}
        text={plugin.remove}
      />
      {#if lost && plugin.command}
        <CopyWords words={t("sessions-plugin-copy")} text={plugin.command} />
      {/if}
      <GuideLink
        entry="task-sessions-together"
        words={t("sessions-setup-guide")}
      />
    </div>
  </section>
{:else if answer?.lines && missing.length > 0}
  <section class="panel" aria-label={t("sessions-setup-title")}>
    <details bind:open={opened}>
      <summary>{t("sessions-setup-summary", { count: missing.length })}</summary
      >
      <p>{t("sessions-setup-body")}</p>
      {#if unread}
        <p class="unread" role="status">
          {t("sessions-setup-unread", { path: answer.file })}
        </p>
      {/if}
      {#if answer.off}
        <p class="unread" role="status">{t("sessions-setup-off")}</p>
      {/if}
      <ul>
        {#each answer.parts as part (part.id)}
          <li>
            <span class="tick" aria-hidden="true">{part.set ? "✓" : "–"}</span>
            <span
              >{PART_WORDS[part.id]
                ? t(PART_WORDS[part.id])
                : part.words}{" "}<span class="muted"
                >{t(
                  part.set
                    ? "sessions-setup-is"
                    : part.set === null
                      ? "sessions-setup-unknown"
                      : "sessions-setup-is-not",
                )}</span
              ></span
            >
          </li>
        {/each}
      </ul>
      {#if plugin?.command}
        <h3>{t("sessions-plugin-title")}</h3>
        <p>{t("sessions-plugin-how", { name: plugin.name })}</p>
        <pre>{plugin.command}</pre>
        <div class="buttons">
          <CopyWords words={t("sessions-plugin-copy")} text={plugin.command} />
          <span class="small muted"
            >{t("sessions-plugin-page", { page: plugin.page })}</span
          >
        </div>
        <h3>{t("sessions-setup-lines-title")}</h3>
      {/if}
      <p>{t("sessions-setup-how")}</p>
      <div class="buttons">
        <CopyWords
          words={t("sessions-setup-copy-ask")}
          text={`${t("sessions-setup-ask", { path: answer.file })}\n\n${answer.lines}\n`}
        />
        <CopyWords
          words={t("sessions-setup-copy-lines")}
          text={`${answer.lines}\n`}
        />
        <GuideLink
          entry="task-sessions-together"
          words={t("sessions-setup-guide")}
        />
      </div>
      <details class="small">
        <summary>{t("sessions-setup-lines")}</summary>
        <p>{t("sessions-setup-file", { path: answer.file })}</p>
        <pre>{answer.lines}</pre>
      </details>
      {#if answer.told}
        <p class="telling">{t("sessions-told-how")}</p>
        <div class="buttons">
          <CopyWords words={t("sessions-told-copy")} text={answer.told} />
          <span class="small muted"
            >{t("sessions-told-file", { path: answer.toldFile ?? "" })}</span
          >
        </div>
      {/if}
    </details>
  </section>
{/if}

<style>
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  h3 {
    margin-block: 14px 4px;
    font-size: 1.0625rem;
    font-weight: 600;
  }
  ul {
    margin: 8px 0 12px;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 1.4rem minmax(0, 1fr);
    padding-block: 4px;
  }
  .tick {
    color: var(--colour-accent);
    font-weight: 600;
  }
  .unread {
    color: var(--colour-risk);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-block: 10px;
  }
  .telling {
    margin-top: 12px;
  }
  p,
  pre,
  .buttons span {
    overflow-wrap: anywhere;
  }
  pre {
    max-height: 22rem;
    margin: 0;
    overflow: auto;
    white-space: pre-wrap;
  }
</style>
