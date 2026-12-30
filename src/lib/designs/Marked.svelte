<script lang="ts">
  import { markWords } from "./finding";

  /** A text with the words typed in the search box marked in it (0.234.0). */
  let { text, typed }: { text: string; typed: string } = $props();
</script>

{#each markWords(text, typed) as piece, n (n)}{#if piece.marked}<mark
      >{piece.text}</mark
    >{:else}{piece.text}{/if}{/each}

<style>
  mark {
    color: var(--colour-canvas);
    background: var(--colour-accent);
    border-radius: 2px;
  }
</style>
