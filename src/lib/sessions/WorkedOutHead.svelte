<script lang="ts">
  import WhoseWord from "./WhoseWord.svelte";

  /** A panel's heading whose every line is worked out by plain code, which it says beside it (0.250.0). */
  let { id, title }: { id: string; title: string } = $props();
</script>

<div class="head">
  <h2 {id}>{title}</h2>
  <WhoseWord />
</div>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 6px;
  }
  h2 {
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
  }
</style>
