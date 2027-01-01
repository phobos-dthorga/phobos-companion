<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { every } from "./every";
  import { playsNow, quiet } from "./quiet.svelte";

  /**
   * In the status bar (0.253.0): that the Companion goes quietly now, and for which game. Nothing shows while none runs, or while the
   * setting is off. It only says so; the setting is on Settings, Games.
   */
  const LOOK_MS = 5000;
  let stop: (() => void) | undefined;
  const look = () =>
    document.visibilityState === "visible" ? playsNow() : undefined;

  onMount(() => {
    void look();
    stop = every(LOOK_MS, look);
  });
  onDestroy(() => stop?.());
</script>

{#if quiet.game}
  <span class="quiet">{t("quiet-mark", { game: quiet.game })}</span>
{/if}

<style>
  .quiet {
    color: var(--colour-observed);
  }
</style>
