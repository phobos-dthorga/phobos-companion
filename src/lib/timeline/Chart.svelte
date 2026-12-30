<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { dayWords, shortDay } from "../shell/dates";
  import { riverColour } from "./colours";
  import MarksLaid from "./MarksLaid.svelte";
  import type { Lane } from "./presentation";
  import { drawChart, MOUTH, type River } from "./rivers";
  import { drawScenery, STAMPS } from "./scenery";
  import { courses, furnish } from "./sea";
  import SeaArt from "./SeaArt.svelte";
  import { cellWords, endWords, monthWords } from "./words";

  /**
   * The overview as a sea chart by night (0.242.0; the owner, 30 Dec 2026: "spectacularly visual"): each product is a river from the
   * day its changelog began to the sea, which is now, as wide on a day as much happened to it, with a mark for the strongest thing.
   * The picture lies behind a grid of real buttons, one for each product and one for each of its days, so the keyboard and a screen
   * reader have what they had when it was a table. A stark theme gets the same rivers plain, with no scenery.
   */
  type Marked = { kind: string; x: number; y: number };

  let {
    lanes,
    days,
    shots,
    only,
    room,
    text,
    onday,
    ononly,
  }: {
    lanes: Lane[];
    days: string[];
    /** How many screenshots were taken on each day. */
    shots: ReadonlyMap<string, number>;
    only: string | null;
    /** How wide the page is; the chart is at least as wide. */
    room: number;
    /** How large the person's text is, against the usual. */
    text: number;
    onday: (day: string) => void;
    ononly: (name: string | null) => void;
  } = $props();

  const chart = $derived(
    drawChart({ lanes, days, shots, width: room, text, note: endWords }),
  );
  const land = $derived(drawScenery(chart));
  const sea = $derived(furnish(chart));
  /** The marks of the river chosen, and all others: every mark is one or the other. */
  const marks = $derived.by(() => {
    const found = { lit: [] as Marked[], dim: [] as Marked[] };
    for (const river of chart.rivers)
      for (const { cell, x, y } of river.stops)
        found[dim(river) ? "dim" : "lit"].push({
          kind: cell.strongest,
          x,
          y: y - 2,
        });
    return found;
  });
  /** Each day in words, once: a chart holds a thousand buttons over sixty days. */
  const said = $derived(new Map(days.map((day) => [day, dayWords(day)])));

  // The chart opens at the newest day and stays there, however it is drawn again, until the person moves it.
  let scroller = $state<HTMLDivElement>();
  let atNewest = true;
  $effect(() => {
    void chart.width;
    if (scroller && atNewest) scroller.scrollLeft = chart.width;
  });
  // One that ended long ago is out of sight from the newest day: choosing it brings its last days into view, and where they led.
  $effect(() => {
    const name = only;
    if (name === null) return;
    untrack(() => {
      const stops = chart.rivers.find((one) => one.lane.name === name)?.stops;
      if (!scroller || !stops?.length) return;
      const from = scroller.scrollLeft + chart.names;
      const to = scroller.scrollLeft + scroller.clientWidth;
      if (stops.some(({ x }) => x > from && x < to)) return;
      scroller.scrollLeft =
        stops[stops.length - 1]!.x - (to - from) / 2 - chart.names;
    });
  });
  function moved() {
    if (!scroller) return;
    const left =
      scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft;
    atNewest = left < 4;
  }

  /** Light round a river: many faint strokes, one in another, so no edge of any is seen. */
  const GLOW = [
    [34, 0.045],
    [25, 0.055],
    [17, 0.07],
    [10, 0.1],
    [5, 0.16],
  ] as const;
  /** A month narrower than this has no room for its year beside it: a new year, and the newest
   * month's, stands beneath. */
  const TIGHT = 112;
  /** How far past the names the water beneath them comes into view. */
  const FADE = 8;
  const colourOf = (river: River) => riverColour(river.place);
  const dim = (river: River) => only !== null && river.lane.name !== only;
  const lit = (river: River) => river.lane.name === only;
  /** Times a mark's own size: a wider day has room for a larger one. */
  const size = $derived(Math.min(1.16, 0.95 + (chart.day - 44) / 90));
