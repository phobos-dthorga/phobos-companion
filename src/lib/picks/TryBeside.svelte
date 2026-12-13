<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { fileAddress } from "../media/addresses";
  import { showingOf } from "../media/decode";
  import type { PickTry } from "./types";

  /**
   * What stands beside a try to help the person judge it (0.143.0): a sound's copy with the high notes moved down for an ear that loses
   * them, or its picture. It is drawn and played as it is, and never goes into the game.
   */
  let { label, files }: { label: string; files: NonNullable<PickTry["also"]> } =
    $props();

  let addresses = $state<Record<string, string | null>>({});

  $effect(() => {
    const there = files.filter((file) => file.there);
    // Files listed again may have been made again under their old names (0.174.2): what was drawn before is let go.
    addresses = {};
    // Asking the host writes to the activity strip's state: untracked, so this effect never waits on its own write.
    untrack(() => {
      for (const { path } of there)
        void fileAddress(path).then((address) => {
          addresses[path] = address;
        });
    });
  });
</script>

<section class="beside" aria-label={t("picks-beside-label", { label })}>
  <p class="muted small">{t("picks-beside", { label })}</p>
  {#each files as file, index (index)}
    {@const address = addresses[file.path]}
    <figure>
      <figcaption class="small">{file.label}</figcaption>
      {#if !file.there || address === null}
        <span class="missing">{t("picks-try-missing")}</span>
      {:else if address && showingOf(file.path) === "sound"}
        <audio
          controls
          src={address}
          aria-label={t("picks-beside-file", { file: file.label, label })}
        ></audio>
      {:else if address}
        <img
          src={address}
          alt={t("picks-beside-file", { file: file.label, label })}
        />
      {/if}
    </figure>
  {/each}
</section>

<style>
  .beside {
    margin-bottom: 12px;
  }

  p {
    margin: 0 0 6px;
  }

  figure {
    margin: 0 0 10px;
  }

  figcaption {
    margin-bottom: 4px;
    font-weight: 600;
  }

  audio {
    width: 100%;
    max-width: 640px;
  }

  img {
    max-width: 100%;
    background: var(--colour-canvas);
  }

  .missing {
    color: var(--colour-risk);
    font-size: var(--type-small);
  }
</style>
