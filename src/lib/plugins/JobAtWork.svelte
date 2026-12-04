<script lang="ts">
  import { t } from "../i18n/runtime";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { started } from "../shell/progress";
  import { stopJob } from "./desktopClient";
  import { jobs } from "./jobs.svelte";
  import type { PluginJob } from "./types";

  /** A plugin's job at work (0.139.0): how far it is, and Stop. Shown among what plugins did, and over that plugin's own page. */
  let { job }: { job: PluginJob } = $props();

  let stopping = $state(false);
  let failed = $state<string | null>(null);

  async function stop() {
    stopping = true;
    const why = await stopJob(job.id);
    if (why === null) return;
    stopping = false;
    failed = why;
  }
</script>

<ProgressBar
  progress={jobs.progress[job.id] ?? started()}
  fallback={t("jobs-at-work", { title: job.title })}
  holdsPicture={false}
/>
<p class="small muted">
  {t("jobs-at-work-minutes", { count: job.minutes })}
</p>
<button
  type="button"
  class="action danger"
  disabled={stopping}
  onclick={() => void stop()}
  >{stopping
    ? t("jobs-stopping")
    : t("jobs-stop", { title: job.title })}</button
>
<div aria-live="polite">
  {#if failed}<p class="small">
      {t("jobs-stop-failed", { reason: failed })}
    </p>{/if}
</div>
