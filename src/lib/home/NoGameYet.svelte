<script lang="ts">
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";

  /** A page about a game or project, opened while the list has none (0.240.0): it says so under its own title, and where to add one. */
  let { page }: { page: string } = $props();
</script>

<h1>{t(`page-${page}`)}</h1>
<p class="lead">{t("no-game-yet")}</p>
<button type="button" class="action" onclick={() => goPage("home")}
  >{t("no-game-yet-home")}</button
>
