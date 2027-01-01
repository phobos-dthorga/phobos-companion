<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { find } from "./found.svelte";
  import Head from "./Head.svelte";
  import { SMILE } from "./play.svelte";

  /** The dragon smiles back (0.256.0, D1 of `docs/delights.md`). A stark theme gets its answer alone, which is a face already. */
  let said = $state(false);
  onMount(() => {
    said = true;
    find("smile");
  });
</script>

<div class="smile">
  <div class="face"><Head eye="happy" mouth="smile" /></div>
  <p role="status">
    {#if said}<span class="hidden-words">{t("play-smile-said")}</span><span
        class="answer">{SMILE}</span
      >{/if}
  </p>
</div>

<style>
  .smile {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    align-items: center;
    padding: 12px 4px;
  }
  .face {
    width: 11rem;
  }
  p {
    margin: 0;
  }
  .answer {
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-size: 2.4rem;
    font-weight: 600;
    color: var(--colour-accent);
  }
  :global(:root[data-stark]) .face {
    display: none;
  }
</style>
