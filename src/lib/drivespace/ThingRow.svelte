<script lang="ts">
  import { LOCALE, t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { formatSize } from "../shell/sizes";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failed } from "../shell/types";
  import { showInFolder } from "./desktopClient";
  import { hundredths, shareWords } from "./presentation";
  import type { Thing } from "./types";

  /**
   * One folder or file on Drive space (0.247.0): its name (which opens it, for a folder with a level of its own), what it is, its size with a
   * bar, and the two things the page can do with it: show it in the file manager, and copy its path. **Every name and path is under
   * `data-secret`**, so no picture of the page and no question to an AI carries one.
   */
  let {
    thing,
    most,
    whole,
    before = "",
    size = formatSize(thing.bytes, LOCALE),
    onopen = null,
  }: {
    thing: Pick<Thing, "name" | "path" | "folder" | "bytes"> & Partial<Thing>;
    /** The longest bar of the list this stands in. */
    most: number;
    /** What its share is of; 0 for none said. */
    whole: number;
    /** The folders it stands in, said under its name. */
    before?: string;
    size?: string;
    onopen?: (() => void) | null;
  } = $props();

  const { here } = thisPage();
  let said = $state<{ ok: boolean; words: string } | null>(null);

  async function show() {
    const answer: { state: "ready" } | Failed = await showInFolder(thing.path);
    said =
      answer.state === "failed"
        ? { ok: false, words: answer.failure.detail }
        : null;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(thing.path);
      said = { ok: true, words: t("drivespace-copied") };
    } catch {
      said = { ok: false, words: t("drivespace-copy-failed") };
    }
  }

  function cleanUp() {
    go({
      page: "settings",
      game: here().game,
      focus: { panel: "cleanup" },
      dialog: null,
    });
  }
</script>

<li class="thing">
  <div class="what">
    {#if onopen}
      <button type="button" class="name" data-thing onclick={onopen}
        ><span aria-hidden="true" class="turn">▸</span><span data-secret
          >{thing.name}</span
        ></button
      >
    {:else}
      <span class="name" data-thing tabindex="-1"
        ><span data-secret>{thing.name}</span></span
      >
    {/if}
    {#if before}<span class="small muted" data-secret>{before}</span>{/if}
    <span class="small muted"
      >{thing.one ??
        t(
          thing.folder ? "drivespace-folder" : "drivespace-file",
        )}{#if thing.folder && thing.files}{" · "}{t("drivespace-files", {
          count: thing.files,
        })}{/if}</span
    >
  </div>
  <div class="room">
    <span class="size">{size}</span>
    {#if whole > 0}<span class="small muted"
        >{shareWords(
          thing.bytes,
          whole,
          LOCALE,
          t("drivespace-under-one"),
        )}</span
      >{/if}
    <span class="bar" aria-hidden="true"
      ><span style:width={`${hundredths(thing.bytes, most)}%`}></span></span
    >
  </div>
  <div class="does">
    <button
      type="button"
      class="action"
      aria-label={t("drivespace-show-one", { name: thing.name })}
      onclick={show}>{t("drivespace-show")}</button
    >
    <button
      type="button"
      class="action"
      aria-label={t("drivespace-copy-one", { name: thing.name })}
      onclick={copy}>{t("drivespace-copy")}</button
    >
    {#if thing.cleanup}
      <button
        type="button"
        class="action"
        aria-label={t("drivespace-cleanup-one", { name: thing.name })}
        onclick={cleanUp}>{t("drivespace-cleanup")}</button
      >
    {/if}
    <span class="small" class:refused={said?.ok === false} role="status"
      >{said?.words ?? ""}</span
    >
  </div>
</li>

<style>
  .thing {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 11rem auto;
    gap: 4px 16px;
    align-items: center;
    padding: 8px 0;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  .what,
  .room {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
  }
  .name {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    min-height: 32px;
    padding: 0;
    font: inherit;
    font-weight: 600;
    text-align: start;
    color: var(--colour-text);
    background: none;
    border: 0;
  }
  button.name {
    min-height: var(--control-min);
    text-decoration: underline;
    text-decoration-color: var(--page-hue);
    text-underline-offset: 4px;
    cursor: pointer;
  }
  .turn {
    color: var(--page-hue);
  }
  .size {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .bar {
    width: 100%;
    height: 8px;
    margin-top: 2px;
    background: var(--colour-surface-soft);
    border-radius: 2px;
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    min-width: 2px;
    background: var(--page-hue);
  }
  .does {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .refused {
    color: var(--colour-risk);
  }
  @container drivespace (max-width: 52rem) {
    .thing {
      grid-template-columns: minmax(0, 1fr) 9rem;
    }
    .does {
      grid-column: 1 / -1;
    }
  }
</style>
