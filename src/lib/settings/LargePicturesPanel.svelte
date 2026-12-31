<script lang="ts">
  import { t } from "../i18n/runtime";
  import {
    choosePictureStart,
    PICTURE_START_WORDS,
    PICTURE_STARTS,
    pictureStart,
  } from "../shell/pictureFolds.svelte";

  /** How the large pictures on Changes and the Timeline start, on Settings → Look and keys (0.245.0; the owner's answer of 31 Dec 2026). */
</script>

<section
  id="settings-large-pictures"
  class="panel"
  aria-labelledby="large-pictures-title"
>
  <h2 id="large-pictures-title">{t("large-pictures-title")}</h2>
  <p class="small">{t("large-pictures-body")}</p>
  <div class="toggles" role="group" aria-labelledby="large-pictures-title">
    {#each PICTURE_STARTS as start (start)}
      <button
        type="button"
        class="toggle"
        aria-pressed={pictureStart() === start}
        onclick={() => choosePictureStart(start)}
        >{t(PICTURE_START_WORDS[start])}</button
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
