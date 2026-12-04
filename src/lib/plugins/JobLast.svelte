<script lang="ts">
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { formatUnixWhen } from "../shell/dates";
  import { HOW_WORDS, outcome } from "./jobs";
  import type { PluginJob } from "./types";

  /**
   * What a plugin's newest job came to (0.143.0), over that plugin's own page: how it ended, what it says, and the way to Picks when it
   * offered something there. All of it, with Put back, is among what plugins did, in Settings.
   */
  let { job }: { job: PluginJob } = $props();

  const left = $derived(outcome(job).left);
</script>

<p class="small">
  <strong>{job.title}</strong>
  <span class="muted"> · {formatUnixWhen(job.ended ?? job.started)}</span>
</p>
<p class="small" role="status">
  {t(HOW_WORDS[job.how])}
  {#if job.why}{job.why}{/if}
</p>
{#if job.said.length + left.length + job.unpicked.length > 0}
  <ul class="small">
    {#each job.said as line, index (index)}<li>{line}</li>{/each}
    {#each left as file, index (index)}
      <li>{t("jobs-left", { path: file.path, why: file.why })}</li>
    {/each}
    {#each job.unpicked as why, index (index)}
      <li>{t("jobs-unpicked", { why })}</li>
    {/each}
  </ul>
{/if}
<div class="buttons">
  {#if job.picks.length > 0}
    <button type="button" class="action" onclick={() => goPage("picks")}
      >{t("jobs-picks", { count: job.picks.length })}</button
    >
  {/if}
  <button
    type="button"
    class="action"
    onclick={() => goPage("settings", { panel: "plugin-jobs" })}
    >{t("jobs-last-all")}</button
  >
</div>

<style>
  p {
    margin: 6px 0 0;
    overflow-wrap: anywhere;
  }

  ul {
    margin: 4px 0 0;
    padding-inline-start: 20px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }
</style>
