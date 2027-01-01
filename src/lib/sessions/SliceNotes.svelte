<script lang="ts">
  import { t } from "../i18n/runtime";
  import type { Offer } from "./nextWork";
  import PreparedLine from "./PreparedLine.svelte";
  import When from "./When.svelte";
  import WhoseWord from "./WhoseWord.svelte";

  /** What is to be known of one slice before its buttons: the parts of it that wait, who prepared or took it, and the person's own words. */
  let { slice, now }: { slice: Offer; now: Date } = $props();
</script>

{#each slice.waitingPieces as piece (piece.id)}
  <p class="small">
    {t("next-not-yet", { piece: piece.id, why: piece.waitsOn.join("; ") })}
  </p>
{/each}
{#if slice.queued}
  <PreparedLine queued={slice.queued} {now} />
{:else if slice.taken}
  <p class="small">
    {t(
      slice.taken.state === "notRunning"
        ? "next-taken-gone"
        : "next-taken-unknown",
      { who: slice.taken.by },
    )}
    <When iso={slice.taken.at} {now} />
  </p>
{/if}
{#if slice.filesYours}
  <p class="small">
    <WhoseWord yours />
    {t("next-files-yours", { files: slice.files.join(", ") })}
  </p>
{/if}
{#if slice.apart}
  <p class="small">
    <WhoseWord yours />
    {t("next-kept-apart")}
  </p>
{/if}

<style>
  p {
    margin: 0;
  }
</style>
