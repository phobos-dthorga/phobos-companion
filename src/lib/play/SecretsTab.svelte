<script lang="ts">
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { playOn } from "./play.svelte";
  import PlayPart from "./PlayPart.svelte";

  /** About's Secrets tab (0.256.0). While Play is off it says so and where the switch is, and fetches nothing. */
</script>

<section aria-labelledby="about-secrets">
  <h2 id="about-secrets">{t("secrets-title")}</h2>
  {#if playOn()}
    <p>{t("secrets-lead")}</p>
    <PlayPart part={() => import("./Secrets.svelte")} given={{}} />
  {:else}
    <p>{t("secrets-off")}</p>
  {/if}
  <button
    type="button"
    class="action"
    onclick={() => goPage("settings", { panel: "play" })}
    >{t("secrets-switch")}</button
  >
</section>

<style>
  section {
    max-width: 90ch;
    margin-top: 20px;
  }
  h2 {
    margin: 0 0 8px;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
  }
  section > .action {
    margin-top: 18px;
  }
</style>
