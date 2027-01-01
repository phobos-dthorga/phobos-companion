<script lang="ts">
  import { t } from "../i18n/runtime";
  import ReportView from "../reports/ReportView.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { started } from "../shell/progress";
  import { readCrash } from "./desktopClient";
  import { timeWords } from "./presentation";
  import type { CrashReading, Fact } from "./types";

  /**
   * A crash's own reading, opened under it (0.253.0): the tool kit's answer for that very file, where Reports reads only the newest.
   * Opening a crash file may take some seconds, so it is read only when asked for.
   */
  let { fact }: { fact: Fact } = $props();

  let open = $state(false);
  let reading = $state<CrashReading | null>(null);
  const id = $props.id();

  async function read() {
    reading = { state: "reading" };
    reading = await readCrash(fact.crash ?? "");
  }

  function toggle() {
    open = !open;
    if (open && reading?.state !== "ready") void read();
  }
</script>

<button
  type="button"
  class="action"
  aria-expanded={open}
  aria-controls={id}
  aria-label={t("timeline-crash-read-for", { time: timeWords(fact.time) })}
  onclick={toggle}
  >{open ? t("timeline-crash-close") : t("timeline-crash-read")}</button
>
<div class="reading" {id} hidden={!open}>
  {#if reading?.state === "reading"}
    <ProgressBar progress={started()} fallback={t("timeline-crash-reading")} />
  {:else if reading?.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={read} />
  {:else if reading?.state === "ready"}
    <ReportView report={reading.report} />
  {/if}
</div>

<style>
  .reading:not([hidden]) {
    margin-top: 8px;
    padding-inline-start: 12px;
    overflow-x: auto;
    border-inline-start: 2px solid var(--colour-line);
  }
</style>
