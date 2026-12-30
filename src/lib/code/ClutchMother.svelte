<script lang="ts">
  import type { Fur, Hide, Mother, Paw } from "./clutchMother";

  /**
   * The mother asleep behind her clutch, or her tail in front of it (0.241.0). One eye opens a little while a version is still being
   * written. The marks inside an SVG; every colour comes from the theme's roles.
   */
  let {
    mother,
    part,
    watching,
    id,
  }: {
    mother: Mother;
    part: "behind" | "front";
    watching: boolean;
    id: string;
  } = $props();

  /** The tail's colours from its tip on: the band across the window, then her own hide. */
  const ALONG: [number, string][] = [
    [0, "--fin"],
    [0.28, "--teal"],
    [0.55, "--green"],
    [0.8, "--rust"],
    [1, "--hide"],
  ];
  function colourAt(along: number): string {
    const i = Math.max(
      0,
      Math.min(ALONG.length - 2, ALONG.findIndex(([to]) => to >= along) - 1),
    );
    const [from, first] = ALONG[i]!;
    const [to, second] = ALONG[i + 1]!;
    return `color-mix(in oklab, var(${first}), var(${second}) ${Math.round(((along - from) / (to - from)) * 100)}%)`;
  }
</script>

{#snippet hide(one: Hide)}
  <path class="hide" d={one.whole} />
  {#each one.tail as piece, i (i)}<path
      style:fill={colourAt(piece.along)}
      d={piece.d}
    />{/each}
  <path class="deep" d={one.deep} />
  <path class="bright" d={one.bright} />
  <path class="scales" d={one.scales} />
  <path class="belly" d={one.belly} />
  <path class="plates" d={one.plates} />
  <path class="back" d={one.back} />
  <path class="shine" d={one.shine} />
{/snippet}

<!-- A shadow falls on her own hide only, never on the air beside it. -->
{#snippet cast(one: Hide)}
  <g clip-path={`url(#${id}-flank)`}>
    <path class="cast" d={one.whole} stroke-width={27 * mother.head.scale} />
  </g>
{/snippet}

{#snippet fur(one: Fur)}
  <path class="fur far" d={one.far} />
  <path class="fur near" d={one.near} />
  <path class="fur gold" d={one.gold} />
  <path class="fur leaf" d={one.leaf} />
{/snippet}

{#snippet paw(one: Paw, name: string)}
  <g class={`paw ${name}`}>
    {@render hide(one.hide)}
    <path class="claw" d={one.claws} />
    {#each one.toes as d, i (i)}<path class="limb" {d} />{/each}
  </g>
{/snippet}

<g class="mother">
  {#if part === "behind"}
    <defs>
      <linearGradient id={`${id}-wing`} x1="0.4" y1="1" x2="0.5" y2="0">
        <stop class="wing-low" offset="0" />
        <stop class="wing-mid" offset="0.55" />
        <stop class="wing-high" offset="1" />
      </linearGradient>
      <clipPath id={`${id}-flank`}
        ><path d={mother.hide.whole} /><path d={mother.neck.whole} /></clipPath
      >
      <clipPath id={`${id}-skin`}><path d={mother.wing.skin} /></clipPath>
    </defs>
    {@render paw(mother.farArm, "beyond")}
    <path class="shade" d={mother.farArm.hide.whole} />
    {@render fur(mother.fur)}
    {@render hide(mother.hide)}
    {@render paw(mother.haunch, "rear")}
    {@render fur(mother.neckFur)}
    {@render cast(mother.neck)}
    {@render hide(mother.neck)}
    {@render cast(mother.arm.hide)}
    {@render paw(mother.arm, "fore")}
    <path class="skin" d={mother.wing.skin} fill={`url(#${id}-wing)`} />
    <g clip-path={`url(#${id}-skin)`}>
      {#each mother.wing.folds as d, i (i)}
        <path class={`fold fold-${i}`} {d} />
      {/each}
      {#each mother.wing.bones as d, i (i)}
        <path class="crease" {d} />
      {/each}
      <path class="through" d={mother.wing.light} />
      <path class="veins" d={mother.wing.veins} />
      <path class="hem" d={mother.wing.hem} />
    </g>
    {#each mother.wing.bones as d, i (i)}
      <path class="bone" {d} />
      <path class="bone-light" {d} />
    {/each}
    <path class="bone arm-bone" d={mother.wing.arm} />
    <path class="bone-light" d={mother.wing.arm} />
    <path class="claw" d={mother.wing.claw} />
    <g
      class="head"
      transform={`translate(${mother.head.x} ${mother.head.y}) scale(${-mother.head.scale} ${mother.head.scale})`}
    >
      <path
        class="mane-deep"
        d="M-14 -34C-34 -54 -62 -56 -90 -42C-76 -42 -66 -37 -60 -30C-80 -36 -96 -28 -108 -14C-90 -19 -78 -15 -72 -9C-90 -7 -104 5 -108 20C-90 8 -76 8 -67 12C-78 20 -84 32 -82 44C-68 29 -54 26 -40 30L-6 26Z"
      />
      <path
        class="mane"
        d="M-10 -32C-28 -48 -50 -46 -72 -35C-59 -34 -51 -29 -47 -24C-64 -27 -80 -19 -89 -7C-73 -11 -62 -7 -57 -2C-72 2 -82 12 -84 25C-68 14 -57 14 -49 18C-56 25 -60 33 -58 43C-46 29 -36 27 -26 28L2 20Z"
      />
      <path
        class="gold"
        d="M-22 -30C-36 -40 -50 -38 -64 -31C-50 -31 -42 -25 -38 -17C-54 -18 -66 -11 -73 -2C-56 -6 -45 -2 -38 4L-20 -8Z"
      />
      <path
        class="leaf"
        d="M-24 -8C-40 -9 -54 0 -61 12C-47 6 -38 8 -32 13C-40 19 -44 26 -44 35C-35 24 -26 21 -18 22Z"
      />
      <path
        class="horn-far"
        d="M6 -34C0 -54 -20 -70 -52 -74C-34 -64 -22 -50 -12 -30Z"
      />
      <path
        class="jaw"
        d="M-20 24C-6 32 14 34 34 28C52 28 70 24 86 14L90 7L44 11L10 14Z"
      />
      <path
        class="skull"
        d="M-34 -10C-31 -28 -16 -39 6 -39C19 -39 27 -35 35 -28C46 -22 58 -21 71 -21C82 -21 92 -17 95 -9C97 -2 95 5 90 8C80 13 66 10 52 11C40 12 33 16 25 22C12 31 -12 31 -28 22C-34 14 -36 2 -34 -10Z"
      />
      <path
        class="plane"
        d="M-14 -34C-2 -40 14 -39 24 -35C31 -32 34 -29 40 -25C50 -21 60 -21 71 -21C82 -21 92 -17 95 -9C84 -13 70 -13 58 -13C46 -13 38 -17 32 -22C20 -29 4 -31 -14 -34Z"
      />
      <path
        class="cheek"
        d="M-34 -2C-26 14 -6 21 14 15C26 11 34 8 46 8C70 7 84 9 93 4C92 7 91 8 90 8C80 13 66 10 52 11C40 12 33 16 25 22C12 31 -12 31 -28 22C-34 14 -36 6 -34 -2Z"
      />
      <path
        class="fluff"
        d="M-34 -14C-24 -10 -18 -4 -16 3C-24 1 -28 2 -31 4C-25 8 -21 13 -20 19C-28 16 -34 18 -40 22C-40 8 -40 -4 -34 -14Z"
      />
      <path
        class="scaly"
        d="M-2 -4Q3 1 8 -4M10 -2Q15 3 20 -2M4 4Q9 9 14 4M-10 2Q-5 7 0 2M46 -8Q50 -4 54 -8M56 -7Q60 -3 64 -7M50 -2Q54 2 58 -2M40 -3Q44 1 48 -3M62 -1Q66 3 70 -1M-6 10Q-1 15 4 10M-4 -26Q0 -22 4 -26M-14 -22Q-10 -18 -6 -22M-8 -14Q-4 -10 0 -14"
      />
      <path
        class="horn"
        d="M20 -36C16 -58 -6 -78 -42 -84C-24 -72 -8 -54 -2 -32C4 -29 14 -30 20 -36Z"
      />
      <path
        class="horn-shade"
        d="M20 -36C14 -34 6 -34 1 -38C-5 -56 -20 -73 -42 -84C-24 -72 -8 -54 -2 -32C4 -29 14 -30 20 -36Z"
      />
      <path
        class="rings"
        d="M17 -46Q8 -46 0 -41M12 -55Q3 -54 -5 -49M4 -64Q-4 -62 -11 -58M-7 -71Q-14 -69 -19 -65"
      />
      <path class="lid" d="M8 -16C14 -29 30 -31 40 -17C32 -8 16 -7 8 -16Z" />
      {#if watching}
        <path
          class="socket"
          d="M11 -12.4C19 -15.4 30 -15.7 38 -13.6C31 -8.4 18 -7.6 11 -12.4Z"
        />
        <path
          class="iris"
          d="M16.8 -13.9C22 -15.1 28 -15.2 32.6 -14.4C31 -10.6 28.4 -9.4 24.8 -9.3C21 -9.4 18.2 -10.8 16.8 -13.9Z"
        />
        <path
          class="socket"
          d="M24.6 -15.1C25.7 -13.2 25.6 -11 24.8 -9.3C23.7 -11 23.6 -13.2 24.6 -15.1Z"
        />
        <circle class="glint" cx="21.4" cy="-13" r="0.9" />
        <path class="lash" d="M8 -12.2C18 -16.4 30 -16.8 40 -13" />
      {:else}
        <path
          class="lash"
          d="M8 -15C17 -8 31 -8 40 -16M14 -10.6L11 -7M22 -9.2L21 -5M31 -10L33 -6.4"
        />
      {/if}
      <path class="brow" d="M6 -26C15 -32 30 -32 42 -24" />
      <path
        class="mouth"
        d="M91 6C78 10 64 7 50 9C38 11 30 16 20 18C14 19 9 17 7 12"
      />
      <path class="nostril" d="M82 -13C87 -13 89 -10 88 -7" />
      <path
        class="ear"
        d="M-8 -30C-22 -36 -40 -30 -50 -16C-36 -20 -24 -18 -14 -12C-8 -16 -6 -24 -8 -30Z"
      />
      <path
        class="ear-in"
        d="M-12 -27C-22 -31 -34 -27 -42 -19C-32 -21 -24 -20 -16 -16C-12 -19 -11 -23 -12 -27Z"
      />
    </g>
  {:else}
    {@render fur(mother.tailFur)}
    <path class="fin" d={mother.fin.skin} />
    <path class="rays" d={mother.fin.rays} />
    {@render hide(mother.tail)}
  {/if}
</g>

<style>
  .mother {
    --fin: oklch(from var(--colour-band-3, var(--colour-series-1)) 0.62 c h);
    --teal: oklch(from var(--colour-band-2, var(--colour-observed)) 0.6 c h);
    --green: oklch(from var(--colour-band-1, var(--colour-series-3)) 0.52 c h);
    --hide: oklch(from var(--colour-risk) 0.42 0.135 calc(h + 2));
    --rust: color-mix(in oklab, var(--hide), var(--green) 38%);
    --mane: oklch(from var(--colour-comparison) 0.45 0.17 h);
    --cream: oklch(from var(--colour-accent) 0.88 0.045 h);
    --dark: oklch(from var(--colour-canvas) min(0.12, calc(l * 0.6)) c h);
  }
  .hide {
    fill: var(--hide);
  }
  .deep {
    fill: var(--dark);
    opacity: 0.24;
  }
  .bright {
    fill: oklch(from var(--colour-risk) 0.72 0.14 h);
    opacity: 0.25;
  }
  .shade {
    fill: var(--dark);
    opacity: 0.5;
  }
  .beyond .limb {
    fill: oklch(from var(--colour-risk) 0.3 0.09 h);
  }
  .beyond .claw {
    fill: oklch(from var(--cream) 0.55 0.05 h);
  }
  /* The neck's own shadow on the shoulder it lies over. */
  .cast {
    fill: none;
    stroke: var(--dark);
    stroke-linejoin: round;
    opacity: 0.34;
  }
  .scales {
    fill: none;
    stroke: var(--dark);
    stroke-width: 1.2;
    opacity: 0.5;
  }
  .belly {
    fill: oklch(from var(--colour-accent) 0.66 0.08 h);
    opacity: 0.42;
  }
  .plates {
    fill: none;
    stroke: var(--dark);
    stroke-width: 1.4;
    opacity: 0.42;
  }
  .back {
    fill: var(--dark);
    opacity: 0.34;
  }
  .shine {
    fill: oklch(from var(--colour-risk) 0.86 0.1 h);
    opacity: 0.1;
  }
  .fur.far {
    fill: oklch(from var(--mane) 0.3 0.12 h);
  }
  .fur.near {
    fill: var(--mane);
  }
  .gold {
    fill: oklch(from var(--colour-accent) 0.72 0.13 calc(h + 12));
  }
  .leaf {
    fill: oklch(from var(--colour-success) 0.6 0.13 h);
  }
  .limb {
    fill: oklch(from var(--colour-risk) 0.45 0.13 h);
    stroke: var(--dark);
    stroke-width: 1.2;
    stroke-opacity: 0.6;
  }
  .rear .limb {
    fill: color-mix(
      in oklab,
      oklch(from var(--colour-risk) 0.45 0.13 h),
      var(--green) 14%
    );
  }
  .claw,
  .horn {
    fill: var(--cream);
  }
  .horn-far {
    fill: oklch(from var(--cream) 0.55 0.05 h);
  }
  .horn-shade {
    fill: oklch(from var(--cream) 0.64 0.06 h);
  }
  .rings {
    fill: none;
    stroke: oklch(from var(--cream) 0.48 0.06 h);
    stroke-width: 1.5;
  }
  .wing-low {
    stop-color: oklch(from var(--colour-accent) 0.7 0.15 calc(h - 8));
  }
  .wing-mid {
    stop-color: oklch(from var(--colour-accent) 0.53 0.125 calc(h - 16));
  }
  .wing-high {
    stop-color: oklch(from var(--colour-accent) 0.36 0.09 calc(h - 26));
  }
  .fold {
    fill: var(--dark);
    opacity: 0;
  }
  .fold-0 {
    opacity: 0.24;
  }
  .fold-2 {
    opacity: 0.12;
  }
  .crease {
    fill: none;
    stroke: var(--dark);
    stroke-width: 26;
    opacity: 0.16;
    stroke-linecap: round;
  }
  .through {
    fill: oklch(from var(--colour-accent) 0.86 0.13 h);
    opacity: 0.13;
  }
  .veins {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.36 0.09 calc(h - 26));
    stroke-width: 1.3;
    opacity: 0.6;
  }
  .hem {
    fill: none;
    stroke: oklch(from var(--colour-accent) 0.84 0.13 h);
    stroke-width: 3;
    opacity: 0.6;
  }
  .bone {
    fill: none;
    stroke: oklch(from var(--colour-risk) 0.34 0.1 h);
    stroke-width: 6;
    stroke-linecap: round;
  }
  .bone-light {
    fill: none;
    stroke: oklch(from var(--colour-risk) 0.62 0.13 h);
    stroke-width: 1.4;
    stroke-linecap: round;
    opacity: 0.7;
  }
  .arm-bone {
    stroke: oklch(from var(--colour-risk) 0.42 0.12 h);
    stroke-width: 13;
  }
  .mane {
    fill: var(--mane);
  }
  .mane-deep {
    fill: oklch(from var(--mane) 0.28 0.12 h);
  }
  .skull {
    fill: oklch(from var(--colour-risk) 0.54 0.155 h);
  }
  .plane {
    fill: oklch(from var(--colour-risk) 0.66 0.14 h);
  }
  .cheek {
    fill: oklch(from var(--colour-risk) 0.44 0.13 h);
  }
  .jaw {
    fill: oklch(from var(--colour-risk) 0.35 0.1 h);
  }
  .fluff {
    fill: oklch(from var(--colour-risk) 0.6 0.15 h);
  }
  .lid {
    fill: oklch(from var(--colour-risk) 0.49 0.145 h);
  }
  .ear {
    fill: oklch(from var(--colour-risk) 0.46 0.13 h);
  }
  .ear-in {
    fill: oklch(from var(--colour-risk) 0.32 0.09 h);
  }
  .socket {
    fill: var(--dark);
  }
  .iris {
    fill: var(--colour-accent);
  }
  .glint {
    fill: var(--colour-text);
  }
  .lash,
  .brow,
  .nostril,
  .mouth,
  .scaly {
    fill: none;
    stroke: oklch(from var(--colour-risk) 0.22 0.07 h);
    stroke-width: 2.2;
    stroke-linecap: round;
  }
  .lash {
    stroke-width: 2.8;
  }
  .scaly {
    stroke-width: 1.1;
    opacity: 0.6;
  }
  .fin {
    fill: var(--fin);
    stroke: oklch(from var(--fin) 0.78 0.1 h);
    stroke-width: 1.2;
  }
  .rays {
    fill: none;
    stroke: oklch(from var(--fin) 0.82 0.08 h);
    stroke-width: 1.4;
    opacity: 0.8;
  }
</style>
