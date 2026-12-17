<script lang="ts">
  /**
   * Install only what's committed and safe (0.195.0; the owner, 17 Dec 2026): one press reads each repository's plan
   * (phobos-modkit 1.278.0's `installs committed`), one yes installs it from a clean copy of the last commit on GitHub. Mods a
   * session is still working on, commits not pushed yet and updates that warn about saves wait, each with its reason. The host
   * and the kit decide; this only shows the plan and passes back the fingerprint the yes was given to.
   */
  import { t } from "../i18n/runtime";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import ToolLines from "../shell/ToolLines.svelte";
  import { heard, started, type ProgressState } from "../shell/progress";
  import type { OnProgress } from "../shell/progress";
  import { installCommitted, readCommittedPlan } from "./desktopClient";
  import {
    summarise,
    WHY_WORDS,
    type CommittedPlan,
    type CommittedReading,
    type CommittedSummary,
  } from "./committed";

  let {
    game,
    gameName,
    repositories,
    running,
    held,
    onStart,
    onDone,
  }: {
    game: string;
    gameName: string;
    /** The game's repositories that say where their mods are installed. */
    repositories: string[];
    /** The game's processes running now: installing waits until it closes. */
    running: string[];
    /** Whether the page holds every move now (another move at work, or the page showing a kept answer). */
    held: boolean;
    /** Called as the install starts, so the page holds its other moves. */
    onStart: () => void;
    /** Called once it is done (or refused), so the page reads again. */
    onDone: () => Promise<void>;
  } = $props();

  let summary = $state<CommittedSummary | null>(null);
  let working = $state<ProgressState | null>(null);
  let said = $state("");
  let output = $state<string[]>([]);
  let busy = $state(false);

  const hear: OnProgress = (message) => {
    if (working !== null) working = heard(working, message);
  };

  async function readPlans() {
    busy = true;
    said = "";
    output = [];
    summary = null;
    working = started(t("mods-committed-reading"));
    const readings: CommittedReading[] = [];
    for (const repository of repositories) {
      const answer = await readCommittedPlan(game, repository, hear);
      if (answer.state === "failed")
        readings.push({
          repository,
          state: "refused",
          reason: answer.failure.detail,
        });
      else if (!answer.result.ok)
        readings.push({
          repository,
          state: "refused",
          reason: answer.result.refusal ?? answer.result.title,
        });
      else
        readings.push({
          repository,
          state: "ready",
          plan: answer.result.data as unknown as CommittedPlan,
        });
    }
    summary = summarise(readings);
    working = null;
    busy = false;
  }

  async function install() {
    if (summary === null || summary.toRun.length === 0) return;
    const plans = summary.toRun;
    const count = summary.goes.length;
    busy = true;
    onStart();
    working = started(t("mods-committed-working", { count }));
    const lines: string[] = [];
    const words: string[] = [];
    for (const plan of plans) {
      const answer = await installCommitted(
        game,
        plan.repository,
        plan.fingerprint,
        hear,
      );
      if (answer.state === "failed") {
        words.push(
          t("mods-committed-failed", {
            repository: plan.repository,
            reason: answer.failure.detail,
          }),
        );
        continue;
      }
      const result = answer.result;
      words.push(
        result.ok
          ? result.title
          : t("mods-committed-failed", {
              repository: plan.repository,
              reason: result.refusal ?? result.title,
            }),
      );
      lines.push(...(result.data.output ?? []));
    }
    summary = null;
    said = words.join(" ");
    output = lines;
    working = started(t("mods-working-reading"));
    await onDone();
    working = null;
    busy = false;
  }

  /** Puts the keyboard on the question when it opens, so it is read out and answered first. */
  function takeFocus(node: HTMLElement) {
    node.focus();
  }
</script>

