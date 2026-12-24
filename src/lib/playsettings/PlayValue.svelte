<script lang="ts">
  import { t } from "../i18n/runtime";
  import { cut } from "./play";

  /** One saved value (0.220.0): a long one is cut until asked for whole, and none is ever offered to an AI or drawn in a picture
   * once it was hidden (`secret`). */
  let {
    text,
    name,
    secret = false,
  }: { text: string; name: string; secret?: boolean } = $props();

  let whole = $state(false);
  const short = $derived(cut(text));
</script>

{#if secret}
  <code data-secret>{text}</code>
{:else}
  <code>{whole ? text : short.text}</code>
  {#if short.cut}
    <button
      type="button"
      class="action small"
      aria-expanded={whole}
      aria-label={t(whole ? "play-value-less-of" : "play-value-whole-of", {
        name,
      })}
      onclick={() => (whole = !whole)}
      >{t(whole ? "play-value-less" : "play-value-whole")}</button
    >
  {/if}
{/if}

<style>
  code {
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }
</style>
