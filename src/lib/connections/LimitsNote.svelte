<script lang="ts">
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";

  /**
   * The warning above a picture or a list with something missing (0.228.0; kit 1.342.3): what the tools could not read, and why, in
   * their own words. Drawn only while there is something to say, and once a page. The page is then not kept in memory, so opening it
   * again asks the tools again.
   */
  let { limits }: { limits: readonly string[] } = $props();

  thisPage().failsHere();
</script>

<section class="panel limits" aria-label={t("connections-limits-title")}>
  <div role="status">
    <p class="title">{t("connections-limits-title")}</p>
    <p>{t("connections-limits-lead")}</p>
    <ul>
      {#each limits as limit (limit)}
        <li>{limit}</li>
      {/each}
    </ul>
  </div>
  <p>{t("connections-limits-again")}</p>
</section>

<style>
  .limits {
    margin-block: 8px 12px;
    border-inline-start: 6px solid var(--colour-risk);
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
    overflow-wrap: anywhere;
  }

  p,
  ul {
    margin: 0 0 6px;
  }

  p:last-child {
    margin-bottom: 0;
  }

  .title {
    font-weight: 700;
    color: var(--colour-risk);
  }

  ul {
    padding-inline-start: 20px;
  }
</style>
