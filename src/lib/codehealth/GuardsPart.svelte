<script lang="ts">
  import { t } from "../i18n/runtime";
  import OpenInEditor from "../editors/OpenInEditor.svelte";
  import { nameOf } from "../notes/notes";
  import AskSession from "../notes/AskSession.svelte";
  import RaiseQuestion from "../decisions/RaiseQuestion.svelte";
  import { questionId } from "../decisions/presentation";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import KeptNote from "../shell/KeptNote.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import type { ProgressState } from "../shell/progress";
  import { excusedByGuard, guardsState, newByGuard } from "./presentation";
  import type { GuardsReading, Held } from "./types";

  /**
   * The code guards tab: new copies of a rule the repository keeps in one place first (where, the rule, what to use instead), then
   * each guard with its counts, the matches its exceptions excuse with why, and exceptions that excuse nothing now. Only reads.
   */
  let {
    reading,
    busy,
    progress,
    game,
    repository,
    onretry,
  }: {
    reading: Held<GuardsReading>;
    busy: boolean;
    progress: ProgressState;
    game: string;
    repository: string;
    onretry: () => void;
  } = $props();

  let showExcused = $state(false);

  const shown = $derived(
    reading.state === "ready" ? guardsState(reading.data) : null,
  );
</script>

{#if reading.state === "reading"}
  <ProgressBar {progress} fallback={t("codehealth-guards-reading")} />
  <Placeholder shape="rows" rows={4} />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} {onretry} />
{:else if shown}
  {#if reading.keptAt && busy}
    <KeptNote
      at={reading.keptAt}
      {progress}
      fallback={t("codehealth-guards-reading")}
    />
  {:else if busy}
    <ProgressBar {progress} fallback={t("codehealth-guards-reading")} />
  {/if}
  {#if reading.again}
    <p class="small muted">{t("codehealth-again-failed")}</p>
    <FailurePanel failure={reading.again} {onretry} />
  {/if}

  {#if shown.kind === "off"}
    <section class="panel" aria-labelledby="codehealth-off-title">
      <h2 id="codehealth-off-title">
        {t("codehealth-guards-off-title", { repository })}
      </h2>
      <p>{t("codehealth-guards-off-body")}</p>
      <p class="small">{t("codehealth-guards-off-how")}</p>
    </section>
  {:else if shown.kind === "broken"}
    <section class="panel risk" aria-labelledby="codehealth-broken-title">
      <h2 id="codehealth-broken-title">
        {t("codehealth-guards-broken-title")}
      </h2>
      <p class="code-text">{shown.error}</p>
      <p class="small">{t("codehealth-guards-broken-how")}</p>
    </section>
  {:else}
    {@const data = shown.data}
    <p class="summary">
      {t("codehealth-guards-summary", {
        guards: data.guards.length,
        files: data.files,
        new: data.new.length,
        excused: data.excused.length,
        stale: data.stale.length,
      })}
    </p>

    <section class="panel" aria-labelledby="codehealth-new-title">
      <h2 id="codehealth-new-title">{t("codehealth-new-title")}</h2>
      {#if data.new.length === 0}
        <p class="good">{t("codehealth-new-none")}</p>
      {:else}
        <p class="small muted">{t("codehealth-new-how")}</p>
        {#each newByGuard(data) as group (group.guard.id)}
          <div class="finding-group risk" data-ask>
            <h3>{group.guard.rule}</h3>
            <p class="small">
              <span class="label">{t("codehealth-use-instead")}</span>
              <span class="code-text">{group.guard.use}</span>
            </p>
            <ul class="findings">
              {#each group.findings as copy (`${copy.path}:${copy.line}`)}
                <li>
                  <span class="where">{copy.path}:{copy.line}</span>
                  <code>{copy.text}</code>
                  <OpenInEditor
                    place={{
                      game,
                      repository,
                      file: copy.path,
                      line: copy.line,
                    }}
                  />
                </li>
              {/each}
            </ul>
            <AskSession
              about={t("codehealth-ask-copy", {
                rule: nameOf(group.guard.rule),
              })}
              question={t("codehealth-ask-copy-question")}
              row
            />
            <RaiseQuestion
              {repository}
              id={questionId("guard", group.guard.id)}
              question={t("raise-guard-question", { rule: group.guard.rule })}
              context={t("raise-guard-context", {
                count: group.findings.length,
                use: group.guard.use,
                places: group.findings
                  .map((copy) => `${copy.path}:${copy.line}`)
                  .join(", "),
              })}
            />
          </div>
        {/each}
      {/if}
    </section>

    <section class="panel" aria-labelledby="codehealth-guards-title">
      <h2 id="codehealth-guards-title">{t("codehealth-guards-title")}</h2>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (a table wider than the window scrolls sideways, so the keyboard must reach it) -->
      <div
        class="scroll"
        tabindex="0"
        role="region"
        aria-label={t("codehealth-guards-title")}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">{t("codehealth-col-guard")}</th>
              <th scope="col">{t("codehealth-col-rule")}</th>
              <th scope="col">{t("codehealth-col-use")}</th>
              <th scope="col" class="number">{t("codehealth-col-new")}</th>
              <th scope="col" class="number">{t("codehealth-col-excused")}</th>
            </tr>
          </thead>
          <tbody>
            {#each data.guards as guard (guard.id)}
              <tr>
                <th scope="row" class="code-text">{guard.id}</th>
                <td>{guard.rule}</td>
                <td class="code-text">{guard.use}</td>
                <td class="number" class:risk-text={guard.new > 0}
                  >{guard.new}</td
                >
                <td class="number">{guard.excused}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      {#if data.unread.length > 0}
        <p class="small muted">
          {t("codehealth-unread", { count: data.unread.length })}
        </p>
      {/if}
    </section>

    {#if data.excused.length > 0}
      <section class="panel" aria-labelledby="codehealth-excused-title">
        <h2 id="codehealth-excused-title">
          {t("codehealth-excused-title", { count: data.excused.length })}
        </h2>
        <p class="small muted">{t("codehealth-excused-how")}</p>
        <button
          type="button"
          class="action"
          aria-expanded={showExcused}
          onclick={() => (showExcused = !showExcused)}
          >{showExcused
            ? t("codehealth-excused-hide")
            : t("codehealth-excused-show")}</button
        >
        {#if showExcused}
          {#each excusedByGuard(data) as group (group.guard.id)}
            <div class="finding-group">
              <h3>{group.guard.rule}</h3>
              <ul class="findings">
                {#each group.findings as match (`${match.path}:${match.line}`)}
                  <li>
                    <span class="where">{match.path}:{match.line}</span>
                    <code>{match.text}</code>
                    <span class="why"
                      >{t("codehealth-why", { why: match.why })}</span
                    >
                  </li>
                {/each}
              </ul>
            </div>
          {/each}
        {/if}
      </section>
    {/if}

    {#if data.stale.length > 0}
      <section class="panel" aria-labelledby="codehealth-stale-title">
        <h2 id="codehealth-stale-title">
          {t("codehealth-stale-title", { count: data.stale.length })}
        </h2>
        <p class="small muted">{t("codehealth-stale-how")}</p>
        <ul class="findings">
          {#each data.stale as stale (`${stale.guard}:${stale.path}`)}
            <li>
              <span class="where">{stale.path}</span>
              <span class="small"
                >{t("codehealth-stale-guard", { guard: stale.guard })}</span
              >
              <span class="why">{t("codehealth-why", { why: stale.why })}</span>
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  {/if}
{/if}

<style>
  .summary {
    margin: 0 0 12px;
  }

  .panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-block-end: 16px;
    padding: 16px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    min-width: 0;
  }

  .panel.risk,
  .finding-group.risk {
    border-inline-start: 4px solid var(--colour-risk);
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
  }

  .panel h2 {
    margin: 0;
    font-size: 1.25rem;
  }

  .panel > .action {
    align-self: flex-start;
  }

  .good {
    color: var(--colour-success);
    font-weight: 600;
  }

  .finding-group {
    padding: 8px 12px;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  h3 {
    margin: 0 0 6px;
    font-size: 1rem;
  }

  .label {
    font-weight: 600;
    margin-inline-end: 6px;
  }

  .findings {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .findings li {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .where,
  .code-text,
  code {
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    overflow-wrap: anywhere;
  }

  .where {
    font-weight: 600;
  }

  code {
    color: var(--colour-text);
    white-space: pre-wrap;
  }

  .why {
    font-size: var(--type-small);
    color: var(--colour-text-muted);
  }

  .scroll {
    max-width: 100%;
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--type-small);
  }

  th,
  td {
    padding: 6px 8px;
    border-top: 1px solid var(--colour-line);
    text-align: start;
    vertical-align: top;
  }

  .number {
    text-align: end;
    font-variant-numeric: tabular-nums;
  }

  .risk-text {
    color: var(--colour-risk);
    font-weight: 700;
  }
</style>
