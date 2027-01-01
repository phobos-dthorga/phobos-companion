<script lang="ts" generics="Given extends Record<string, unknown>">
  import type { Component } from "svelte";
  import { playOn } from "./play.svelte";

  /**
   * The one way a small surprise comes onto a page (0.256.0; `docs/delights.md`). While Play is off its code is never fetched. One that
   * cannot be fetched, or fails, shows nothing: it never stands in the way of the page it is on.
   */
  let {
    part,
    given,
  }: {
    /** Fetches it: `() => import("../play/Smile.svelte")`. */
    part: () => Promise<{ default: Component<Given> }>;
    given: Given;
  } = $props();
</script>

{#if playOn()}
  <svelte:boundary>
    {#await part() then one}
      <one.default {...given} />
    {:catch}
      <!-- Nothing: the page is whole without it. -->
    {/await}
    {#snippet failed()}{/snippet}
  </svelte:boundary>
{/if}
