<script lang="ts">
  import { n1 } from "../../shell/drawing";
  import type { Head } from "./hoardDragon";

  /**
   * The dragon's head at rest over its hoard, looking left along the floor (0.239.0), the marks inside an SVG. Drawn looking right about
   * its own middle, then turned; its colours come from the picture's own custom properties. It blinks now and then.
   */
  let { head, id }: { head: Head; id: string } = $props();
</script>

<g
  transform={`translate(${n1(head.x)} ${n1(head.y)}) scale(${-head.scale.toFixed(3)} ${head.scale.toFixed(3)})`}
>
  <defs>
    <linearGradient id={`${id}-skull`} x1="0" y1="0" x2="1" y2="0.5">
      <stop class="nape" offset="0" />
      <stop class="crown" offset="0.5" />
      <stop class="snout" offset="1" />
    </linearGradient>
    <linearGradient id={`${id}-cheek`} x1="0" y1="0" x2="1" y2="0.2">
      <stop class="jowl" offset="0" />
      <stop class="muzzle" offset="1" />
    </linearGradient>
    <linearGradient id={`${id}-horn`} x1="1" y1="1" x2="0" y2="0">
      <stop class="horn-root" offset="0" />
      <stop class="horn-middle" offset="0.5" />
      <stop class="horn-tip" offset="1" />
    </linearGradient>
    <radialGradient id={`${id}-eye`}>
      <stop class="eye-glow" offset="0" />
      <stop class="eye-glow end" offset="1" />
    </radialGradient>
  </defs>
  <path
    class="mane deep"
    d="M-14 -34C-34 -52 -58 -52 -84 -40C-70 -40 -62 -36 -58 -30C-76 -34 -90 -28 -100 -16C-84 -20 -74 -16 -70 -10C-86 -8 -98 2 -102 16C-86 6 -74 6 -66 10C-76 18 -80 28 -78 40C-66 26 -52 24 -40 28L-6 26Z"
  />
  <path
    class="mane"
    d="M-10 -32C-28 -46 -48 -44 -68 -34C-56 -33 -50 -29 -47 -24C-62 -26 -76 -19 -84 -8C-70 -11 -61 -7 -57 -2C-70 2 -78 11 -80 22C-66 13 -56 13 -49 17C-55 23 -58 30 -56 38C-46 27 -36 25 -26 27L2 20Z"
  />
  <path
    class="gold"
    d="M-22 -30C-36 -38 -48 -37 -60 -31C-48 -30 -42 -24 -38 -17C-52 -17 -62 -11 -68 -3C-54 -6 -44 -2 -38 4L-20 -8Z"
  />
  <path
    class="leaf"
    d="M-24 -8C-40 -8 -52 0 -58 11C-46 6 -38 8 -32 13C-38 18 -42 24 -42 31C-34 23 -26 21 -18 22Z"
  />
  <path
    class="horn far"
    d="M6 -34C0 -54 -20 -70 -52 -74C-34 -64 -22 -50 -12 -30Z"
  />
  <path
    class="jaw"
    d="M-20 24C-6 32 14 34 34 28C52 28 70 25 84 16L88 9L44 12L10 14Z"
  />
  <path
    fill={`url(#${id}-skull)`}
    d="M-34 -10C-31 -28 -16 -39 6 -39C19 -39 27 -35 35 -28C46 -22 58 -21 71 -21C82 -21 92 -17 95 -9C97 -2 95 5 90 8C80 13 66 10 52 11C40 12 33 16 25 22C12 31 -12 31 -28 22C-34 14 -36 2 -34 -10Z"
  />
  <path
    class="plane"
    d="M35 -28C46 -22 58 -21 71 -21C82 -21 92 -17 95 -9C84 -13 70 -13 58 -13C46 -13 38 -18 35 -28Z"
  />
  <path
    fill={`url(#${id}-cheek)`}
    d="M-34 -2C-26 14 -6 21 14 15C26 11 34 8 46 8C70 7 84 9 93 4C92 7 91 8 90 8C80 13 66 10 52 11C40 12 33 16 25 22C12 31 -12 31 -28 22C-34 14 -36 6 -34 -2Z"
  />
  <circle cx="25" cy="-17" r="26" fill={`url(#${id}-eye)`} />
  <path class="fang" d="M80 11.5L82.6 20L86.4 9.4Z" />
  <path
    class="fluff"
    d="M-34 -14C-24 -10 -18 -4 -16 3C-24 1 -28 2 -31 4C-25 8 -21 13 -20 19C-28 16 -34 18 -40 22C-40 8 -40 -4 -34 -14Z"
  />
  <path
    class="scaly"
    d="M-2 -4Q3 1 8 -4M10 -2Q15 3 20 -2M4 4Q9 9 14 4M-10 2Q-5 7 0 2M46 -8Q50 -4 54 -8M56 -7Q60 -3 64 -7M50 -2Q54 2 58 -2M40 -3Q44 1 48 -3M62 -1Q66 3 70 -1M-6 10Q-1 15 4 10"
  />
  <path
    fill={`url(#${id}-horn)`}
    d="M20 -36C16 -58 -6 -78 -42 -84C-24 -72 -8 -54 -2 -32C4 -29 14 -30 20 -36Z"
  />
  <path
    class="horn shaded"
    d="M20 -36C14 -34 6 -34 1 -38C-5 -56 -20 -73 -42 -84C-24 -72 -8 -54 -2 -32C4 -29 14 -30 20 -36Z"
  />
  <path
    class="rings"
    d="M17 -46Q8 -46 0 -41M12 -55Q3 -54 -5 -49M4 -64Q-4 -62 -11 -58M-7 -71Q-14 -69 -19 -65"
  />
  <path class="socket" d="M10 -16C16 -27 28 -28 38 -17C30 -10 18 -9 10 -16Z" />
  <circle class="iris" cx="24.5" cy="-17.5" r="7.4" />
  <circle class="iris inner" cx="24.5" cy="-16.5" r="4.6" />
  <ellipse class="socket" cx="26" cy="-17.5" rx="1.5" ry="6.6" />
  <circle class="glint" cx="22" cy="-20.5" r="1.5" />
  <path class="lid blink" d="M8 -16C14 -30 30 -32 40 -17C30 -8 16 -8 8 -16Z" />
  <path class="lid" d="M8 -16C14 -30 30 -32 40 -17C30 -21 18 -21 8 -16Z" />
  <path class="brow" d="M4 -22C14 -34 32 -34 42 -21" />
  <path
    class="warmth"
    d="M94 -4C95 2 93 6 90 8C80 13 66 10 52 11C40 12 33 16 25 22M84 16C70 25 52 28 34 28C14 34 -6 32 -20 24"
  />
  <path class="brow" d="M82 -13C87 -13 89 -10 88 -7" />
  <path
    class="ear"
    d="M-8 -30C-22 -34 -36 -28 -44 -16C-32 -20 -22 -18 -14 -12C-8 -16 -6 -24 -8 -30Z"
  />
