<script lang="ts">
  import { t } from "../i18n/runtime";
  import { stopReport } from "../reports/desktopClient";
  import type { ReportEntry } from "../reports/types";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { hideLayer, layerKey, layersOf, showLayer } from "./layers.svelte";

  /**
   * Over the atlas (0.140.0): a button for each layer an added plugin has for this game's planet. Pressing one runs that report, and
   * pressing it again takes the layer away.
   */
  let { game, entries }: { game: string; entries: ReportEntry[] } = $props();
  const standing = $derived(layersOf(game));
</script>

<section class="layers" aria-labelledby="map-layers-title">
  <h2 id="map-layers-title">{t("atlas-layers")}</h2>
  <div class="bar">
    {#each entries as entry (layerKey(entry))}
      {@const now = standing[layerKey(entry)]}
      <button
        type="button"
        class="toggle"
        aria-pressed={now?.state === "ready"}
        onclick={() => {
          if (now?.state === "reading") void stopReport(entry);
          else if (now?.state === "ready") hideLayer(game, entry);
          else void showLayer(game, entry);
        }}
      >
        {now?.state === "reading"
          ? t("atlas-layer-stop", { question: entry.question })
          : entry.question}
        <span class="small"
          >{entry.plugin}{#if entry.online}
            · {t("reports-online")}{/if}</span
        >
      </button>
    {/each}
  </div>
  <div aria-live="polite">
    {#each entries as entry (layerKey(entry))}
      {@const now = standing[layerKey(entry)]}
      {#if now?.state === "reading"}
        <ProgressBar
          progress={now.progress}
          fallback={t("atlas-layer-reading", { question: entry.question })}
        />
      {:else if now?.state === "failed"}
        <p class="small failed" role="status">
          {t("atlas-layer-failed", {
            question: entry.question,
            reason: now.why || t("atlas-layer-nothing"),
          })}
        </p>
      {/if}
    {/each}
  </div>
</section>

<style>
  .layers {
    margin: 8px 0 12px;
  }

  h2 {
    margin-bottom: 6px;
    font-size: 1rem;
    font-weight: 600;
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .toggle {
    max-width: 100%;
    overflow-wrap: anywhere;
    text-align: start;
  }

  .toggle .small {
    display: block;
  }

  .failed {
    margin-top: 8px;
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
    overflow-wrap: anywhere;
  }
</style>
