<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "../i18n/runtime";
  import {
    foldPicture,
    isFolded,
    pictureOpened,
    type PicturePage,
  } from "./pictureFolds.svelte";

  /**
   * A page's large picture with the button that folds it (0.245.0, `pictureFolds.svelte.ts`). Folded, it is not drawn at all, so the page
   * opens on its list and costs less to draw. The button comes first and stays where it is, so the keyboard keeps its place.
   */
  let {
    page,
    name,
    children,
  }: {
    page: PicturePage;
    /** What the picture is, for the button: "the eggs". */
    name: string;
    children: Snippet;
  } = $props();

  // svelte-ignore state_referenced_locally
  pictureOpened(page);
  const folded = $derived(isFolded(page));
  const id = $props.id();
</script>

<div class="fold">
  <button
    type="button"
    class="action"
    aria-expanded={!folded}
    aria-controls={folded ? undefined : id}
    onclick={() => foldPicture(page, !folded)}
    >{folded
      ? t("large-picture-show", { name })
      : t("large-picture-fold", { name })}</button
  >
</div>
{#if !folded}
  <div {id}>{@render children()}</div>
{/if}

<style>
  .fold {
    display: flex;
    margin-block: 8px;
  }

  .fold .action {
    font-size: var(--type-small);
    border-color: var(--colour-line);
  }
</style>
