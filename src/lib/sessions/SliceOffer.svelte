<script lang="ts">
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import { sliceDrafts } from "./drafts.svelte";
  import { keyOf, type MarkKind, type Offer } from "./nextWork";
  import SliceWords from "./SliceWords.svelte";
  import { COMPANION } from "./starting";
  import WhoseWord from "./WhoseWord.svelte";
  import When from "./When.svelte";

  /**
   * One slice that can be started (0.250.0; CC72, CC76, CC102): a box for the person's words, which go first in its handoff, whole; **Prepare**,
   * which puts that handoff in the queue and starts nothing; and **It is not ready**, which takes the same words as the reason. At the
   * level that only shows, none of these is offered.
   */
  let {
    slice,
    now,
    offers,
    busy,
    onprepare,
    onmark,
  }: {
    slice: Offer;
    now: Date;
    /** The level offers anything at all. */
    offers: boolean;
    busy: boolean;
    onprepare: (slice: Offer, words: string) => Promise<void>;
    onmark: (slice: Offer, kind: MarkKind, words?: string) => Promise<void>;
  } = $props();
  const { here, locked } = thisPage();

  let box = $state<HTMLTextAreaElement>();
  let asked = $state(false);
  const key = $derived(keyOf(slice));
  const words = $derived(sliceDrafts.get(key)?.trim() ?? "");
  const held = $derived(busy || locked());

  async function notReady() {
    asked = words === "";
    if (asked) box?.focus();
    else await onmark(slice, "not-ready", words);
  }
</script>

{#each slice.waitingPieces as piece (piece.id)}
  <p class="small">
    {t("next-not-yet", { piece: piece.id, why: piece.waitsOn.join("; ") })}
  </p>
{/each}
{#if slice.queued}
  <p class="small prepared">
    {slice.queued.by === COMPANION
      ? t("next-prepared-by-you")
      : t("next-prepared-by", { who: slice.queued.by })}
    <When iso={slice.queued.at} {now} />
  </p>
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
{#if offers}
  <SliceWords
    {key}
    name={slice.name}
    label={t("next-words-for", { name: slice.name })}
    hint={t("next-words-hint")}
    bind:box
  >
    {#if !slice.queued}
      <button
        type="button"
        class="action"
        aria-label={t("next-prepare-one", { name: slice.name })}
        disabled={held}
        onclick={() => onprepare(slice, words)}>{t("next-prepare")}</button
      >
    {/if}
    <button
      type="button"
      class="action"
      aria-label={t("next-not-ready-one", { name: slice.name })}
      disabled={held}
      onclick={notReady}>{t("next-not-ready")}</button
    >
  </SliceWords>
  {#if asked && words === ""}
    <p class="small asked" role="status">{t("next-not-ready-words")}</p>
  {/if}
{/if}
<div class="more">
  {#if offers}
    <button
      type="button"
      class="action"
      aria-pressed={slice.first}
      aria-label={t("next-first-one", { name: slice.name })}
      disabled={held}
      onclick={() => onmark(slice, slice.first ? "in-order" : "first")}
      >{t("next-first")}</button
    >
    {#if slice.filesYours}
      <button
        type="button"
        class="action"
        disabled={held}
        onclick={() => onmark(slice, "no-files")}
        >{t("next-files-forget")}</button
      >
    {/if}
  {/if}
  <button
    type="button"
    class="action"
    aria-label={t("next-design-one", { name: slice.name })}
    onclick={() =>
      go({
        page: "designs",
        game: here().game,
        focus: { slice: key },
        dialog: null,
      })}>{t("next-design")}</button
  >
</div>

<style>
  p {
    margin: 0;
  }
  .prepared {
    color: var(--colour-observed);
  }
  .asked {
    color: var(--colour-risk);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
