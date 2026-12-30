<script lang="ts">
  import { t } from "../i18n/runtime";
  import { timeWords } from "../shell/dates";
  import { ago } from "./presentation";

  /** A moment both ways (SC56): "2:51 pm, 6 minutes ago". Nothing when it is not a time. */
  let { iso, now }: { iso: string | null | undefined; now: Date } = $props();
  const since = $derived(ago(iso, now));
</script>

{#if since && iso}<span class="when"
    >{t("sessions-when", {
      time: timeWords(iso),
      ago: t(since.key, since.args),
    })}</span
  >{/if}

<style>
  .when {
    font-variant-numeric: tabular-nums;
  }
</style>