</g>

<style>
  .mane {
    fill: var(--mane);
  }
  .mane.deep {
    fill: oklch(from var(--mane) 0.28 c h);
  }
  .gold {
    fill: oklch(from var(--colour-accent) 0.74 0.12 h);
  }
  .leaf {
    fill: oklch(from var(--colour-success) 0.62 0.12 h);
  }
  .horn.far {
    fill: oklch(from var(--cream) 0.56 0.05 h);
  }
  .horn.shaded {
    fill: oklch(from var(--cream) 0.62 0.06 h);
  }
  .horn-root {
    stop-color: oklch(from var(--cream) 0.52 0.07 h);
  }
  .horn-middle {
    stop-color: oklch(from var(--cream) 0.84 0.06 h);
  }
  .horn-tip {
    stop-color: oklch(from var(--cream) 0.96 0.03 h);
  }
  .rings {
    fill: none;
    stroke: oklch(from var(--cream) 0.5 0.06 h);
    stroke-width: 1.5;
  }
  .nape {
    stop-color: oklch(from var(--colour-risk) 0.36 0.12 h);
  }
  .crown {
    stop-color: oklch(from var(--colour-risk) 0.5 0.16 h);
  }
  .snout {
    stop-color: oklch(from var(--colour-risk) 0.62 0.17 calc(h + 10));
  }
  .jowl {
    stop-color: oklch(from var(--colour-risk) 0.28 0.09 h);
  }
  .muzzle {
    stop-color: oklch(from var(--colour-risk) 0.56 0.15 calc(h + 16));
  }
  .plane {
    fill: oklch(from var(--colour-risk) 0.62 0.15 h);
  }
  .jaw {
    fill: oklch(from var(--colour-risk) 0.33 0.09 h);
  }
  .fluff {
    fill: oklch(from var(--colour-risk) 0.58 0.15 h);
  }
  .ear {
    fill: oklch(from var(--colour-risk) 0.4 0.12 h);
  }
  .fang {
    fill: var(--cream);
  }
  .brow,
  .scaly {
    fill: none;
    stroke: oklch(from var(--colour-risk) 0.24 0.07 h);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .scaly {
    stroke-width: 1.1;
    opacity: 0.6;
  }
  .eye-glow {
    stop-color: var(--colour-accent);
    stop-opacity: 0.6;
  }
  .eye-glow.end {
    stop-opacity: 0;
  }
  .socket {
    fill: var(--dark);
  }
  .iris {
    fill: var(--colour-accent);
  }
  .iris.inner {
    fill: var(--gold);
  }
  .glint {
    fill: var(--colour-text);
  }
  .lid {
    fill: oklch(from var(--colour-risk) 0.46 0.14 h);
  }
  .blink {
    opacity: 0;
  }
  /* The hoard's own light along its lips and its jaw. */
  .warmth {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.8 0.12 h);
    stroke-width: 1.5;
    stroke-linecap: round;
    opacity: 0.65;
  }
  @media (prefers-reduced-motion: no-preference) {
    .blink {
      animation: hoard-blink 9s 3s infinite;
    }
  }
  @keyframes hoard-blink {
    0%,
    96.4%,
    100% {
      opacity: 0;
    }
    97%,
    98.6% {
      opacity: 1;
    }
  }
</style>
