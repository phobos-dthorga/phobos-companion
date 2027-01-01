<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { inUse, lookAgainAtTheme } from "./inUse.svelte";

  /**
   * In the status bar, while the theme changes by itself (0.254.0): which one it is, as a button to where that is chosen. It also asks
   * the host for the day's theme when the person comes back to the window, by a click on it or, where it was left in front, by the
   * first press after a while. Never by a clock, so the colours never change under somebody reading.
   */
  const AWAY_MS = 30 * 60 * 1000;

  onMount(() => {
    let last = Date.now();
    const back = () => {
      last = Date.now();
      if (!document.hidden) void lookAgainAtTheme();
    };
    const pressed = () => {
      if (Date.now() - last > AWAY_MS) back();
      else last = Date.now();
    };
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", back);
    window.addEventListener("pointerdown", pressed);
    window.addEventListener("keydown", pressed);
    return () => {
      window.removeEventListener("focus", back);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("pointerdown", pressed);
      window.removeEventListener("keydown", pressed);
    };
  });

  const words = $derived(
    inUse.when === "day"
      ? t("themes-today", { name: inUse.name })
      : t("themes-this-time", { name: inUse.name }),
  );
</script>

{#if inUse.when !== "never"}
  <button
    type="button"
    class="today"
    aria-label={t("themes-today-label", { words })}
    onclick={() => goPage("settings", { panel: "themes" })}>{words}</button
  >
{/if}

<style>
  /* As the version beside it: words that can be pressed. */
  .today {
    min-height: 44px;
    padding: 0 6px;
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }

  .today:hover {
    color: var(--colour-accent);
  }
</style>
