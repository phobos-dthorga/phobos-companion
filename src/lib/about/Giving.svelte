<script lang="ts">
  import { t } from "../i18n/runtime";
  import { openGiving } from "./desktopClient";
  import type { Way } from "./types";

  /** Where people may give (0.243.0; phobos-rimworld's slice cc-s18): nothing at all until a way's address is set in `config/giving.json`. */
  let { ways }: { ways: Way[] } = $props();

  let failed = $state<string | null>(null);

  async function open(way: Way) {
    failed = null;
    const answer = await openGiving(way.id);
    if (answer.state === "failed") failed = answer.failure.detail;
  }
</script>

{#if ways.length > 0}
  <section class="panel" aria-labelledby="about-give">
    <h2 id="about-give">{t("about-give-title")}</h2>
    <p>{t("about-give-body")}</p>
    <div class="buttons">
      {#each ways as way (way.id)}
        <button
          type="button"
          class="action"
          title={way.address}
          onclick={() => void open(way)}>{way.name}</button
        >
      {/each}
    </div>
    {#if failed}
      <p role="status">{t("about-give-failed", { reason: failed })}</p>
    {/if}
  </section>
{/if}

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

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }
</style>
