<script lang="ts">
  /*
   * One Mermaid diagram (0.154.0), drawn by mermaidCore.ts on demand and shown as a picture, so nothing in it can run or fetch
   * anything. Its source is one press away, and is shown instead whenever it cannot be drawn. It is drawn again when the theme changes.
   */
  import { onMount, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import {
    MAX_SOURCE,
    accessibleText,
    readDiagramTheme,
    svgSize,
  } from "./presentation";
  import { thisPage } from "../shell/thisPage.svelte";

  const { inFront } = thisPage();

  let { source }: { source: string } = $props();

  type Drawn =
    | { state: "drawing" }
    | {
        state: "drawn";
        url: string;
        width: number | null;
        height: number | null;
      }
    | { state: "failed"; detail: string };

  let drawn = $state<Drawn>({ state: "drawing" });
  let sourceShown = $state(false);
  let themeTurn = $state(0);
  let asked = 0;

  const described = $derived(accessibleText(source));
  const showsSource = $derived(sourceShown || drawn.state === "failed");

  function letGo(state: Drawn) {
    if (state.state === "drawn") URL.revokeObjectURL(state.url);
  }

  async function draw(text: string) {
    const turn = ++asked;
    if (text.length > MAX_SOURCE) {
      letGo(drawn);
      drawn = {
        state: "failed",
        detail: t("diagram-too-long", { most: MAX_SOURCE }),
      };
      return;
    }
    try {
      const { drawDiagram } = await import("./mermaidCore");
      const svg = await drawDiagram(text, readDiagramTheme());
      if (turn !== asked) return;
      const size = svgSize(svg);
      const url = URL.createObjectURL(
        new Blob([svg], { type: "image/svg+xml" }),
      );
      letGo(drawn);
      drawn = {
        state: "drawn",
        url,
        width: size?.width ?? null,
        height: size?.height ?? null,
      };
    } catch (problem) {
      if (turn !== asked) return;
      letGo(drawn);
      drawn = {
        state: "failed",
        detail: problem instanceof Error ? problem.message : String(problem),
      };
    }
  }

  // On a hidden page nothing is drawn; coming back draws again only where the source or the theme has changed.
  let drawnFor = "";
  $effect(() => {
    const text = source;
    const wanted = `${themeTurn} ${text}`;
    if (!inFront() || wanted === drawnFor) return;
    drawnFor = wanted;
    untrack(() => void draw(text));
  });

  onMount(() => {
    // The theme lives in the root's style (lib/theme/runtime.ts) and the amount of colour in its data-colour.
    const watch = new MutationObserver(() => (themeTurn += 1));
    watch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style", "data-colour"],
    });
    return () => {
      watch.disconnect();
      asked += 1;
      letGo(drawn);
    };
  });
</script>

<figure class="diagram">
  {#if drawn.state === "drawing"}
    <p class="muted">{t("diagram-drawing")}</p>
  {:else if drawn.state === "drawn"}
    <div class="picture">
      <img
        src={drawn.url}
        alt={described
          ? t("diagram-picture", { description: described })
          : t("diagram-picture-plain")}
        width={drawn.width}
        height={drawn.height}
      />
    </div>
  {:else}
    <p>{t("diagram-failed")}</p>
    <details>
      <summary>{t("diagram-failed-detail")}</summary>
      <p class="detail">{drawn.detail}</p>
    </details>
  {/if}
  {#if drawn.state !== "failed"}
    <button
      type="button"
      class="toggle"
      aria-pressed={sourceShown}
      onclick={() => (sourceShown = !sourceShown)}
      >{t("diagram-show-source")}</button
    >
  {/if}
  {#if showsSource}
    <pre class="source" aria-label={t("diagram-source-label")}>{source}</pre>
  {/if}
</figure>

<style>
  .diagram {
    display: grid;
    gap: 8px;
    justify-items: start;
    margin: 12px 0;
    padding: 12px;
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 6px;
  }
  .picture {
    max-width: 100%;
    overflow-x: auto;
  }
  img {
    display: block;
    max-width: 100%;
    height: auto;
  }
  .source {
    margin: 0;
    padding: 8px;
    max-width: 100%;
    overflow-x: auto;
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-size: var(--type-caption);
    white-space: pre;
    background: var(--colour-surface-soft);
    border-radius: 4px;
  }
  .detail {
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-size: var(--type-caption);
    white-space: pre-wrap;
  }
</style>