</script>

<div
  class="scroller"
  bind:this={scroller}
  onscroll={moved}
  role="group"
  aria-label={t("timeline-overview-label")}
  style:--names={`${chart.names}px`}
>
  <div
    class="chart"
    style:width={`${chart.width}px`}
    style:height={`${chart.height}px`}
  >
    <svg
      class="picture"
      width={chart.width}
      height={chart.height}
      aria-hidden="true"
    >
      <defs>
        {#each STAMPS as stamp (stamp.id)}
          <symbol id={`timeline-${stamp.id}`} overflow="visible">
            {#each stamp.pieces as piece, i (i)}<path
                class={piece.as}
                d={piece.d}
              />{/each}
          </symbol>
        {/each}
        {#each ["shade", "body", "tree-shade", "tree-body"] as one (one)}
          <linearGradient id={`timeline-${one}`} x1="0" y1="0" x2="0" y2="1">
            <stop class="{one}-a" offset="0" />
            <stop class="{one}-b" offset="1" />
          </linearGradient>
        {/each}
        <linearGradient id="timeline-sky" x1="0" y1="0" x2="0" y2="1">
          <stop class="sky-a" offset="0" />
          <stop class="sky-b" offset="1" />
        </linearGradient>
        <linearGradient id="timeline-sea" x1="0" y1="0" x2="0" y2="1">
          <stop class="sea-a" offset="0" />
          <stop class="sea-b" offset="0.3" />
          <stop class="sea-c" offset="1" />
        </linearGradient>
        <radialGradient
          id="timeline-shine"
          gradientUnits="userSpaceOnUse"
          cx={sea.left + sea.moon.x}
          cy={sea.moon.y}
          r={Math.max(220, sea.width * 0.95)}
        >
          <stop class="shine-a" offset="0" />
          <stop class="shine-b" offset="0.4" />
          <stop class="shine-c" offset="1" />
        </radialGradient>
        {#each chart.rivers as river, i (river.lane.name)}
          <linearGradient
            id={`timeline-river-${i}`}
            style:--river={colourOf(river)}
            gradientUnits="userSpaceOnUse"
            x1={river.from}
            y1="0"
            x2={Math.max(river.to, river.from + 1)}
            y2="0"
          >
            <stop class="spring-stop" offset="0" />
            <stop
              class="run-stop"
              offset={Math.min(0.5, 110 / (river.to - river.from + 1))}
            />
            <stop
              class="run-stop"
              offset={Math.max(0.5, 1 - 120 / (river.to - river.from + 1))}
            />
            <stop
              class={river.fate === "sea" ? "mouth-stop" : "run-stop"}
              offset="1"
            />
          </linearGradient>
        {/each}
      </defs>

      <g class="only-lit">
        <rect class="ground" width={chart.width} height={chart.height} />
        <path class="courses" d={courses(sea, chart)} />
        <path class="contour" d={land.contours} />
        <path class="contour strong" d={land.strong} />
        {#each land.placed as one, i (i)}
          <use
            href={`#timeline-${one.id}`}
            transform={`translate(${one.x} ${one.y}) scale(${one.scale})`}
          />
        {/each}
        {#each land.sands as sand, i (i)}
          <ellipse class="sand" cx={sand.x - 6} cy={sand.y} rx="50" ry="17" />
          <path class="grains" d={sand.dots} />
        {/each}
        <rect
          width={chart.width}
          height={chart.horizon}
          fill="url(#timeline-sky)"
        />
        {#each land.stars as star, i (i)}
          <circle
            class="star"
            cx={star.x}
            cy={star.y}
            r={star.r}
            opacity={star.faint}
          />
        {/each}
        <path class="range" d={land.ranges[0]} />
        <path class="range near" d={land.ranges[1]} />
        <path d={land.sea} fill="url(#timeline-sea)" />
        <rect
          x={chart.shore - 300}
          width={chart.width - chart.shore + 300}
          height={chart.height}
          fill="url(#timeline-shine)"
        />
        {#each land.tides as d, i (i)}
          <path class="tide" style:opacity={0.75 - i * 0.18} {d} />
        {/each}
        <path class="wave" d={land.waves} />
        <path class="wave swell" d={land.swell} />
      </g>

      <!-- The scale along the edge: one bar a day, light and dark by turns, as a chart's degrees are. -->
      {#each chart.days as day, i (day.day)}
        <rect
          class="degree"
          class:odd={i % 2 === 1}
          x={day.x - chart.day / 2}
          y={chart.top - 8}
          width={chart.day}
          height="5"
        />
      {/each}
      <!-- Two strokes across it where days with nothing on them are left out: the chart never hides that time went by. -->
      {#each chart.days.filter((one) => one.skipped > 0) as day (day.day)}
        <path
          class="skipped"
          d={`M${day.x - chart.day / 2 - 5.5} ${chart.top + 1.5}l5 -14M${day.x - chart.day / 2 + 0.5} ${chart.top + 1.5}l5 -14`}
        />
      {/each}
      <path class="coast stark-only" d={land.coast} />

      <g class="only-lit">
        {#each land.springs as one, i (i)}
          <use
            class:dim={dim(chart.rivers[i]!)}
            href={`#timeline-${one.id}`}
            transform={`translate(${one.x} ${one.y}) scale(${one.scale})`}
          />
        {/each}
      </g>
    </svg>

    <!-- The water is a picture of its own, lost in the sea rather than cut off at it. The window fades it: a mask inside the drawing was
         worked out again for every frame that anything moved. -->
    <svg
      class="picture rivers"
      width={chart.width}
      height={chart.height}
      style:--from={`${chart.shore + 4}px`}
      style:--to={`${chart.shore + MOUTH - 6}px`}
      aria-hidden="true"
    >
      <!-- All the banks before all the water, so where two rivers meet the water is one. -->
      {#each chart.rivers as river (river.lane.name)}
        <g
          style:--river={colourOf(river)}
          class:dim={dim(river)}
          class:lit={lit(river)}
        >
          {#each GLOW as [width, strength] (width)}
            <path
              class="glow only-lit"
              stroke-width={width}
              style:--strength={strength}
              d={river.water}
            />
          {/each}
          <path class="banks" d={river.water} />
        </g>
      {/each}
      {#each chart.waters as river (river.lane.name)}
        <g
          style:--river={colourOf(river)}
          class:dim={dim(river)}
          class:lit={lit(river)}
        >
          <path
            class="water"
            d={river.water}
            style:--fill={`url(#timeline-river-${chart.rivers.indexOf(river)})`}
          />
          <path class="deep only-lit" d={river.deep} />
          <path class="current only-lit" d={river.current} />
          <path class="bank only-lit" d={river.bank} />
        </g>
      {/each}
    </svg>

    <svg
      class="picture"
      width={chart.width}
      height={chart.height}
      aria-hidden="true"
    >
      {#each land.mouths as mouth (mouth.river.lane.name)}
        <path
          class="mouth only-lit"
          class:dim={dim(mouth.river)}
          style:--river={colourOf(mouth.river)}
          d={mouth.d}
        />
      {/each}

      {#if chart.road}
        <path class="road" d={chart.road.line} />
        <path class="road dashes" d={chart.road.line} />
        <MarksLaid
          marks={chart.road.stops.map(({ x, y }) => ({ kind: "shots", x, y }))}
          {size}
        />
      {/if}
    </svg>

    {#each land.glints as side, i (i)}
      <svg
        class="picture glints"
        class:other={i === 1}
        width={chart.width}
        height={chart.height}
        aria-hidden="true"
      >
        {#each side as { river, d } (river.lane.name)}
          <path class:dim={dim(river)} {d} />
        {/each}
      </svg>
    {/each}

    <SeaArt {sea} />

    <svg
      class="picture"
      width={chart.width}
      height={chart.height}
      aria-hidden="true"
    >
      {#if marks.dim.length > 0}
        <g class="dim"><MarksLaid marks={marks.dim} {size} /></g>
      {/if}
      <MarksLaid marks={marks.lit} {size} />
    </svg>

    <div class="rail" style:width={`${chart.names + FADE}px`}></div>

    {#each chart.months as month, i (month.day)}
      {@const tight = month.width < TIGHT * text}
      {@const year = month.day.slice(0, 4)}
      <div
        class="month"
        class:tight
        aria-hidden="true"
        style:left={`${month.x}px`}
        style:width={`${month.width}px`}
        style:height={`${chart.horizon}px`}
      >
        <span style:left={`${chart.names + 16}px`}
          >{monthWords(
            month.day,
            tight,
          )}{#if tight && (i === chart.months.length - 1 || chart.months[i - 1]?.day.slice(0, 4) !== year)}<br
            />{year}{/if}</span
        >
      </div>
    {/each}
    {#each chart.days as day (day.day)}
      <span
        class="date"
        aria-hidden="true"
        style:left={`${day.x - chart.day / 2}px`}
        style:width={`${chart.day}px`}
        style:top={`${chart.horizon}px`}>{shortDay(day.day).date}</span
      >
    {/each}
    <span
      class="date now"
      aria-hidden="true"
      style:left={`${chart.shore + 8}px`}
      style:top={`${chart.horizon}px`}>{t("timeline-sea-now")}</span
    >

    {#each chart.rivers as river (river.lane.name)}
      <div
        class="row"
        style:top={`${river.top}px`}
        style:height={`${river.height}px`}
        style:width={`${chart.width}px`}
        style:--river={colourOf(river)}
      >
        <button
          type="button"
          class="lane-name"
          style:width={`${chart.names}px`}
          aria-pressed={only === river.lane.name}
          title={t("timeline-only", { product: river.lane.name })}
          onclick={() =>
            ononly(only === river.lane.name ? null : river.lane.name)}
        >
          {#if !chart.plain}
            <svg class="flow" viewBox="0 0 22 22" aria-hidden="true">
              <path d="M1 7q5 -5 10 0t10 0M1 14.5q5 -5 10 0t10 0" />
            </svg>
          {/if}
          <span>
            {river.lane.name}
            {#if river.lane.ended}<span class="end">{endWords(river.lane)}</span
              >{/if}
          </span>
        </button>
        {#each river.stops as stop (stop.day)}
          {@const words = cellWords(
            river.lane.name,
            said.get(stop.day) ?? stop.day,
            stop.cell,
          )}
          <button
            type="button"
            class="cell"
            class:faint={dim(river)}
            style:left={`${stop.x - chart.day / 2}px`}
            style:width={`${chart.day}px`}
            style:--mid={`${stop.y - river.top}px`}
            aria-label={words}
            title={words}
            onclick={() => onday(stop.day)}
            >{#if stop.cell.facts.length > 1}<span
                class="count"
                aria-hidden="true">{stop.cell.facts.length}</span
              >{/if}</button
          >
        {/each}
      </div>
    {/each}

    {#if chart.road}
      <div
        class="row"
        style:top={`${chart.road.top}px`}
        style:height={`${chart.road.height}px`}
        style:width={`${chart.width}px`}
      >
        <span class="lane-name shots" style:width={`${chart.names}px`}
          >{t("timeline-shots-lane")}</span
        >
        {#each chart.road.stops as stop (stop.day)}
          {@const words = t("timeline-shots-cell", {
            day: said.get(stop.day) ?? stop.day,
            count: stop.count,
          })}
          <button
            type="button"
            class="cell"
            style:left={`${stop.x - chart.day / 2}px`}
            style:width={`${chart.day}px`}
            style:--mid={`${stop.y - chart.road.top}px`}
            aria-label={words}
            title={words}
            onclick={() => onday(stop.day)}
            >{#if stop.count > 1}<span class="count" aria-hidden="true"
                >{stop.count}</span
              >{/if}</button
          >
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .scroller {
    position: relative;
    overflow-x: auto;
    overflow-y: hidden;
    /* A day rests beside the names, never half under them, and one reached by keyboard comes out from under them. */
    scroll-padding-inline-start: var(--names);
    scroll-snap-type: x proximity;
    background: var(--night);
    border: 1px solid var(--colour-line);
    border-radius: 6px;
  }
  .chart {
    position: relative;
    overflow: clip;
  }
  .picture {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  /* The land. */
  .ground {
    fill: var(--land);
  }
  .courses {
    fill: none;
    stroke: var(--gold);
    stroke-width: 0.8;
    opacity: 0.13;
  }
  .contour {
    fill: none;
    stroke: var(--land-line);
    stroke-width: 0.9;
    opacity: 0.5;
  }
  .contour.strong {
    stroke-width: 1.4;
    opacity: 0.62;
  }
  /* Each thing is clearest at its top and lost in the mist at its foot, so one range stands before another. */
  .shade {
    fill: url("#timeline-shade");
  }
  .body {
    fill: url("#timeline-body");
  }
  .tree-shade {
    fill: url("#timeline-tree-shade");
  }
  .tree-body {
    fill: url("#timeline-tree-body");
  }
  .shade-a {
    stop-color: var(--land-shade);
  }
  .shade-b {
    stop-color: color-mix(in oklab, var(--land), var(--night) 30%);
  }
  .body-a {
    stop-color: color-mix(in oklab, var(--land-high), var(--foam) 9%);
  }
  .body-b {
    stop-color: color-mix(in oklab, var(--land), var(--land-high) 26%);
  }
  .tree-shade-a {
    stop-color: color-mix(in oklab, var(--night), var(--green) 34%);
  }
  .tree-shade-b {
    stop-color: color-mix(in oklab, var(--night), var(--green) 16%);
  }
  .tree-body-a {
    stop-color: color-mix(in oklab, var(--land-high), var(--green) 48%);
  }
  .tree-body-b {
    stop-color: color-mix(in oklab, var(--land), var(--green) 24%);
  }
  .light {
    fill: var(--foam);
    opacity: 0.75;
  }
  .hatch {
    fill: none;
    stroke: var(--land-ink);
    stroke-width: 0.9;
    stroke-linecap: round;
    opacity: 0.65;
  }
  .edge {
    fill: none;
    stroke: var(--land-ink);
    stroke-width: 1.1;
    stroke-linejoin: round;
  }
  .lamp {
    fill: var(--gold);
  }
  .sand {
    fill: var(--sand);
    opacity: 0.2;
  }
  .grains {
    stroke: var(--sand);
    stroke-width: 1.8;
    stroke-linecap: round;
    opacity: 0.8;
  }

  /* The sky. */
  .sky-a {
    stop-color: var(--sky-high);
  }
  .sky-b {
    stop-color: var(--sky-low);
  }
  .star {
    fill: var(--foam);
  }
  .range {
    fill: color-mix(in oklab, var(--sky-low), var(--land) 45%);
  }
  .range.near {
    fill: color-mix(in oklab, var(--land), var(--night) 28%);
  }

  /* The sea. */
  .sea-a {
    stop-color: var(--sea-far);
  }
  .sea-b {
    stop-color: var(--sea);
  }
  .sea-c {
    stop-color: var(--sea-deep);
  }
  .shine-a {
    stop-color: var(--gold);
    stop-opacity: 0.38;
  }
  .shine-b {
    stop-color: var(--gold);
    stop-opacity: 0.07;
  }
  .shine-c {
    stop-color: var(--gold);
    stop-opacity: 0;
  }
  .tide {
    fill: none;
    stroke: var(--foam);
    stroke-width: 1.2;
  }
  .wave {
    fill: none;
    stroke: color-mix(in oklab, var(--sea), var(--foam) 32%);
    stroke-width: 1.1;
    stroke-linecap: round;
    opacity: 0.8;
  }
  .wave.swell {
    stroke: color-mix(in oklab, var(--teal), var(--foam) 30%);
    stroke-width: 1.4;
  }

  /* The rivers. */
  .rivers {
    mask-image: linear-gradient(
      to right,
      var(--colour-text) var(--from),
      transparent var(--to)
    );
  }
  .spring-stop {
    stop-color: color-mix(in oklab, var(--river), var(--night) 70%);
  }
  .run-stop {
    stop-color: color-mix(in oklab, var(--river), var(--night) 56%);
  }
  .mouth-stop {
    stop-color: color-mix(in oklab, var(--river), var(--sea) 60%);
  }
  .glow {
    fill: none;
    stroke: var(--river);
    stroke-linejoin: round;
    opacity: var(--strength);
  }
  .lit .glow {
    opacity: calc(var(--strength) * 2);
  }
  .banks {
    fill: var(--night);
    stroke: var(--night);
    stroke-width: 3.4;
    stroke-linejoin: round;
  }
  .water {
    fill: var(--fill);
    stroke: color-mix(in oklab, var(--river), var(--foam) 12%);
    stroke-width: 1.3;
  }
  .deep {
    fill: var(--river);
    opacity: 0.36;
  }
  .current {
    fill: none;
    stroke: color-mix(in oklab, var(--river), var(--foam) 45%);
    stroke-width: 1.3;
    stroke-linecap: round;
    opacity: 0.78;
  }
  .bank {
    fill: none;
    stroke: color-mix(in oklab, var(--river), var(--foam) 62%);
    stroke-width: 1.5;
    stroke-linecap: round;
    opacity: 0.8;
  }
  .mouth {
    fill: none;
    stroke: color-mix(in oklab, var(--river), var(--foam) 55%);
    stroke-width: 1.7;
    stroke-linecap: round;
    opacity: 0.85;
  }
  .dim {
    opacity: 0.24;
  }
  .glints {
    fill: var(--foam);
    animation: glint 5.5s ease-in-out infinite alternate;
  }
  .glints.other {
    animation-delay: -5.5s;
  }
  @keyframes glint {
    from {
      opacity: 0.95;
    }
    to {
      opacity: 0.25;
    }
  }

  .degree {
    fill: var(--colour-text);
    opacity: 0.75;
  }
  .degree.odd {
    fill: var(--night);
    stroke: var(--colour-text);
    stroke-width: 0.8;
  }
  .skipped {
    stroke: var(--colour-text);
    stroke-width: 1.6;
    stroke-linecap: round;
  }
  .coast {
    display: none;
    fill: none;
    stroke: var(--colour-line);
    stroke-width: 1.4;
  }
  .road {
    fill: none;
    stroke: color-mix(in oklab, var(--sand), var(--night) 42%);
    stroke-width: 9;
    stroke-linecap: round;
  }
  .road.dashes {
    stroke: var(--sand);
    stroke-width: 1.4;
    stroke-dasharray: 7 7;
  }

  /* The names stay at the left while the chart is moved sideways; what passes beneath them is covered. */
  .rail {
    position: sticky;
    left: 0;
    z-index: 2;
    height: 100%;
    background: linear-gradient(
      to right,
      var(--rail) calc(100% - 10px),
      color-mix(in oklab, var(--rail), transparent 100%)
    );
    pointer-events: none;
  }
  .month {
    position: absolute;
    top: 0;
    z-index: 1;
    box-sizing: border-box;
    padding: 10px 0 0 6px;
    pointer-events: none;
  }
  .month + .month {
    border-inline-start: 1px solid
      color-mix(in oklab, var(--foam), transparent 60%);
  }
  .month span {
    position: sticky;
    padding-inline-end: 8px;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: 600;
    white-space: nowrap;
    color: var(--colour-text);
    text-shadow:
      0 0 6px var(--night),
      0 0 3px var(--night);
  }
  .month.tight span {
    font-family: inherit;
    font-size: var(--type-caption);
    font-weight: 400;
    padding: 0;
  }
  .date {
    position: absolute;
    scroll-snap-align: start;
    z-index: 1;
    padding-top: 2px;
    font-size: var(--type-caption);
    line-height: 1.35;
    text-align: center;
    font-variant-numeric: tabular-nums;
    color: var(--colour-text);
    pointer-events: none;
  }
  .now {
    scroll-snap-align: none;
    font-weight: 700;
    text-shadow:
      0 0 5px var(--night),
      0 0 2px var(--night);
  }
  .row {
    position: absolute;
    left: 0;
    pointer-events: none;
  }
  .row button {
    pointer-events: auto;
    cursor: pointer;
  }
  .lane-name {
    position: sticky;
    left: 0;
    z-index: 3;
    display: flex;
    gap: 8px;
    align-items: center;
    height: 100%;
    padding: 2px 8px;
    font: inherit;
    font-size: var(--type-small);
    line-height: 1.25;
    text-align: start;
    overflow-wrap: anywhere;
    color: var(--colour-text);
    background: none;
    border: 0;
  }
  .lane-name:focus-visible {
    outline-offset: -3px;
  }
  button.lane-name:hover {
    background: color-mix(in oklab, var(--river), transparent 82%);
  }
  .lane-name[aria-pressed="true"] {
    font-weight: 700;
    background: color-mix(in oklab, var(--river), var(--rail) 66%);
    box-shadow: inset 0 0 0 2px var(--colour-accent);
  }
  .flow {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    fill: none;
    stroke: var(--river);
    stroke-width: 2.6;
    stroke-linecap: round;
  }
  .end {
    font-size: var(--type-caption);
    font-weight: 400;
    color: var(--colour-text-muted);
  }
  .shots {
    font-style: italic;
  }
  .cell {
    position: absolute;
    top: 0;
    z-index: 1;
    height: 100%;
    padding: 0;
    font: inherit;
    background: none;
    border: 0;
    border-radius: 8px;
  }
  .cell:hover {
    background: color-mix(in oklab, var(--foam), transparent 84%);
    box-shadow: inset 0 0 0 1.5px var(--foam);
  }
  .cell:focus-visible {
    outline-offset: -3px;
    background: color-mix(in oklab, var(--foam), transparent 84%);
  }
  .count {
    position: absolute;
    top: calc(var(--mid) + 5px);
    right: 2px;
    padding: 0 3px;
    font-size: var(--type-caption);
    font-weight: 600;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    color: var(--colour-text);
    background: color-mix(in oklab, var(--night), transparent 26%);
    border-radius: 5px;
  }

  /* A stark theme: the same rivers and marks, plain, with nothing behind them (the owner, 15 Dec 2026: "keep it stark"). */
  :global(:root[data-stark]) .only-lit,
  :global(:root[data-stark]) .glints {
    display: none;
  }
  :global(:root[data-stark]) .stark-only {
    display: inline;
  }
  :global(:root[data-stark]) .water {
    fill: var(--colour-surface-soft);
    stroke: var(--colour-text-muted);
  }
  :global(:root[data-stark]) .lit .water {
    stroke: var(--colour-accent);
    stroke-width: 2.4;
  }
  :global(:root[data-stark]) .road {
    stroke: var(--colour-surface-soft);
  }
</style>
