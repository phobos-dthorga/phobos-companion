<script lang="ts">
  import type { Doing } from "./types";

  /**
   * A dragon's eye for what a session is doing (0.236.0), each a shape of its own as well as a colour: wide open with rays when it waits
   * for you, open while it works, open in the line's colour while it waits there, half closed once its turn is done, shut when it is not
   * running, and a dashed ring with a question mark when nobody can tell. The words always stand beside it.
   */
  let { doing }: { doing: Doing } = $props();

  const RIM = "M2 15Q22 -8 42 15Q22 38 2 15Z";
</script>

<svg class={`eye ${doing}`} viewBox="0 -4 44 34" aria-hidden="true">
  {#if doing === "off"}
    <path class="shut" d="M3 13Q22 27 41 13" />
    <path class="lash" d="M10 19L7 24M22 21.5V27M34 19L37 24" />
  {:else if doing === "unknown"}
    <path class="ring" d={RIM} />
    <path
      class="ask"
      d="M18.4 11.4Q18.6 7.6 22 7.6Q25.8 7.6 25.8 11Q25.8 13.4 23.4 14.6Q22 15.4 22 17.4M22 21.4V21.8"
    />
  {:else}
    <path class="rim" d={RIM} />
    <circle class="iris" cx="22" cy="15" r="9.6" />
    <ellipse class="slit" cx="22" cy="15" rx="2.1" ry="8.6" />
    <circle class="glint" cx="18.5" cy="11" r="1.7" />
    {#if doing === "idle"}
      <path class="lid" d="M2 15Q22 -8 42 15Q22 11 2 15Z" />
    {/if}
    {#if doing === "you"}
      <path class="rays" d="M7 5L4 2M22 1.5V-2M37 5L40 2" />
    {/if}
  {/if}
</svg>

<style>
  .eye {
    --doing: var(--colour-observed);
    display: block;
    flex: none;
    width: 44px;
    height: 34px;
  }
  .you {
    --doing: var(--colour-accent);
  }
  .line {
    --doing: var(--colour-comparison);
  }
  .idle {
    --doing: var(--colour-success);
  }
  path {
    fill: none;
    stroke-linecap: round;
  }
  .rim {
    fill: var(--colour-canvas);
    stroke: var(--doing);
    stroke-width: 2;
  }
  .iris {
    fill: var(--doing);
  }
  .slit {
    fill: var(--colour-canvas);
  }
  .glint {
    fill: var(--colour-text);
  }
  .lid {
    fill: var(--colour-surface-soft);
    stroke: var(--doing);
    stroke-width: 2;
  }
  .rays,
  .shut {
    stroke: var(--doing);
    stroke-width: 2.4;
  }
  .shut,
  .lash,
  .ring,
  .ask {
    stroke: var(--colour-text-muted);
  }
  .lash {
    stroke-width: 2;
  }
  .ring {
    stroke-width: 1.8;
    stroke-dasharray: 4 3;
  }
  .ask {
    stroke-width: 2.4;
  }
</style>
