<script lang="ts">
  import { t } from "../i18n/runtime";
  import { pickPath } from "../settings/desktopClient";
  import { addProjectFolder } from "./desktopClient";

  /**
   * Add a project's folder (0.240.0): anything kept with git that is not a game Steam knows, on First steps and in Settings, Games. One
   * press and the picker; the host adds it as an entry of its own, and the list as it was is kept beside it.
   */
  let { onchanged }: { onchanged: () => void } = $props();

  let working = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);

  async function add() {
    said = null;
    const picked = await pickPath("folder", t("folder-pick-title"), null);
    if (picked.state !== "picked") {
      said =
        picked.state === "closed"
          ? { ok: true, words: t("games-pick-closed") }
          : {
              ok: false,
              words: t("games-failed", { reason: picked.failure.detail }),
            };
      return;
    }
    working = true;
    const answer = await addProjectFolder(picked.path);
    working = false;
    if (answer.state !== "done") {
      said = {
        ok: false,
        words: t("games-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    said = { ok: true, words: t("folder-added", { path: picked.path }) };
    onchanged();
  }
</script>

<section
  id="settings-folder"
  class="panel"
  aria-labelledby="folder-title"
  aria-busy={working}
>
  <h2 id="folder-title">{t("folder-title")}</h2>
  <p>{t("folder-body")}</p>
  <button type="button" class="action" disabled={working} onclick={add}
    >{t("folder-add")}</button
  >
  <div aria-live="polite">
    {#if said}
      <p class={said.ok ? "told" : "told refused"} role="status">
        {said.words}
      </p>
    {/if}
  </div>
</section>

<style>
  h2 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
  }

  .action {
    margin-top: 10px;
  }

  .told {
    margin: 10px 0 0;
    padding: 6px 10px;
    border: 1px solid var(--colour-success);
    border-radius: 4px;
    overflow-wrap: anywhere;
  }

  .told.refused {
    border-color: var(--colour-risk);
  }
</style>
