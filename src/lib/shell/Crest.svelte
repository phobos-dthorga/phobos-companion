<!-- The house's crest. At Bold its diamond wears the band's colours (0.126.0, the colour round); the D stays the accent. Drawn
     once, in the top bar, so its gradient's id is the window's only one. -->
<svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="crest-band" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" style:stop-color="var(--colour-band-1)" />
      <stop offset="0.5" style:stop-color="var(--colour-band-2)" />
      <stop offset="1" style:stop-color="var(--colour-band-3)" />
    </linearGradient>
  </defs>
  <path
    class="edge"
    d="M22 3 41 22 22 41 3 22Z"
    stroke="var(--colour-accent)"
    stroke-width="2"
  />
  <path
    d="M17 14h5c6 0 9 3.5 9 8s-3 8-9 8h-5Z"
    stroke="var(--colour-accent)"
    stroke-width="2"
  />
</svg>

<style>
  :global(:root[data-colour="bold"]) .edge {
    stroke: url(#crest-band);
    stroke-width: 3;
  }
</style>
