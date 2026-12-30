<script lang="ts">
  import { agents } from "../agents/state.svelte";
  import DecisionsNote from "../decisions/DecisionsNote.svelte";
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { choosePlugin } from "../plugins/desktopClient";
  import { usePlugins } from "../plugins/state.svelte";
  import SessionsLine from "../sessions/SessionsLine.svelte";
  import TurnedBackNote from "../sessions/TurnedBackNote.svelte";
  import type { SessionsAnswer } from "../sessions/types";

  /**
   * First steps for a person who works with agent sessions and has no game (0.240.0): their sessions' line and what waits for them, the
   * same as on a game's Home, or the one press that shows those pages.
   */
  let sessions = $state<SessionsAnswer | null>(null);
  let working = $state(false);
  let failed = $state<string | null>(null);

  async function show() {
    working = true;
    failed = null;
    const answer = await choosePlugin("agent-sessions", "on");
    working = false;
    if (answer.state !== "ready") {
      failed = t("plugins-failed", { reason: answer.failure.detail });
      return;
    }
    usePlugins(answer.plugins);
    goPage("sessions");
  }
</script>

{#if agents.shown}
  <SessionsLine game={null} onanswer={(answer) => (sessions = answer)} />
  <ul class="inbox" aria-label={t("home-needs-label")}>
    {#if sessions}<TurnedBackNote answer={sessions} game={null} />{/if}
    <DecisionsNote game={null} />
  </ul>
{:else}
  <section class="panel" aria-labelledby="with-agents">
    <h2 id="with-agents">{t("first-steps-agents-title")}</h2>
    <p>{t("first-steps-agents-body")}</p>
    <button type="button" class="action" disabled={working} onclick={show}
      >{t("first-steps-agents-show")}</button
    >
    {#if failed}<p class="failed" role="status">{failed}</p>{/if}
  </section>
{/if}

<style>
  h2 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
  }

  .inbox {
    margin: 0 0 16px;
    padding: 0;
    list-style: none;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .inbox:not(:has(> li)) {
    display: none;
  }

  .action {
    margin-top: 10px;
  }

  .failed {
    color: var(--colour-risk);
  }
</style>
