<script lang="ts">
  /*
   * The one component that talks to ECharts (Observatory's ADR-0003 and WyrmGrid's ADR-0004, adopted here). It is given the
   * options to draw, built by a pure function from the theme and whether motion is reduced; it never decides anything. ECharts
   * loads on demand; when it cannot, the parent shows the numbers instead. `onpick` (0.155.0) hears a press on a drawn item, by its
   * place in the data; whatever it opens must also be reachable without a pointer.
   */
  import { onMount } from "svelte";
  import type { EChartsCoreOption, EChartsType } from "./echartsCore";
  import { thisPage } from "../shell/thisPage.svelte";

  const { inFront } = thisPage();

  let {
    options,
    height,
    label,
    onfailed,
    onpick,
  }: {
    options: (reducedMotion: boolean) => EChartsCoreOption;
    height: number;
    label: string;
    onfailed: () => void;
    onpick?: (index: number) => void;
  } = $props();

  let container: HTMLDivElement;
  let instance = $state.raw<EChartsType | null>(null);
  let reducedMotion = $state(false);

  const wanted = $derived(options(reducedMotion));
  let drawnWith: EChartsCoreOption | null = null;

  // A chart on a hidden page keeps its picture and is drawn again on return, only where what it shows has changed.
  $effect(() => {
    if (!instance || !inFront() || wanted === drawnWith) return;
    drawnWith = wanted;
    instance.setOption(wanted, { notMerge: true });
  });

  onMount(() => {
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motionChanged = () => (reducedMotion = motion.matches);
    motionChanged();
    motion.addEventListener("change", motionChanged);
    import("./echartsCore")
      .then(({ init }) => {
        if (cancelled) return;
        const drawn = init(container, undefined, { renderer: "svg" });
        drawn.on("click", (event: { dataIndex?: number }) => {
          if (typeof event.dataIndex === "number") onpick?.(event.dataIndex);
        });
        // Off the screen it has no size to be drawn at.
        observer = new ResizeObserver(() => {
          if (container.clientWidth > 0) drawn.resize();
        });
        observer.observe(container);
        instance = drawn;
      })
      .catch(() => {
        if (!cancelled) onfailed();
      });
    return () => {
      cancelled = true;
      motion.removeEventListener("change", motionChanged);
      observer?.disconnect();
      instance?.dispose();
      instance = null;
    };
  });
</script>

<div
  class="chart"
  bind:this={container}
  role="img"
  aria-label={label}
  style:height={`${height}px`}
></div>

<style>
  .chart {
    width: 100%;
    min-width: 0;
  }
</style>
