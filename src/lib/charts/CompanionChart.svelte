<script lang="ts">
  /*
   * A kit chart drawn through OptionChart, the one component that talks to ECharts. A flame graph's box, pressed, is handed to
   * `onpick` (0.155.0) when it is about something.
   */
  import type { ChartBlockData, Ref } from "../reports/types";
  import { chartHeight, chartOptions } from "./chartOptions";
  import { readChartTheme } from "./chartTheme";
  import { flameHeight, flameOptions, pickedRef } from "./flame";
  import OptionChart from "./OptionChart.svelte";

  let {
    chart,
    label,
    onfailed,
    onpick,
  }: {
    chart: ChartBlockData;
    label: string;
    onfailed: () => void;
    onpick?: (ref: Ref) => void;
  } = $props();

  function picked(index: number) {
    const ref = pickedRef(chart, index);
    if (ref) onpick?.(ref);
  }
</script>

{#if chart.kind === "flame"}
  <OptionChart
    options={(reducedMotion) =>
      flameOptions(chart, readChartTheme(), reducedMotion, !!onpick)}
    height={flameHeight(chart)}
    {label}
    {onfailed}
    onpick={picked}
  />
{:else}
  <OptionChart
    options={(reducedMotion) =>
      chartOptions(chart, readChartTheme(), reducedMotion)}
    height={chartHeight(chart)}
    {label}
    {onfailed}
  />
{/if}
