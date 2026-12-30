<svelte:options namespace="svg" />

<script lang="ts">
  /** The head of the dragon round the rose window (0.239.0), looking right, in the colours `Rose.svelte` works out. */
  let { place }: { place: string } = $props();

  /** Its shapes, from the lowest up. */
  const HEAD: [string, string][] = [
    [
      "mane",
      "M-6 -30C-30 -40 -62 -40 -94 -22C-82 -23 -74 -20 -68 -16C-88 -14 -104 -4 -116 12C-98 3 -84 2 -72 5C-88 11 -98 20 -104 32C-86 22 -68 18 -54 20C-62 26 -66 32 -68 40C-50 29 -34 26 -20 27L10 12Z",
    ],
    ["streak", "M-20 -26C-44 -32 -66 -28 -84 -19C-66 -21 -50 -16 -38 -10Z"],
    ["streak green", "M-26 -8C-54 -14 -84 -8 -106 6C-82 -2 -58 -2 -36 6Z"],
    ["streak", "M-28 8C-54 6 -78 14 -94 26C-70 16 -48 14 -30 18Z"],
    ["horn back", "M8 -34C-2 -50 -26 -59 -58 -58C-38 -51 -18 -42 -6 -28Z"],
    [
      "jaw",
      "M4 12C22 14 34 10 46 8C58 6 70 8 81 8C84 13 77 19 66 19C48 20 34 27 14 28C-4 29 -20 24 -28 14Z",
    ],
    ["fang", "M74 4l3.2 7.5l3 -7.5ZM60 3l2.6 5.5l2.6 -5.5ZM48 5l2 4l2.2 -4Z"],
    [
      "skull",
      "M-30 14C-40 -4 -32 -24 -10 -31C2 -36 16 -37 26 -30C32 -25 38 -21 50 -19C60 -17.5 66 -21 75 -20C86 -18 93 -10 92 -2C91 4 84 6 76 5C64 3 52 3 42 6C32 9 26 14 14 16C0 19 -16 20 -30 14Z",
    ],
    [
      "cheek",
      "M-30 14C-20 2 -4 2 10 0C28 -1 44 1 58 0C70 -1 82 1 91 0C89 5 83 6 76 5C64 3 52 3 42 6C32 9 26 14 14 16C0 19 -16 20 -30 14Z",
    ],
    [
      "snout",
      "M28 -28C38 -20 50 -18.4 62 -18.2C70 -18.6 80 -19 88 -11C76 -14 64 -12 54 -11.4C44 -12 34 -17 28 -28Z",
    ],
    [
      "ear",
      "M-8 -20C-24 -30 -46 -30 -64 -17C-50 -16 -38 -8 -24 -2C-14 -4 -8 -10 -8 -20Z",
    ],
    ["ear within", "M-14 -17C-28 -23 -42 -23 -54 -17C-42 -15 -34 -10 -25 -7Z"],
    [
      "fluff",
      "M-6 0C-18 2 -30 8 -40 18C-30 15 -24 16 -20 19C-24 22 -26 26 -27 31C-18 24 -8 23 0 24C-2 27 -2 29 -2 32C8 26 14 20 16 12C10 4 2 0 -6 0Z",
    ],
    [
      "horn",
      "M6 -34C-10 -52 -44 -60 -92 -49C-60 -47 -36 -38 -18 -23C-12 -26 -2 -30 6 -34Z",
    ],
    [
      "ridges",
      "M-8 -44L-15 -30M-22 -50L-29 -36M-37 -53L-42 -43M-52 -54L-56 -47",
    ],
    ["socket", "M9 -17Q21 -29 37 -16Q23 -9 9 -17Z"],
  ];
</script>

<g transform={place}>
  {#each HEAD as [shape, d] (d)}<path class={shape} {d} />{/each}
  <circle class="iris" cx="23.5" cy="-18" r="5.8" />
  <ellipse class="socket" cx="24.4" cy="-18" rx="1.5" ry="5.4" />
  <circle class="glint" cx="21" cy="-20.5" r="1.4" />
  <path class="brow" d="M0 -28C12 -36 28 -33 40 -18C29 -25 15 -27 0 -28Z" />
  <path class="socket" d="M79 -11Q84 -13 86 -8Q82 -7 79 -11Z" />
</g>

<style>
  .mane {
    fill: oklch(from var(--colour-comparison) 0.44 0.17 h);
    stroke: var(--leading);
    stroke-width: 2;
    stroke-linejoin: round;
  }
  .streak {
    fill: oklch(from var(--colour-accent) 0.8 0.14 calc(h + 8));
  }
  .streak.green {
    fill: oklch(from var(--colour-band-1) 0.68 0.15 h);
  }
  .horn,
  .skull,
  .jaw {
    stroke: var(--leading);
    stroke-width: 1.6;
    stroke-linejoin: round;
  }
  .horn {
    fill: oklch(from var(--cream) 0.88 c h);
  }
  .horn.back {
    fill: oklch(from var(--cream) 0.62 c h);
  }
  .ridges {
    fill: none;
    stroke: oklch(from var(--cream) 0.5 0.06 h);
    stroke-width: 1.6;
    stroke-linecap: round;
  }
  .skull {
    fill: oklch(from var(--colour-risk) 0.53 0.17 calc(h - 2));
  }
  .jaw {
    fill: oklch(from var(--colour-risk) 0.36 0.12 h);
  }
  .cheek {
    fill: oklch(from var(--colour-risk) 0.43 0.15 h);
  }
  .snout {
    fill: oklch(from var(--colour-risk) 0.66 0.15 calc(h + 6));
  }
  .brow {
    fill: oklch(from var(--colour-risk) 0.72 0.13 calc(h + 8));
    stroke: var(--leading);
    stroke-width: 1;
  }
  .ear {
    fill: oklch(from var(--colour-risk) 0.5 0.16 h);
    stroke: var(--leading);
    stroke-width: 1.4;
    stroke-linejoin: round;
  }
  .ear.within {
    fill: oklch(from var(--colour-risk) 0.3 0.09 h);
    stroke: none;
  }
  .fluff {
    fill: oklch(from var(--colour-risk) 0.6 0.15 calc(h + 4));
    stroke: var(--leading);
    stroke-width: 1.2;
    stroke-linejoin: round;
  }
  .fang {
    fill: var(--cream);
    stroke: var(--leading);
    stroke-width: 0.7;
  }
  .socket {
    fill: var(--leading);
  }
  .iris {
    fill: var(--gold);
  }
  .glint {
    fill: var(--cream);
  }
</style>
