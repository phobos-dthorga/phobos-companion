<script lang="ts">
  import { pieces } from "./presentation";
  import type { Spans } from "./types";

  /** Text with the words found marked in place, never as markup. */
  let { text, spans }: { text: string; spans: Spans | undefined } = $props();
</script>

{#each pieces(text, spans) as piece, index (index)}{#if piece.marked}<mark
      >{piece.text}</mark
    >{:else}{piece.text}{/if}{/each}
