<script lang="ts">
  import { t } from "../i18n/runtime";
  import type { DiffLine } from "./presentation";

  /** A change, line by line: added lines carry +, removed ones −, and unchanged ones fold away. The Chat page's cards show an
   *  agent's change so (0.75.0), and since 0.225.0 an editor a text the AI proposes. */
  let { lines, label }: { lines: DiffLine[]; label: string } = $props();
</script>

<ol class="diff" aria-label={label}>
  {#each lines as line, i (i)}
    {#if line.mark === "…"}
      <li class="kept small muted">
        {t("chat-write-unchanged", { count: line.count })}
      </li>
    {:else}
      <li
        class={line.mark === "+"
          ? "added"
          : line.mark === "-"
            ? "removed"
            : "kept"}
      >
        <span class="mark" aria-hidden="true"
          >{line.mark === "-" ? "−" : line.mark}</span
        ><span class="sr-only"
          >{line.mark === "+"
            ? t("chat-write-added")
            : line.mark === "-"
              ? t("chat-write-removed")
              : ""}</span
        >{line.text}
      </li>
    {/if}
  {/each}
</ol>

<style>
  /* Every line wraps rather than scrolls; each carries its mark, so colour never says alone what changed. */
  .diff {
    margin: 6px 0;
    padding: 6px 8px;
    list-style: none;
    font-size: var(--type-small);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .diff .mark {
    display: inline-block;
    width: 1.5ch;
  }

  .diff .added {
    border-inline-start: 3px solid var(--colour-success);
    background-image: linear-gradient(var(--tint-success), var(--tint-success));
  }

  .diff .removed {
    border-inline-start: 3px solid var(--colour-risk);
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
