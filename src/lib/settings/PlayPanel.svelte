<script lang="ts">
  import { t } from "../i18n/runtime";
  import { choosePlay, playOn } from "../play/play.svelte";
  import Panel from "../shell/Panel.svelte";

  /** The one switch over every small surprise, on Settings → Look and keys (0.256.0; `docs/delights.md`). On at first. */
</script>

<Panel id="settings-play" title={t("play-title")} lead={t("play-body")}>
  <div class="toggles" role="group" aria-labelledby="settings-play-title">
    <button
      type="button"
      class="toggle"
      aria-pressed={playOn()}
      onclick={() => choosePlay(true)}>{t("play-on")}</button
    >
    <button
      type="button"
      class="toggle"
      aria-pressed={!playOn()}
      onclick={() => choosePlay(false)}>{t("play-off")}</button
    >
  </div>
  <p class="small" role="status">
    {playOn() ? t("play-now-on") : t("play-now-off")}
  </p>
</Panel>

<style>
  .small {
    margin-top: 8px;
  }
</style>
