<script lang="ts">
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";
  import { sliceDrafts } from "./drafts.svelte";
  import {
    asOne,
    groupKey,
    replaceable,
    type Group,
    type Prepare,
  } from "./nextWork";
  import SliceWords from "./SliceWords.svelte";

  /**
   * Several slices as one handoff (0.252.0; phobos-rimworld's slice cc-s28, the owner's card of 1 Jan 2027: "All of it"; CC73): one box for
   * the person's words, which go first and whole, and one **Prepare** for all of them. Each keeps its own commit, and the handoff says so.
   */
  let {
    group,
    most,
    busy,
    onprepare,
  }: {
    group: Group;
    /** How many one session takes. */
    most: number;
    busy: boolean;
    onprepare: Prepare;
  } = $props();
  const { locked } = thisPage();

  let box = $state<HTMLTextAreaElement>();
  let asked = $state(false);
  const slices = $derived(asOne(group, most));
  const mine = $derived(slices.some((slice) => replaceable(slice.queued)));
  const key = $derived(groupKey(group));
  const words = $derived(sliceDrafts.get(key)?.trim() ?? "");
  const title = $derived(group.suggested?.name ?? group.projectTitle);

  function press() {
    // Prepared already, with nobody's words: only the person's own make another worth having.
    asked = mine && words === "";
    if (asked) box?.focus();
    else void onprepare(slices, words, key, group.suggested?.name);
  }
</script>

{#if slices.length > 1}
  <div class="joined">
    <SliceWords
      {key}
      name={title}
      label={t("next-words-for-all", { name: title, count: slices.length })}
      hint={t("next-words-hint")}
      bind:box
    >
      <button
        type="button"
        class="action"
        aria-label={t(mine ? "next-prepare-mine-one" : "next-prepare-all-of", {
          name: title,
          count: slices.length,
        })}
        disabled={busy || locked()}
        onclick={press}
        >{mine
          ? t("next-prepare-mine")
          : t("next-prepare-all", { count: slices.length })}</button
      >
    </SliceWords>
    {#if asked && words === ""}
      <p class="small asked" role="status">{t("next-mine-words")}</p>
    {/if}
    {#if slices.length === most && group.slices.length > most}
      <p class="small">{t("next-most", { count: most })}</p>
    {/if}
  </div>
{/if}

<style>
  .joined {
    display: grid;
    gap: 8px;
  }
  p {
    margin: 0;
  }
  .asked {
    color: var(--colour-risk);
  }
</style>
