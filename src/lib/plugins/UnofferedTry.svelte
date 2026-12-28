<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { showingOf } from "../media/decode";
  import { readViewable } from "../media/desktopClient";
  import type { PluginJob } from "./types";

  /**
   * One picture or sound a job made and could not offer (0.233.0), drawn or played as it is, with the way to its folder. It is read
   * afresh each time it is shown: a job done again writes over its files under their old names.
   */
  let {
    file,
    onshow,
  }: {
    file: PluginJob["unoffered"][number]["tries"][number];
    onshow: () => void;
  } = $props();

  const path = $derived(file.path);
  /** Undefined while it is read, and null once it can't be shown. */
  let address = $state<string | null | undefined>();

  $effect(() => {
    const from = path;
    let made: string | null = null;
    let gone = false;
    // Asking the host writes to the activity strip's state: untracked, so this effect never waits on its own write.
    void untrack(() => readViewable(from)).then((answer) => {
      if (gone) return;
      if (answer.state === "ready")
        made = URL.createObjectURL(new Blob([answer.bytes as BlobPart]));
      address = made;
    });
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  });
</script>

<figure>
  <figcaption class="small">{file.label}</figcaption>
  {#if address && showingOf(path) === "sound"}
    <audio controls src={address} aria-label={file.label}></audio>
  {:else if address}
    <img src={address} alt={file.label} onerror={() => (address = null)} />
  {:else if address === null}
    <p class="small muted">{t("unoffered-unshown")}</p>
  {/if}
  <button type="button" class="action" onclick={onshow}
    >{t("unoffered-show", { label: file.label })}</button
  >
</figure>

<style>
  figure {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    margin: 0;
  }

  figcaption {
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  p {
    margin: 0;
  }

  audio {
    width: 300px;
    max-width: 100%;
  }

  img {
    max-width: 100%;
    max-height: 320px;
    background: var(--colour-canvas);
  }
</style>
