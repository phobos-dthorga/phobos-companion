<script lang="ts">
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import { sliceDrafts } from "./drafts.svelte";
  import {
    keyOf,
    replaceable,
    type MarkKind,
    type Offer,
    type Prepare,
  } from "./nextWork";
  import SliceWords from "./SliceWords.svelte";

  /**
   * The buttons of one slice that can be started (0.250.0; CC72, CC76, CC102): a box for the person's words, which go first in its handoff,
   * whole; **Prepare**, which puts that handoff in the queue and starts nothing; and **It is not ready**, which takes the same words as the
   * reason. One in a group can be kept apart from it (0.252.0, CC103). At the level that only shows, none of these is offered.
   */
  let {
    slice,
    offers,
    busy,
    joined = false,
    onprepare,
    onmark,
  }: {
    slice: Offer;
    /** The level offers anything at all. */
    offers: boolean;
    busy: boolean;
    /** It stands in a group with others. */
    joined?: boolean;
    onprepare: Prepare;
    onmark: (slice: Offer, kind: MarkKind, words?: string) => Promise<void>;
  } = $props();
  const { here, locked } = thisPage();

  let box = $state<HTMLTextAreaElement>();
  /** The button that wanted words while the box was empty. */
  let asked = $state<"" | "next-not-ready-words" | "next-mine-words">("");
  const key = $derived(keyOf(slice));
  const words = $derived(sliceDrafts.get(key)?.trim() ?? "");
  const held = $derived(busy || locked());
  const mine = $derived(replaceable(slice.queued));

  function wants(which: typeof asked): boolean {
    asked = words === "" ? which : "";
    if (asked) box?.focus();
    return asked !== "";
  }
</script>

{#if offers}
  <SliceWords
    {key}
    name={slice.name}
    label={t("next-words-for", { name: slice.name })}
    hint={t("next-words-hint")}
    bind:box
  >
    {#if !slice.queued || mine}
      <button
        type="button"
        class="action"
        aria-label={t(mine ? "next-prepare-mine-one" : "next-prepare-one", {
          name: slice.name,
        })}
        disabled={held}
        onclick={() => {
          if (!mine || !wants("next-mine-words"))
            void onprepare([slice], words, key);
        }}>{t(mine ? "next-prepare-mine" : "next-prepare")}</button
      >
    {/if}
    <button
      type="button"
      class="action"
      aria-label={t("next-not-ready-one", { name: slice.name })}
      disabled={held}
      onclick={() => {
        if (!wants("next-not-ready-words"))
          void onmark(slice, "not-ready", words);
      }}>{t("next-not-ready")}</button
    >
  </SliceWords>
  {#if asked && words === ""}
    <p class="small asked" role="status">{t(asked)}</p>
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
    {#if joined || slice.apart}
      <button
        type="button"
        class="action"
        aria-label={t(slice.apart ? "next-together-one" : "next-apart-one", {
          name: slice.name,
        })}
        disabled={held}
        onclick={() => onmark(slice, slice.apart ? "together" : "apart")}
        >{t(slice.apart ? "next-together" : "next-apart")}</button
      >
    {/if}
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
  .asked {
    color: var(--colour-risk);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
