<script lang="ts">
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { formatUnixWhen } from "../shell/dates";
  import { dollars } from "../shell/money";
  import JobAtWork from "./JobAtWork.svelte";
  import { putBackJob, showAnswers } from "./desktopClient";
  import { HOW_WORDS, outcome, SHOWN } from "./jobs";
  import { jobs, useJobs } from "./jobs.svelte";
  import type { PluginJob } from "./types";

  /**
   * What plugins did (0.139.0, `docs/plugin-abilities.md`): each job the person said yes to, the newest first, with what it put where,
   * what it left and what it says it cost. What it changed in repositories can be put back, for the newest twenty.
   */
  let all = $state(false);
  /** The job whose files are about to be put back, at the first press. */
  let undoing = $state<string | null>(null);
  let busy = $state(false);
  let said = $state<{ job: string; ok: boolean; words: string } | null>(null);
  const shown = $derived(all ? jobs.list : jobs.list.slice(0, SHOWN));

  async function putBack(job: PluginJob) {
    busy = true;
    undoing = null;
    said = null;
    const answer = await putBackJob(job.id);
    busy = false;
    if (answer.state !== "ready") {
      said = {
        job: job.id,
        ok: false,
        words: t("jobs-undo-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    useJobs(answer.jobs);
    const now = answer.jobs.find((one) => one.id === job.id);
    const left = now ? outcome(now).left.length : 0;
    said = {
      job: job.id,
      ok: left === 0,
      words: left === 0 ? t("jobs-undone") : t("jobs-undone-some"),
    };
  }

  async function show(job: PluginJob) {
    const answer = await showAnswers(job.id);
    said =
      answer.state === "ready"
        ? null
        : {
            job: job.id,
            ok: false,
            words: t("jobs-answers-failed", { reason: answer.failure.detail }),
          };
  }
</script>

<section id="settings-plugin-jobs" class="jobs" aria-labelledby="jobs-title">
  <h3 id="jobs-title">{t("jobs-title")}</h3>
  <p class="small">{t("jobs-body")}</p>
  {#if jobs.list.length === 0}
    <p class="muted small">{t("jobs-none")}</p>
  {/if}
  <ul>
    {#each shown as job (job.id)}
      {@const { put, left } = outcome(job)}
      <li>
        <h4>{job.title}</h4>
        <p class="small muted">
          {t("jobs-by", {
            name: job.name,
            version: job.version,
            when: formatUnixWhen(job.started),
          })}
        </p>
        {#if job.how === "running"}
          <JobAtWork {job} />
        {:else}
          <p class="how {job.how}">{t(HOW_WORDS[job.how])}</p>
          {#if job.why}<p class="small">{job.why}</p>{/if}
          <ul class="small facts">
            {#each job.said as line, index (index)}<li>{line}</li>{/each}
            {#if job.how === "done" && put > 0}
              <li>{t("jobs-put", { count: put })}</li>
            {/if}
            {#each left as file, index (index)}
              <li>{t("jobs-left", { path: file.path, why: file.why })}</li>
            {/each}
            {#if job.extra > 0}
              <li>{t("jobs-extra", { count: job.extra })}</li>
            {/if}
            {#each job.asked as asked (asked.id)}
              <li>
                {t("jobs-asked", {
                  id: asked.id,
                  got: asked.got,
                  tries: asked.tries,
                  model: asked.with,
                  service: asked.service,
                })}
                {#if asked.most > 0}
                  {t("jobs-asked-cost", { spent: dollars(asked.spent) })}
                {/if}
                {#if asked.trouble}
                  {t("jobs-asked-trouble", { why: asked.trouble })}
                {/if}
              </li>
            {/each}
            {#if job.spent && job.cost}
              <li>
                {t("jobs-spent", {
                  spent: job.spent,
                  most: job.cost.most,
                  currency: job.cost.currency,
                })}
              </li>
            {:else if job.cost}
              <li>
                {t("jobs-spent-unsaid", {
                  most: job.cost.most,
                  currency: job.cost.currency,
                })}
              </li>
            {/if}
            {#each job.unpicked as why, index (index)}
              <li>{t("jobs-unpicked", { why })}</li>
            {/each}
          </ul>
          <details class="small">
            <summary>{t("jobs-was-to")}</summary>
            <ul>
              {#each job.does as line, index (index)}<li>{line}</li>{/each}
              {#each job.files as file, index (index)}
                <li>{file.repository}: {file.path}</li>
              {/each}
            </ul>
          </details>
          <div class="buttons">
            {#if job.answers}
              <button
                type="button"
                class="action"
                onclick={() => void show(job)}
                >{t("jobs-answers", { title: job.title })}</button
              >
            {/if}
            {#if job.picks.length > 0}
              <button
                type="button"
                class="action"
                onclick={() => goPage("picks")}
                >{t("jobs-picks", { count: job.picks.length })}</button
              >
            {/if}
            {#if job.undo && undoing !== job.id}
              <button
                type="button"
                class="action"
                disabled={busy}
                onclick={() => (undoing = job.id)}
                >{t("jobs-undo", { title: job.title })}</button
              >
            {/if}
          </div>
          {#if undoing === job.id}
            <p class="small">{t("jobs-undo-ask", { count: put })}</p>
            <div class="buttons">
              <button
                type="button"
                class="action danger"
                disabled={busy}
                onclick={() => void putBack(job)}>{t("jobs-undo-yes")}</button
              >
              <button
                type="button"
                class="action"
                onclick={() => (undoing = null)}>{t("jobs-undo-no")}</button
              >
            </div>
          {/if}
        {/if}
        <div aria-live="polite">
          {#if said?.job === job.id}
            <p class={said.ok ? "told" : "told refused"} role="status">
              {said.words}
            </p>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
  {#if jobs.list.length > SHOWN}
    <button type="button" class="action" onclick={() => (all = !all)}
      >{all
        ? t("jobs-fewer")
        : t("jobs-all", { count: jobs.list.length })}</button
    >
  {/if}
</section>

<style>
  .jobs {
    margin: 12px 0 0;
    padding: 16px 20px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  h3 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.1rem;
    font-weight: 600;
  }

  h4 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .jobs > ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .jobs > ul > li {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid var(--colour-line);
  }

  li,
  p {
    overflow-wrap: anywhere;
  }

  .how {
    margin: 6px 0;
    font-weight: 600;
  }

  .how.done {
    color: var(--colour-success);
  }

  .how.failed,
  .how.cut-short {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
  }

  .facts,
  details ul {
    margin: 4px 0;
    padding-inline-start: 20px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }

  .told {
    margin-top: 10px;
    padding: 6px 10px;
    border: 1px solid var(--colour-success);
    border-radius: 4px;
  }

  .told.refused {
    border-color: var(--colour-risk);
  }
</style>
