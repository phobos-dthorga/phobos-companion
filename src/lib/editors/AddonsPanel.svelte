<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import { installAddon, readAddons } from "./desktopClient";
  import { addonAction } from "./presentation";
  import type { AddonRow, AddonsReading } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { keepWhile } = thisPage();

  /**
   * Add-ons for your editors, on Settings → Setup since 0.189.0 (0.151.0; the owner, 6 Dec 2026: "a ready-to-go, installable thingy"):
   * each editor that takes the D'thorga add-on, whether it is here and which version it has, and a button that installs the one this
   * program came with. The host checks the file and hands it to the editor's own installer; nothing happens without a press.
   */
  /** The Editor panel's count of looks (0.189.0): its one Look again looks for the add-ons too. */
  let { looks = 0 }: { looks?: number } = $props();

  let reading = $state<AddonsReading>({ state: "reading" });
  let busy = $state<string | null>(null);
  let said = $state<{ ok: boolean; words: string } | null>(null);

  async function load() {
    reading = await readAddons();
  }

  async function install(row: AddonRow) {
    if (busy) return;
    busy = row.editor;
    said = null;
    const answer = await installAddon(row.editor);
    busy = null;
    if (answer.state === "installed") {
      const done = answer.installed;
      said = {
        ok: true,
        words: done.openedWindow
          ? t("addons-opened-window", { editor: done.label })
          : t("addons-installed", {
              version: done.version,
              editor: done.label,
            }),
      };
      await load();
    } else if (answer.state === "failed") {
      said = {
        ok: false,
        words: t("addons-failed", { reason: answer.failure.detail }),
      };
    }
  }

  function rowWords(row: AddonRow): string {
    if (!row.found) return t("addons-row-not-here");
    if (!row.knowsInstalled) return t("addons-row-unknown");
    return row.installed
      ? t("addons-row-installed", { version: row.installed })
      : t("addons-row-none");
  }

  onMount(() => void load());

  let seen = 0;
  $effect(() => {
    if (looks !== seen) {
      seen = looks;
      void load();
    }
  });

  // An add-on being installed.
  keepWhile(() => busy !== null);
</script>

<h3 id="addons-title">{t("addons-title")}</h3>
<p class="small">{t("addons-body")}</p>
{#if reading.state === "reading"}
  <p class="muted small" role="status">{t("editors-looking")}</p>
{:else if reading.state === "browser"}
  <p class="muted small">{t("editors-browser")}</p>
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else}
  {@const status = reading.status}
  {#if !status.carried}
    <p class="small">{t("addons-not-carried")}</p>
  {:else if status.python}
    <p class="small">{t("addons-python")}</p>
  {/if}
  <ul class="rows" aria-labelledby="addons-title">
    {#each status.rows.filter((row) => row.found) as row (row.editor)}
      {@const action = addonAction(row)}
      <li>
        <span
          ><strong>{row.label}</strong>
          <span class="muted small">{rowWords(row)}</span></span
        >
        {#if status.carried && row.found && action && row.carried}
          <button
            type="button"
            class="action"
            disabled={busy !== null}
            onclick={() => void install(row)}
            >{busy === row.editor
              ? t("addons-installing")
              : t(action, { version: row.carried })}</button
          >
        {/if}
      </li>
    {/each}
  </ul>
  {@const absent = status.rows.filter((row) => !row.found)}
  {#if status.carried && absent.length > 0}
    <p class="small muted">
      {t("addons-absent", {
        editors: absent.map((row) => row.label).join(", "),
      })}
    </p>
  {/if}
{/if}
<div aria-live="polite">
  {#if said}
    <p class={said.ok ? "said" : "said refused"} role="status">{said.words}</p>
  {/if}
</div>

<style>
  .small {
    margin-bottom: 8px;
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0 0 8px;
    padding: 0;
    list-style: none;
  }

  /* Each editor's button sits beside its words (0.189.0), not across the window from them. */
  .rows li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
  }

  .said {
    margin-top: 6px;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