<div class="panel-part committed" aria-labelledby="mods-committed-heading">
  <h3 id="mods-committed-heading">{t("mods-committed-heading")}</h3>
  <p>{t("mods-committed-body")}</p>
  <div class="buttons">
    <button
      type="button"
      class="move-button"
      disabled={held || busy || running.length > 0 || repositories.length === 0}
      aria-pressed={summary !== null}
      onclick={readPlans}
    >
      {t("mods-committed-button")}
    </button>
    {#if running.length > 0}
      <span class="muted">{t("mods-blocked-running", { game: gameName })}</span>
    {/if}
  </div>

  {#if working !== null}
    <ProgressBar progress={working} fallback={t("mods-committed-reading")} />
  {/if}

  {#if summary !== null}
    {@const now = summary}
    <div class="confirm" role="group" aria-label={t("mods-confirm-label")}>
      <p class="confirm-question" tabindex="-1" use:takeFocus>
        {now.goes.length > 0
          ? t("mods-committed-confirm", {
              count: now.goes.length,
              game: gameName,
            })
          : t("mods-committed-nothing")}
      </p>
      {#if now.goes.length > 0}
        <ul class="plan">
          {#each now.goes as line (line.repository + line.mod.mod)}
            <li>
              <span aria-hidden="true">↑</span>
              {t("mods-committed-goes", {
                name: line.mod.name,
                installed: line.mod.installed || "?",
                version: line.mod.version || "?",
                count: line.mod.gain.length,
              })}
            </li>
          {/each}
        </ul>
      {/if}
      {#if now.waits.length > 0}
        <p class="confirm-note">
          {t("mods-committed-waits-heading", { count: now.waits.length })}
        </p>
        <ul class="plan">
          {#each now.waits as line (line.repository + line.mod.mod)}
            <li>
              <span aria-hidden="true">⏸</span>
              <strong>{line.mod.name}</strong>:
              {line.mod.reasons.map((r) => t(WHY_WORDS[r.kind])).join("; ")}
              <span class="muted"
                >({line.mod.reasons.map((r) => r.words).join("; ")})</span
              >
            </li>
          {/each}
        </ul>
      {/if}
      {#each now.refused as refused (refused.repository)}
        <p class="confirm-note">
          <span aria-hidden="true">⚠</span>
          {t("mods-committed-refused", {
            repository: refused.repository,
            reason: refused.reason,
          })}
        </p>
      {/each}
      {#if now.leftOut > 0}
        <p class="confirm-note">
          {t("mods-committed-left-out", { count: now.leftOut })}
        </p>
      {/if}
      {#if now.notPushed > 0}
        <p class="confirm-note">
          {t("mods-committed-not-pushed", { count: now.notPushed })}
        </p>
      {/if}
      {#if now.unguarded.length > 0}
        <p class="confirm-note">
          <span aria-hidden="true">⚠</span>
          {t("mods-committed-unguarded", {
            repositories: now.unguarded.join(", "),
          })}
        </p>
      {/if}
      {#if now.claimsUnread}
        <p class="confirm-note">
          <span aria-hidden="true">⚠</span>
          {t("mods-committed-claims-unread")}
        </p>
      {/if}
      <div class="buttons">
        {#if now.goes.length > 0}
          <button
            type="button"
            class="move-button"
            disabled={held || busy || running.length > 0}
            onclick={install}
          >
            {t("mods-committed-yes", { count: now.goes.length })}
          </button>
        {/if}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={() => (summary = null)}
        >
          {now.goes.length > 0
            ? t("mods-action-cancel")
            : t("mods-committed-close")}
        </button>
      </div>
    </div>
  {/if}

  {#if said}
    <p role="status">{said}</p>
    {#if output.length > 0}
      <ToolLines lines={output} summary={t("mods-output")} level={4} />
    {/if}
  {/if}
</div>

<style>
  .committed {
    border-inline-start: 4px solid var(--colour-accent);
    padding-inline-start: 12px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
  }

  .move-button {
    min-height: var(--control-min);
    padding-inline: 20px;
    font: inherit;
    font-weight: 600;
    color: var(--colour-text);
    background: var(--colour-surface-soft);
    border: 2px solid var(--colour-accent);
    border-radius: 4px;
    cursor: pointer;
  }

  .move-button:disabled {
    cursor: not-allowed;
    border-color: var(--colour-line);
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

  .confirm-note {
    margin-block: 4px;
    font-size: var(--type-small);
  }

  .plan {
    margin: 4px 0;
    padding-inline-start: 1.2em;
    max-width: 80ch;
  }
</style>
