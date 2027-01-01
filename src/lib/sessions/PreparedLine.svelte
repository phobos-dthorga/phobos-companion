<script lang="ts">
  import { t } from "../i18n/runtime";
  import type { Queued } from "./nextWork";
  import { COMPANION } from "./starting";
  import When from "./When.svelte";

  /** Who put a handoff in the queue, and when (CC76): the person, a session, or this page by itself at the level that prepares (0.252.0). */
  let { queued, now }: { queued: Queued; now: Date } = $props();
</script>

<p class="small">
  {queued.prepared
    ? t("next-prepared-itself")
    : queued.by === COMPANION
      ? t("next-prepared-by-you")
      : t("next-prepared-by", { who: queued.by })}
  <When iso={queued.at} {now} />
</p>

<style>
  p {
    margin: 0;
    color: var(--colour-observed);
  }
</style>
