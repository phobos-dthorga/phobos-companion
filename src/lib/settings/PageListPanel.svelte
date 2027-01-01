<script lang="ts">
  import { t } from "../i18n/runtime";
  import {
    chooseListShows,
    LIST_SHOWS,
    LIST_SHOWS_WORDS,
    listShows,
  } from "../shell/pageList.svelte";

  /** Whether the page list shows one side at a time or every page, on Settings → Look and keys (0.253.0). */
</script>

<section
  id="settings-page-list"
  class="panel"
  aria-labelledby="page-list-title"
>
  <h2 id="page-list-title">{t("page-list-title")}</h2>
  <p class="small">{t("page-list-body")}</p>
  <div class="toggles" role="group" aria-labelledby="page-list-title">
    {#each LIST_SHOWS as shows (shows)}
      <button
        type="button"
        class="toggle"
        aria-pressed={listShows() === shows}
        onclick={() => chooseListShows(shows)}
        >{t(LIST_SHOWS_WORDS[shows])}</button
      >
    {/each}
  </div>
</section>

<style>
  .small {
    margin-block: 8px;
    max-width: 80ch;
  }
</style>
