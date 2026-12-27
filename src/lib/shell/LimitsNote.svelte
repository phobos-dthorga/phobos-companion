<script lang="ts">
  import { t } from "../i18n/runtime";
  import { thisPage } from "./thisPage.svelte";

  /**
   * The warning above a picture or a list with something missing (0.228.0; kit 1.342.3): what the tools could not read, and why, in
   * their own words. Drawn only while there is something to say, and once a page. The page is then not kept in memory, so opening it
   * again asks the tools again. The words fit how code connects; a page showing something else gives its own (0.229.0).
   */
  let {
    limits,
    title = t("connections-limits-title"),
    lead = t("connections-limits-lead"),
    again = t("connections-limits-again"),
  }: {
    limits: readonly string[];
    title?: string;
    lead?: string;
    /** When to try again, and how. */
    again?: string;
  } = $props();

  thisPage().failsHere();
</script>

<section class="panel limits" aria-label={title}>
  <div role="status">
    <p class="title">{title}</p>
    <p>{lead}</p>
    <ul>
      {#each limits as limit (limit)}
        <li>{limit}</li>
      {/each}
    </ul>
  </div>
  <p>{again}</p>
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
