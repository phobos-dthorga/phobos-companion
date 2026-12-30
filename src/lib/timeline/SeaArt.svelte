<script lang="ts">
  import { DRAGON, PALMS, rose, type Sea } from "./sea";

  /**
   * The sea at the chart's edge (0.242.0): the moon with its light on the water, a sea dragon rising to look over the rivers, a compass
   * rose, and an island and a whale where there is room. Only scenery, so it says nothing to a screen reader; a stark theme leaves it
   * out. Each part that moves is a picture of its own, so the chart beneath is never drawn again for it.
   */
  let { sea }: { sea: Sea } = $props();
  const ROSE = rose();
  const HUES = ["", "gold", "green", "deep"];
</script>

{#snippet part(piece: typeof DRAGON.neck, kind: string)}
  <g class={kind}>
    <path class="hide" d={piece.body} />
    <path class="belly" d={piece.belly} />
    <path class="under" d={piece.shade} />
    <path class="plates" d={piece.plates} />
    <path class="scales" d={piece.scales} />
    <path class="rim" d={piece.rim} />
  </g>
{/snippet}

{#snippet wing(far: boolean)}
  <g
    class="wing"
    class:far
    transform={far ? "translate(-16 -4) rotate(-5 240 280) scale(0.97)" : null}
  >
    {#each DRAGON.wing.panels as d, i (i)}
      <path class="skin" class:odd={i % 2 === 1} {d} />
    {/each}
    <path class="folds" d={DRAGON.wing.folds} />
    <path class="veins" d={DRAGON.wing.veins} />
    <path class="bone" d={DRAGON.wing.fingers} />
    <path class="bone arm" d={DRAGON.wing.arm} />
    <path class="talon" d={DRAGON.wing.claw} />
  </g>
{/snippet}

<svg
  class="sea"
  style:left={`${sea.left}px`}
  width={sea.width}
  height={sea.height}
  aria-hidden="true"
>
  <defs>
    <radialGradient id="timeline-moon" cx="0.62" cy="0.36" r="0.75">
      <stop class="moon-a" offset="0" />
      <stop class="moon-b" offset="1" />
    </radialGradient>
    <linearGradient
      id="timeline-hide"
      gradientUnits="userSpaceOnUse"
      x1="0"
      y1="70"
      x2="0"
      y2={DRAGON.water}
    >
      <stop class="hide-a" offset="0" />
      <stop class="hide-a" offset="0.42" />
      <stop class="hide-b" offset="0.78" />
      <stop class="hide-c" offset="1" />
    </linearGradient>
    <linearGradient
      id="timeline-tail"
      gradientUnits="userSpaceOnUse"
      x1="0"
      y1={DRAGON.water}
      x2="0"
      y2="236"
    >
      <stop class="tail-a" offset="0" />
      <stop class="tail-b" offset="1" />
    </linearGradient>
    <linearGradient id="timeline-whale" x1="0" y1="0" x2="0" y2="1">
      <stop class="whale-a" offset="0" />
      <stop class="whale-b" offset="1" />
    </linearGradient>
    <radialGradient id="timeline-hearth">
      <stop class="hearth-a" offset="0" />
      <stop class="hearth-b" offset="1" />
    </radialGradient>
    <radialGradient id="timeline-pool">
      <stop class="pool-a" offset="0.3" />
      <stop class="pool-b" offset="1" />
    </radialGradient>
    <!-- Moonlight comes through the skin of a wing, most where it is thinnest. -->
    <radialGradient
      id="timeline-skin"
      gradientUnits="userSpaceOnUse"
      cx="322"
      cy="70"
      r="230"
    >
      <stop class="skin-a" offset="0" />
      <stop class="skin-b" offset="0.45" />
      <stop class="skin-c" offset="1" />
    </radialGradient>
    <linearGradient id="timeline-skull" x1="0.4" y1="0" x2="0.6" y2="1">
      <stop class="skull-a" offset="0" />
      <stop class="skull-b" offset="1" />
    </linearGradient>
    <linearGradient id="timeline-horn" x1="0" y1="1" x2="1" y2="0">
      <stop class="horn-a" offset="0" />
      <stop class="horn-b" offset="1" />
    </linearGradient>
    <clipPath id="timeline-dry">
      <path
        d={`M-20 -60H${DRAGON.width + 20}V${DRAGON.water}q-6 5 -13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0t-13 0Z`}
      />
    </clipPath>
  </defs>

  <path class="moonlight" d={sea.light} />

  <!-- The compass rose. -->
  <g
    class="rose"
    transform={`translate(${sea.compass.x} ${sea.compass.y}) scale(${sea.compass.r / 104})`}
  >
    <circle class="plate" r="90" />
    <circle class="ring" r="87" />
    <circle class="ring thin" r="83" />
    <circle class="ring thin" r="61" />
    <circle class="ring thin" r="46" />
    <path class="ticks" d={ROSE.ticks} />
    <path class="point small" d={ROSE.small} />
    <path class="point small shade" d={ROSE.smallShade} />
    <path class="point" d={ROSE.light} />
    <path class="point shade" d={ROSE.shade} />
    <circle class="hub" r="9" />
    <circle class="hub in" r="4.4" />
    <path
      class="lily"
      d="M0 -122C5 -115 6 -110 3.4 -104.6C8 -110 14 -108 13 -101.6C12 -97.6 6.6 -98 5 -101C5.4 -97.6 7 -95.6 9 -94H-9C-7 -95.6 -5.4 -97.6 -5 -101C-6.6 -98 -12 -97.6 -13 -101.6C-14 -108 -8 -110 -3.4 -104.6C-6 -110 -5 -115 0 -122Z"
    />
  </g>

  {#if sea.island}
    <g
      transform={`translate(${sea.island.x} ${sea.island.y}) scale(${sea.island.scale})`}
    >
      <path class="shoal" d="M4 99C30 85 176 83 206 99C190 112 24 114 4 99Z" />
      <path
        class="shoal in"
        d="M18 98C44 88 166 87 192 98C176 106 36 107 18 98Z"
      />
      <!-- A farther crag in the haze, then the near one: its shaded side, its lit side, and ledges on that. -->
      <path
        class="rock haze"
        d="M50 96L61 66L70 60L79 36L86 30L98 44L116 34L128 50L139 54L150 74L162 96Z"
      />
      <path
        class="rock dark"
        d="M27 98L40 80L49 77L59 56L67 51L76 24L84 9L90 4L95 24L89 44L97 60L91 78L99 98Z"
      />
      <path
        class="rock"
        d="M90 4L98 12L106 34L117 43L123 60L138 68L149 84L165 91L174 98H99L91 78L97 60L89 44L95 24Z"
      />
      <path
        class="rock ledge"
        d="M106 34L117 43L112 64L102 52ZM123 60L138 68L133 86L117 76ZM95 24L103 40L98 58L89 44Z"
      />
      <path
        class="rock lit"
        d="M90 4L98 12L104 28L99 25L96 34L92 23L87 27L82 19L84 9Z"
      />
      <path
        class="etch"
        d="M79 26L72 46M74 40L64 64M70 52L58 78M82 34L70 70M86 46L72 88M62 62L48 88M88 62L80 94M50 80L40 96"
      />
      <path
        class="etch faint"
        d="M112 50L107 68M128 66L122 84M141 78L138 92M104 66L102 88M114 80L112 96"
      />
      <!-- Somebody is at home: a cave with a fire in it. -->
      <circle class="hearth-glow" cx="121" cy="88" r="25" />
      <path
        class="hearth"
        d="M110 98C109 86 113 79 120 77C128 77 133 85 133 98Z"
      />
      <path
        class="hearth in"
        d="M115 98C114 91 118 90 119 85C123 88 127 91 127 98Z"
      />
      <path
        class="hearth-light"
        d="M112 104h20M107 108h12M123 108.5h14M116 112.5h13"
      />
      {#each PALMS as palm, i (i)}
        <path class="trunk" d={palm.trunk} />
        <path class="leaves" d={palm.leaves} />
      {/each}
      <path
        class="foam"
        d="M14 101q6 -5 12 0t12 0t12 0M62 105q6 -5 12 0t12 0M142 104q6 -5 12 0t12 0t12 0"
      />
    </g>
  {/if}

  {#if sea.whale}
    <g
      transform={`translate(${sea.whale.x} ${sea.whale.y}) scale(${sea.whale.scale})`}
    >
      <path
        class="spout mist"
        d="M57 48C54 38 47 30 43 19C40 10 47 5 52 9C53 0 63 -3 67 4C72 -1 80 1 82 7C90 6 97 12 93 18C86 27 66 32 57 48Z"
      />
      <path
        class="spout"
        d="M57 47C54 37 50 28 47 17M57 47C57 34 58 22 61 9M57 47C60 36 66 26 75 14M57 47C64 37 74 29 86 20"
      />
      <!-- A humpback: a long head with its knobs, a pale grooved throat, a small fin far back. -->
      <path
        class="whale"
        d="M4 90C2 80 8 70 22 63C38 53 60 47 82 48C96 49 106 53 113 51C117 48 120 43 126 41C126 48 128 54 135 60C144 68 151 78 156 90Z"
      />
      <path class="whale-throat" d="M4 90C3 84 6 79 11 76C30 78 48 83 60 90Z" />
      <path
        class="etch"
        d="M8 81C26 83 42 86 54 90M6 85C20 86 32 88 40 90M13 76C30 75 46 76 56 80"
      />
      <path
        class="whale-side"
        d="M66 90C70 80 80 74 92 73C86 80 82 85 80 90Z"
      />
      <path
        class="knobs"
        d="M17 69h0M25 65h0M34 61h0M43 58h0M22 72h0M31 68h0M40 65h0"
      />
      <path
        class="eye-socket"
        d="M53 75C56 71 62 71 65 75C61 77 57 77 53 75Z"
      />
      <circle class="eye" cx="59" cy="74" r="1.1" />
      <path
        class="shine"
        d="M24 60C44 50 68 46.500 88 48.500M128 47C129 54 136 60 142 67"
      />
      <!-- Its tail, about to follow it down. -->
      <path
        class="whale"
        d="M162 90C162 74 164 62 166 52C156 51 146 43 141 30C151 27 162 31 168 40C173 30 181 23 189 23C189 36 182 47 172 52C171 64 173 76 178 90Z"
      />
      <path
        class="shine"
        d="M145 32C153 32 161 36 167 45M186 26C179 30 173 37 170 46M168 58C167 68 167 78 167 86"
      />
      <path
        class="foam"
        d="M-4 92q6 -5 12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0M156 93q6 -5 12 0t12 0"
      />
      <path class="drips" d="M148 40v7M156 47v6M183 40v6M176 48v7" />
    </g>
  {/if}
</svg>

<!-- The moon and the dragon breathe on their own, so each is its own picture. -->
<svg
  class="moon"
  style:left={`${sea.left + sea.moon.x - sea.moon.r * 5}px`}
  style:top={`${sea.moon.y - sea.moon.r * 5}px`}
  width={sea.moon.r * 10}
  height={sea.moon.r * 10}
  viewBox="-50 -50 100 100"
  aria-hidden="true"
>
  <circle class="disc" r="10" fill="url(#timeline-moon)" />
  <path
    class="seas"
    d="M-5.6 -4.4C-3.4 -7 0.6 -6.4 0.6 -4C0.6 -1.6 -2.4 -2 -3 0C-3.6 2 -7 1.4 -7.4 -0.6C-7.6 -2 -6.6 -3.4 -5.6 -4.4ZM2 1.4C4 0 6.4 1.4 6 3.6C5.6 5.6 3 6.4 1.4 5C0.2 4 0.8 2.2 2 1.4ZM-2.6 4.6C-1.6 4.2 -0.6 5 -1 6C-1.4 7 -3 7 -3.4 6.2C-3.6 5.6 -3.2 4.8 -2.6 4.6ZM4 -5.4C5 -5.6 5.8 -4.6 5.2 -3.8C4.6 -3 3.4 -3.4 3.2 -4.2C3.2 -4.8 3.4 -5.2 4 -5.4Z"
  />
</svg>

<svg
  class="dragon"
  style:left={`${sea.left + sea.dragon.x}px`}
  style:top={`${sea.dragon.y}px`}
  width={DRAGON.width * sea.dragon.scale}
  height={DRAGON.height * sea.dragon.scale}
  viewBox={`0 0 ${DRAGON.width} ${DRAGON.height}`}
  aria-hidden="true"
>
  <ellipse class="deep-shade" cx="206" cy={DRAGON.water + 8} rx="186" ry="26" />
  <path
    class="glow-under"
    d={`M150 ${DRAGON.water + 12}h34M196 ${DRAGON.water + 17}h52M170 ${DRAGON.water + 23}h44M212 ${DRAGON.water + 29}h30M184 ${DRAGON.water + 35}h30`}
  />
  <g clip-path="url(#timeline-dry)">
    {@render wing(true)}
    {@render wing(false)}
    <path class="fins" d={DRAGON.fins} />
    {@render part(DRAGON.back, "back")}
    {@render part(DRAGON.tail, "tail")}
    <path
      class="fluke"
      d="M46 244C36 226 16 222 4 208C2 190 8 176 16 166C22 180 34 190 42 204C44 188 52 172 66 160C74 172 78 190 72 206C66 222 52 230 50 244Z"
    />
    <path
      class="rays"
      d="M46 240C36 222 20 210 12 180M46 240C38 216 26 200 18 176M48 240C50 216 58 194 66 170M48 240C54 220 66 208 72 188"
    />
    {#each DRAGON.mane.behind as one, i (i)}
      <path class="lock {HUES[one.hue]}" d={one.d} />
    {/each}
    {@render part(DRAGON.neck, "neck")}
    {#each DRAGON.mane.front as one, i (i)}
      <path class="lock {HUES[one.hue]}" d={one.d} />
    {/each}
  </g>
  <g class="head" transform={`translate(${DRAGON.head.x} ${DRAGON.head.y})`}>
    <!-- The far horn, and the fin behind the jaw. -->
    <path
      class="horn far"
      d="M2 -29C6 -52 28 -70 60 -76C46 -64 34 -50 24 -24Z"
    />
    <path
      class="frill"
      d="M22 8C40 -6 60 -14 82 -14C76 -6 76 0 80 8C70 8 66 12 68 22C58 20 52 24 52 34C42 30 30 26 20 22Z"
    />
    <path
      class="rays"
      d="M24 12C44 0 60 -8 78 -13M24 14C44 6 62 4 77 8M22 18C40 14 54 16 66 21M20 20C32 22 42 26 51 32"
    />
    <path
      class="lock deep"
      d="M20 -26C44 -34 66 -28 84 -12C64 -16 50 -12 38 -2Z"
    />
    <path class="lock" d="M22 -20C44 -24 62 -14 72 2C56 -6 44 -4 34 4Z" />
    <path
      class="lock gold"
      d="M24 -22C40 -28 58 -24 68 -14C54 -16 44 -13 34 -6Z"
    />
    <!-- Jaw, mouth and tongue, then the skull over them. -->
    <path
      class="jaw"
      d="M36 12C22 24 -2 27 -20 26C-38 25 -54 24 -68 20C-75 18 -78 23 -73 27C-66 33 -58 31 -52 34C-34 39 -8 40 14 40C28 40 40 32 42 18Z"
    />
    <path
      class="mouth"
      d="M22 14C6 21 -8 22 -22 21C-40 20 -56 19 -72 15L-68 21C-52 25 -36 26 -20 27C0 28 18 24 30 16Z"
    />
    <path
      class="teeth"
      d="M-66 11L-63 21L-59.5 11ZM-50 9L-47.4 16L-44.6 9.6ZM-36 12L-33.8 18L-31 13ZM-58 24.6L-55.4 17.4L-53 25Z"
    />
    <path
      class="skull"
      d="M40 26C48 8 44 -14 30 -26C18 -36 2 -38 -8 -33C-17 -30 -22 -24 -30 -20C-43 -16 -55 -18 -65 -15C-75 -12 -84 -5 -84 4C-84 10 -79 13 -72 12C-62 10 -52 7 -42 10C-28 15 -14 13 -2 13C8 13 14 9 20 4C22 14 30 22 40 26Z"
    />
    <path
      class="cheek"
      d="M40 26C48 8 44 -14 30 -26C34 -10 30 2 20 4C22 14 30 22 40 26Z"
    />
    <path
      class="lip"
      d="M-83 7C-81 11 -77 12.6 -72 12C-62 10 -52 7 -42 10C-28 15 -14 13 -2 13C8 13 14 9 20 4C23 1 24 -2 23 -5"
    />
    <path
      class="bridge"
      d="M-78 -6C-70 -13 -56 -15 -46 -14C-34 -13 -26 -16 -18 -22C-24 -13 -36 -8 -48 -9C-60 -10 -70 -8 -78 -6Z"
    />
    <path
      class="face-scales"
      d="M-60 -3q4 4 8 0M-50 -4q4 4 8 0M-40 -4q4 4 8 0M-55 2q4 4 8 0M-45 1q4 4 8 0M-35 2q4 4 8 0M-28 -3q4 4 8 0M-24 5q4 4 8 0M8 -2q4 4 8 0M14 -10q4 4 8 0M4 5q4 4 8 0M22 -16q4 4 8 0M26 -4q4 4 8 0M28 6q4 4 8 0M30 16q4 4 8 0M20 -25q4 4 8 0"
    />
    <path class="nostril" d="M-76 -3C-73 -7 -69 -6 -69 -2" />
    <!-- The eye: open, and kind. -->
    <path
      class="socket"
      d="M-24 -11C-18 -22 -3 -24 8 -13C0 -5 -14 -4 -24 -11Z"
    />
    <circle class="iris" cx="-8" cy="-13.4" r="6.6" />
    <circle class="iris in" cx="-8" cy="-13.4" r="3.8" />
    <ellipse class="slit" cx="-8.4" cy="-13.4" rx="1.5" ry="6" />
    <circle class="spark" cx="-10.6" cy="-16.4" r="1.6" />
    <path
      class="lid"
      d="M-28 -12C-20 -27 0 -29 14 -13C2 -22 -14 -21 -28 -12Z"
    />
    <path
      class="nose-horn"
      d="M-70 -14C-70 -22 -67 -28 -61 -32C-61 -25 -60 -20 -57 -16Z"
    />
    <path
      class="horn"
      d="M8 -30C16 -56 42 -76 80 -80C62 -68 46 -50 36 -18C28 -26 18 -30 8 -30Z"
    />
    <path
      class="rings"
      d="M13 -40C22 -40 32 -36 39 -30M19 -50C27 -50 37 -46 44 -40M28 -60C35 -60 43 -57 50 -51M40 -68C46 -69 52 -66 57 -62"
    />
    <path class="lock" d="M6 -32C18 -44 40 -46 58 -36C42 -36 32 -30 26 -18Z" />
    <path
      class="lock green"
      d="M12 -30C24 -38 40 -38 52 -30C40 -30 32 -26 27 -18Z"
    />
    <path
      class="whisker"
      d="M-64 27C-72 38 -72 50 -62 58M-52 32C-56 44 -52 54 -42 58"
    />
  </g>
  <path
    class="foam big"
    d={`M140 ${DRAGON.water + 2}q8 -7 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0M250 ${DRAGON.water + 4}q7 -6 14 0t14 0t14 0t14 0t14 0t14 0t14 0M66 ${DRAGON.water + 3}q7 -6 14 0t14 0t14 0`}
  />
</svg>

<style>
  .sea,
  .moon,
  .dragon {
    position: absolute;
    top: 0;
    overflow: visible;
    pointer-events: none;
  }
  /* The dragon's own colours, each worked out from a role of the theme. */
  .sea,
  .moon,
  .dragon {
    --hide: oklch(from var(--colour-risk) 0.6 0.18 h);
    --hide-deep: oklch(from var(--colour-risk) 0.4 0.13 h);
    --hide-light: oklch(from var(--colour-risk) 0.75 0.14 h);
    --cream: oklch(from var(--colour-accent) 0.91 0.045 h);
    --mane: oklch(from var(--colour-comparison) 0.56 0.19 h);
    --mane-deep: oklch(from var(--colour-comparison) 0.34 0.13 h);
    --gold: oklch(from var(--colour-accent) 0.86 0.14 calc(h + 14));
  }
  .moon-a {
    stop-color: oklch(from var(--colour-accent) 0.98 0.03 h);
  }
  .moon-b {
    stop-color: oklch(from var(--colour-accent) 0.86 0.08 h);
  }
  .disc {
    filter: drop-shadow(
        0 0 7px oklch(from var(--colour-accent) 0.9 0.08 h / 0.9)
      )
      drop-shadow(0 0 18px oklch(from var(--colour-accent) 0.82 0.1 h / 0.6));
  }
  .seas {
    fill: oklch(from var(--colour-accent) 0.72 0.06 h);
    opacity: 0.42;
  }
  .moonlight {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.93 0.07 h);
    stroke-width: 2.1;
    stroke-linecap: round;
    opacity: 0.78;
  }

  .plate {
    fill: color-mix(in oklab, var(--sea-deep), transparent 30%);
  }
  .ring {
    fill: none;
    stroke: var(--gold);
    stroke-width: 2;
    opacity: 0.85;
  }
  .ring.thin {
    stroke-width: 0.9;
    opacity: 0.6;
  }
  .ticks {
    stroke: var(--gold);
    stroke-width: 1.2;
    opacity: 0.8;
  }
  .point {
    fill: var(--cream);
    stroke: var(--sea-deep);
    stroke-width: 0.8;
    stroke-linejoin: round;
  }
  .point.shade {
    fill: oklch(from var(--colour-risk) 0.5 0.15 h);
  }
  .point.small {
    fill: var(--gold);
  }
  .point.small.shade {
    fill: oklch(from var(--colour-comparison) 0.42 0.14 h);
  }
  .hub {
    fill: var(--gold);
    stroke: var(--sea-deep);
    stroke-width: 1.4;
  }
  .hub.in {
    fill: oklch(from var(--colour-risk) 0.5 0.15 h);
  }
  .lily {
    fill: var(--gold);
  }

  .hide {
    fill: url("#timeline-hide");
  }
  .hide-a {
    stop-color: var(--hide);
  }
  .hide-b {
    stop-color: color-mix(in oklab, var(--hide), var(--green) 62%);
  }
  .hide-c {
    stop-color: var(--teal);
  }
  .back .hide {
    fill: color-mix(in oklab, var(--green), var(--teal) 45%);
  }
  .tail .hide {
    fill: url("#timeline-tail");
  }
  .tail-a {
    stop-color: var(--teal);
  }
  .tail-b {
    stop-color: var(--fin);
  }
  .belly {
    fill: var(--cream);
    opacity: 0.72;
  }
  .under {
    fill: var(--night);
    opacity: 0.24;
  }
  .plates {
    fill: none;
    stroke: var(--night);
    stroke-width: 1.4;
    opacity: 0.45;
  }
  .scales {
    fill: none;
    stroke: var(--night);
    stroke-width: 1.15;
    opacity: 0.42;
  }
  .rim {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.94 0.07 h);
    stroke-width: 2.4;
    stroke-linecap: round;
    opacity: 0.55;
  }
  .skin-a {
    stop-color: oklch(from var(--colour-accent) 0.8 0.155 calc(h - 2));
  }
  .skin-b {
    stop-color: oklch(from var(--colour-accent) 0.62 0.15 calc(h - 14));
  }
  .skin-c {
    stop-color: oklch(from var(--colour-risk) 0.36 0.11 calc(h + 12));
  }
  .skin {
    fill: url("#timeline-skin");
    stroke: oklch(from var(--colour-accent) 0.86 0.13 h);
    stroke-width: 0.9;
    stroke-linejoin: round;
  }
  .folds {
    fill: oklch(from var(--colour-risk) 0.26 0.09 h);
    opacity: 0.34;
  }
  .veins {
    fill: none;
    stroke: oklch(from var(--colour-risk) 0.4 0.12 h);
    stroke-width: 1;
    stroke-linecap: round;
    opacity: 0.55;
  }
  .bone {
    fill: var(--hide-deep);
    stroke: var(--hide-light);
    stroke-width: 0.7;
  }
  .bone.arm {
    fill: var(--hide);
    stroke: oklch(from var(--colour-risk) 0.34 0.1 h);
    stroke-width: 1;
  }
  .talon {
    fill: var(--cream);
    stroke: oklch(from var(--cream) 0.46 0.06 h);
    stroke-width: 0.8;
  }
  /* The far wing, in the near one's shade. */
  .wing.far .skin {
    fill: oklch(from var(--colour-risk) 0.36 0.1 calc(h + 16));
    stroke: none;
  }
  .wing.far .bone,
  .wing.far .talon {
    fill: oklch(from var(--colour-risk) 0.3 0.09 h);
    stroke: none;
  }
  .fins,
  .fluke {
    fill: var(--fin);
    stroke: oklch(from var(--fin) calc(l + 0.14) c h);
    stroke-width: 1.2;
  }
  .rays {
    fill: none;
    stroke: oklch(from var(--fin) calc(l + 0.2) c h);
    stroke-width: 1.3;
    opacity: 0.8;
    stroke-linecap: round;
  }
  .frill {
    fill: oklch(from var(--colour-accent) 0.7 0.15 calc(h - 10));
    stroke: oklch(from var(--colour-risk) 0.42 0.12 h);
    stroke-width: 1.4;
  }
  .head .rays {
    stroke: oklch(from var(--colour-risk) 0.42 0.12 h);
    stroke-width: 1.8;
  }
  .lock {
    fill: var(--mane);
    stroke: var(--mane-deep);
    stroke-width: 0.7;
  }
  .lock.deep {
    fill: var(--mane-deep);
  }
  .lock.gold {
    fill: var(--gold);
  }
  .lock.green {
    fill: var(--colour-success);
  }
  .horn-a {
    stop-color: oklch(from var(--cream) 0.72 0.07 h);
  }
  .horn-b {
    stop-color: var(--cream);
  }
  .horn,
  .nose-horn {
    fill: url("#timeline-horn");
    stroke: oklch(from var(--cream) 0.46 0.06 h);
    stroke-width: 1;
  }
  .horn.far {
    fill: oklch(from var(--cream) 0.66 0.05 h);
  }
  .rings {
    fill: none;
    stroke: oklch(from var(--cream) 0.56 0.07 h);
    stroke-width: 1.8;
    stroke-linecap: round;
  }
  .skull-a {
    stop-color: oklch(from var(--colour-risk) 0.68 0.18 h);
  }
  .skull-b {
    stop-color: oklch(from var(--colour-risk) 0.5 0.16 h);
  }
  .skull {
    fill: url("#timeline-skull");
    stroke: oklch(from var(--colour-risk) 0.34 0.1 h);
    stroke-width: 1;
  }
  .cheek {
    fill: var(--hide-deep);
    opacity: 0.55;
  }
  .bridge {
    fill: var(--hide-light);
    opacity: 0.8;
  }
  .face-scales {
    fill: none;
    stroke: oklch(from var(--colour-risk) 0.36 0.11 h);
    stroke-width: 1.3;
    stroke-linecap: round;
    opacity: 0.75;
  }
  .jaw {
    fill: oklch(from var(--colour-risk) 0.5 0.15 h);
    stroke: oklch(from var(--colour-risk) 0.34 0.1 h);
    stroke-width: 1;
  }
  .mouth {
    fill: oklch(from var(--colour-risk) 0.24 0.08 h);
  }
  .teeth {
    fill: var(--cream);
  }
  .lip,
  .nostril {
    fill: none;
    stroke: oklch(from var(--colour-risk) 0.3 0.09 h);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .nostril {
    stroke-width: 2.8;
  }
  .socket,
  .slit {
    fill: var(--night);
  }
  .iris {
    fill: oklch(from var(--colour-accent) 0.76 0.16 h);
  }
  .iris.in {
    fill: oklch(from var(--colour-accent) 0.9 0.14 calc(h + 14));
  }
  .spark {
    fill: var(--cream);
  }
  .lid {
    fill: var(--hide-light);
    stroke: oklch(from var(--colour-risk) 0.36 0.11 h);
    stroke-width: 1;
  }
  .whisker {
    fill: none;
    stroke: var(--gold);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .deep-shade {
    fill: url("#timeline-pool");
  }
  .pool-a {
    stop-color: var(--night);
    stop-opacity: 0.6;
  }
  .pool-b {
    stop-color: var(--night);
    stop-opacity: 0;
  }
  .glow-under {
    stroke: var(--hide);
    stroke-width: 2.6;
    stroke-linecap: round;
    opacity: 0.5;
  }
  .foam {
    fill: none;
    stroke: var(--foam);
    stroke-width: 1.5;
    stroke-linecap: round;
    opacity: 0.85;
  }
  .foam.big {
    stroke-width: 2.6;
  }

  .shoal {
    fill: color-mix(in oklab, var(--sea-deep), var(--teal) 34%);
    opacity: 0.6;
  }
  .shoal.in {
    fill: color-mix(in oklab, var(--sand), var(--sea-deep) 40%);
    opacity: 1;
  }
  .rock {
    fill: color-mix(in oklab, var(--land-high), var(--green) 14%);
    stroke: color-mix(in oklab, var(--land-ink), var(--foam) 12%);
    stroke-width: 0.8;
    stroke-linejoin: round;
  }
  .rock.dark {
    fill: var(--land-shade);
  }
  .rock.haze {
    fill: color-mix(in oklab, var(--land), var(--sea) 55%);
    stroke: none;
  }
  .rock.ledge {
    fill: color-mix(in oklab, var(--land-high), var(--foam) 13%);
    stroke: none;
  }
  .rock.lit {
    fill: var(--foam);
    opacity: 0.8;
  }
  .etch {
    fill: none;
    stroke: var(--night);
    stroke-width: 1.4;
    stroke-linecap: round;
    opacity: 0.5;
  }
  .etch.faint {
    opacity: 0.32;
  }
  .trunk {
    fill: color-mix(in oklab, var(--sand), var(--night) 34%);
  }
  .leaves {
    fill: color-mix(in oklab, var(--green), var(--night) 24%);
    stroke: color-mix(in oklab, var(--green), var(--foam) 22%);
    stroke-width: 0.7;
    stroke-linejoin: round;
  }
  .hearth-a {
    stop-color: var(--gold);
    stop-opacity: 0.6;
  }
  .hearth-b {
    stop-color: var(--gold);
    stop-opacity: 0;
  }
  .hearth-glow {
    fill: url("#timeline-hearth");
  }
  .hearth {
    fill: oklch(from var(--colour-risk) 0.5 0.17 calc(h + 18));
  }
  .hearth.in {
    fill: var(--gold);
  }
  .hearth-light {
    fill: none;
    stroke: var(--gold);
    stroke-width: 1.5;
    stroke-linecap: round;
    opacity: 0.6;
  }
  .whale-a {
    stop-color: color-mix(in oklab, var(--fin), var(--night) 34%);
  }
  .whale-b {
    stop-color: color-mix(in oklab, var(--fin), var(--night) 74%);
  }
  .whale {
    fill: url("#timeline-whale");
    stroke: color-mix(in oklab, var(--fin), var(--night) 60%);
    stroke-width: 1;
    stroke-linejoin: round;
  }
  .whale-throat {
    fill: color-mix(in oklab, var(--foam), var(--fin) 34%);
    opacity: 0.8;
  }
  .whale-side {
    fill: color-mix(in oklab, var(--foam), var(--fin) 50%);
    opacity: 0.7;
  }
  .knobs {
    stroke: color-mix(in oklab, var(--fin), var(--foam) 34%);
    stroke-width: 2.4;
    stroke-linecap: round;
    opacity: 0.7;
  }
  .drips {
    stroke: var(--foam);
    stroke-width: 1.2;
    stroke-linecap: round;
    stroke-dasharray: 2 2.4;
    opacity: 0.6;
  }
  .shine {
    fill: none;
    stroke: var(--foam);
    stroke-width: 1.3;
    stroke-linecap: round;
    opacity: 0.55;
  }
  .eye-socket {
    fill: var(--night);
  }
  .eye {
    fill: var(--foam);
  }
  .spout {
    fill: none;
    stroke: var(--foam);
    stroke-width: 1.1;
    stroke-linecap: round;
    stroke-dasharray: 5 2 9 3;
    opacity: 0.62;
  }
  .spout.mist {
    fill: var(--foam);
    stroke: none;
    opacity: 0.16;
  }

  .moon {
    animation: breathe 9s ease-in-out infinite alternate;
  }
  .dragon {
    animation: float 11s ease-in-out infinite alternate;
  }
  @keyframes breathe {
    from {
      opacity: 0.86;
    }
  }
  @keyframes float {
    to {
      transform: translateY(4px);
    }
  }
  :global(:root[data-stark]) .sea,
  :global(:root[data-stark]) .moon,
  :global(:root[data-stark]) .dragon {
    display: none;
  }
</style>
