<script lang="ts">
  import { t } from "../i18n/runtime";
  import { showAnswers } from "./desktopClient";
  import { planFinish } from "./jobs.svelte";
  import type { PluginJob } from "./types";

  /** The way to what AI services answered for a job, while it is kept (0.142.0; over the plugin's own page too since 0.211.0), and
   * to finish the job with it when it did not end well: its plan is shown again first, and nothing is asked again. */
  let { job }: { job: PluginJob } = $props();

  let failed = $state<string | null>(null);

  async function show() {
    const answer = await showAnswers(job.id);
    failed =
      answer.state === "ready"
        ? null
        : t("jobs-answers-failed", { reason: answer.failure.detail });
  }

  async function finish() {
    failed = null;
    const answer = await planFinish(job.id);
    if (answer.state === "failed")
      failed = t("jobs-not-planned", { reason: answer.why });
  }
</script>

{#if job.answers}
  <button type="button" class="action" onclick={() => void show()}
    >{t("jobs-answers", { title: job.title })}</button
  >
  {#if job.finish}
    <button type="button" class="action" onclick={() => void finish()}
      >{t("jobs-finish", { title: job.title })}</button
    >
  {/if}
  <div aria-live="polite">
    {#if failed}
      <p class="small" role="status">
        {failed}
      </p>
    {/if}
  </div>
{/if}

<style>
  p {
    margin: 0;
    overflow-wrap: anywhere;
  }
</style>
