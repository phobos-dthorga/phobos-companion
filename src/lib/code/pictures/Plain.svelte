<script lang="ts">
  import type { PictureProps } from "./types";

  /**
   * What a stark theme shows instead of a picture (0.239.0; the owner, 15 Dec 2026, of High contrast: "keep it stark"): each group of
   * files as a row of blocks, one a file, as long as its lines are to the longest file's; what it lost is hatched.
   */
  let {
    model,
    groupNames,
    folded,
    chosen,
    over,
    onopen,
    onover,
  }: PictureProps = $props();

  /** A block's length; folded, a third of it, so a change of many files still fits the strip. */
  const long = (lines: number) => {
    const share = Math.sqrt(lines / Math.max(1, model.most));
    return folded ? `${6 + share * 22}px` : `${8 + share * 72}px`;
  };
</script>

<!-- The list beside it is its equal for the keyboard and for reading aloud, so Tab passes it by though it may scroll. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="plain" class:folded tabindex="-1">
  {#each model.groups as group, index (index)}
    <div class="group">
      {#if !folded}<p>{groupNames[index]}</p>{/if}
      <div class="blocks">
        {#each group.files as at (at)}
          {@const file = model.files[at]!}
          {@const lines = file.additions + file.deletions}
          <span
            class="block"
            class:chosen={chosen === file.path || over === file.path}
            style:width={long(lines)}
            onclick={() => onopen(file.index)}
            onpointerenter={() => onover(file.path)}
            onpointerleave={() => onover(null)}
            ><span
              class="lost"
              style:width={`${lines > 0 ? (file.deletions / lines) * 100 : 0}%`}
            ></span></span
          >
        {/each}
      </div>
    </div>
  {/each}
</div>

<style>
  .plain {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 14px 28px;
    height: 100%;
    padding-block: 16px;
    /* Beside the totals, whose words grow with the text size. */
    padding-inline: calc(22px + 9.5rem) 22px;
    overflow-y: auto;
  }
  .plain.folded {
    align-content: center;
    gap: 5px 12px;
    padding: 6px 22px;
  }
  .plain.folded .blocks {
    gap: 3px;
  }
  .plain.folded .block {
    height: 12px;
    border-width: 1px;
  }
  /* The totals stand in a row over it. */
  @container window (max-width: 56.25rem) {
    .plain:not(.folded) {
      padding: 5rem 16px 12px;
    }
  }
  p {
    margin: 0 0 4px;
    font-size: var(--type-small);
    font-weight: 600;
  }
  .blocks {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .block {
    height: 26px;
    background: var(--colour-surface-soft);
    border: 2px solid var(--colour-success);
    cursor: pointer;
  }
  .block.chosen {
    outline: 3px solid var(--colour-accent);
    outline-offset: 1px;
  }
  .lost {
    display: block;
    height: 100%;
    margin-inline-start: auto;
    background: repeating-linear-gradient(
      135deg,
      var(--colour-risk) 0 3px,
      transparent 3px 7px
    );
  }
</style>
