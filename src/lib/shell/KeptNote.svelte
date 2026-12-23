<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { formatWhen } from "./dates";
  import type { KeptMark } from "./desktopClient";
  import { openings } from "./openings";
  import ProgressBar from "./ProgressBar.svelte";
  import { started, type ProgressState } from "./progress";
  import { thisPage } from "./thisPage.svelte";

  /**
   * Said above a page showing its last answer while it reads again (0.116.0; the owner's choice of 28 Nov 2026, "Old at once,
   * then fresh"): when that answer was read, that buttons which change something wait for the fresh one, and a bar for the read.
   * Since 0.213.0 it also says when another version of the tool kit made it.
   * The page is there to read meanwhile, so a picture of it need not wait for the bar.
   * It is drawn with the answer it speaks of, so it is what tells the page's timing that there is something to read (0.214.0).
   */
  let {
    kept,
    progress = started(),
    fallback,
  }: { kept: KeptMark; progress?: ProgressState; fallback: string } = $props();

  // A late answer of a hidden page says nothing of the page now opening.
  const { inFront } = thisPage();
  onMount(() => (inFront() ? openings.showsKept() : undefined));
</script>

<div class="kept">
  <p role="status">
    {t("kept-note", { when: formatWhen(kept.at) })}{#if kept.olderKit}{" "}{t(
        "kept-note-older-kit",
      )}{/if}
  </p>
  <ProgressBar {progress} {fallback} holdsPicture={false} />
</div>

<style>
  .kept {
    margin-block: 8px 12px;
    padding: 8px 12px;
    border-inline-start: 3px solid var(--colour-accent);
    background: var(--colour-surface-raised);
  }

  p {
    margin: 0 0 6px;
  }
</style>
