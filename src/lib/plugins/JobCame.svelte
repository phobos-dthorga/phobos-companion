<script lang="ts">
  import { t } from "../i18n/runtime";
  import { cameWords } from "./jobs";
  import type { PluginJob } from "./types";

  /** What had come, and what it cost, when a job did not end well (0.211.0): said before anyone pays for it again. */
  let { job }: { job: PluginJob } = $props();

  const came = $derived(cameWords(job));
</script>

{#if came.length > 0}
  <p class="small">
    <strong>{came.map(({ key, args }) => t(key, args)).join(" ")}</strong>
  </p>
{/if}

<style>
  p {
    margin: 6px 0 0;
    overflow-wrap: anywhere;
  }
</style>
