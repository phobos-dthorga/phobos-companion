<script lang="ts">
  import { LOCALE, t } from "../i18n/runtime";
  import { formatSize } from "../shell/sizes";
  import { byKind, CHANGE_WORDS, KIND_WORDS, pathParts } from "./presentation";
  import type { FileChange } from "./types";

  /**
   * The files a commit changed, by kind (0.239.0; before, a part of the code viewer). Beside each file, a bar as long as its lines are
   * to the longest file's: what it gained, then what it lost. It is the picture's equal for the keyboard and for reading aloud.
   */
  let {
    files,
    chosen,
    over = null,
    onopen,
    onover,
  }: {
    files: FileChange[];
    /** The file whose code is shown; null while the picture is open. */
    chosen: string | null;
    /** The file pointed at in the picture, or here by the pointer or the keyboard. */
    over?: string | null;
    onopen: (file: FileChange) => void;
    onover: (path: string | null) => void;
  } = $props();

  let list = $state<HTMLElement | null>(null);

  // A file opened from the picture or by J and K may be out of sight in a long list.
  $effect(() => {
    if (chosen !== null)
      list
        ?.querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({ block: "nearest" });
  });

  // A piece pointed at in the picture brings its row into view. Only the list moves, so the piece stays under the pointer; a row
  // pointed at or focused here is in view already.
  $effect(() => {
    if (over === null || !list) return;
    const row = list.querySelector<HTMLElement>(".file.over");
    if (!row || row.matches(":hover, :focus")) return;
    const room = list.getBoundingClientRect();
    const own = row.getBoundingClientRect();
    if (own.top < room.top) list.scrollTop -= room.top - own.top;
    else if (own.bottom > room.bottom)
      list.scrollTop += own.bottom - room.bottom;
  });

  const most = $derived(
    Math.max(1, ...files.map((file) => file.additions + file.deletions)),
  );
  /** A bar's length: by the square root, so a file of a few lines is still seen beside one of hundreds. */
  const long = (lines: number) => `${Math.sqrt(lines / most) * 100}%`;
  const share = (file: FileChange) =>
    `${(file.additions / Math.max(1, file.additions + file.deletions)) * 100}%`;
</script>

<nav class="files" aria-label={t("code-files-label")} bind:this={list}>
  {#each byKind(files) as group (group.kind)}
    <h3>{t(KIND_WORDS[group.kind])}</h3>
    <ul>
      {#each group.files as file (file.path)}
        {@const where = pathParts(file.path)}
        {@const size = file.sizeAfter ?? file.sizeBefore}
        <li>
          <button
            type="button"
            class="file"
            class:over={over === file.path}
            aria-pressed={chosen === file.path}
            onclick={() => onopen(file)}
            onpointerenter={() => onover(file.path)}
            onpointerleave={() => onover(null)}
            onfocus={() => onover(file.path)}
            onblur={() => onover(null)}
          >
            <span class="file-line">
              <span class="file-name">{where.name}</span>
              <span class="counts">
                {#if file.binary && size != null}
                  <span class="muted">{formatSize(size, LOCALE)}</span>
                {:else if !file.binary}
                  <span class="plus"
                    >{t("code-added-count", { count: file.additions })}</span
                  >
                  <span class="minus"
                    >{t("code-removed-count", { count: file.deletions })}</span
                  >
                {/if}
              </span>
            </span>
            <span class="file-facts">
              <span class="file-folder muted">{where.folder}</span>
              {#if file.change !== "changed"}
                <span class="section-tag">{t(CHANGE_WORDS[file.change])}</span>
              {/if}
            </span>
            {#if file.additions + file.deletions > 0}
              <span
                class="bar"
                aria-hidden="true"
                style:width={long(file.additions + file.deletions)}
                ><span style:width={share(file)}></span></span
              >
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {/each}
</nav>

<style>
  .files {
    min-height: 0;
    padding: 6px 10px 14px;
    overflow-y: auto;
  }
  h3 {
    margin: 10px 0 4px;
    font-size: var(--type-caption);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--colour-text-muted);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .file {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    width: 100%;
    min-height: var(--control-min);
    padding: 4px 10px 9px;
    font: inherit;
    font-size: var(--type-small);
    text-align: start;
    color: var(--colour-text);
    background: transparent;
    border: 2px solid transparent;
    border-radius: 4px;
    cursor: pointer;
  }
  .file:hover,
  .file.over {
    background: var(--colour-surface-raised);
    border-color: var(--colour-line);
  }
  .file[aria-pressed="true"] {
    background: var(--colour-surface-soft);
    border-color: var(--colour-accent);
  }
  .file-line {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .file-name {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .counts {
    display: flex;
    flex: none;
    gap: 6px;
    font-size: var(--type-caption);
  }
  .plus {
    color: var(--colour-success);
  }
  .minus {
    color: var(--colour-risk);
  }
  .file-facts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 8px;
    font-size: var(--type-caption);
  }
  .file-folder {
    overflow-wrap: anywhere;
  }
  .section-tag {
    padding-inline: 6px;
    color: var(--colour-text-muted);
    border: 1px solid var(--colour-line);
    border-radius: 3px;
  }
  .bar {
    position: absolute;
    inset-block-end: 4px;
    inset-inline-start: 10px;
    height: 3px;
    max-width: calc(100% - 20px);
    min-width: 4px;
    overflow: hidden;
    background: var(--colour-risk);
    border-radius: 2px;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--colour-success);
  }
</style>
