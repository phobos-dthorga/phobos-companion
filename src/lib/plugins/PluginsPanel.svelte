<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import AddedPlugins from "./AddedPlugins.svelte";
  import { choosePlugin, readPlugins } from "./desktopClient";
  import ToolsOfGame from "./ToolsOfGame.svelte";
  import { gameTools } from "./gameTools.svelte";
  import { PLUGINS, PLUGIN_WORDS, type PluginId } from "./list";
  import { plugins, usePlugins } from "./state.svelte";
  import type { PluginChoice, PluginSign } from "./types";

  /**
   * Plugins, a tab of Settings (0.133.0, `docs/plugins.md`): each group of features a person can do without, when to have it on,
   * whether it is on now and what on this PC shows it is used. The host keeps the choice, and refuses a plugin's presses while it
   * is off. The features for agent sessions (0.37.0) were the first, on a panel of their own.
   */
  const CHOICES: { choice: PluginChoice; key: string }[] = [
    { choice: "found", key: "plugins-choice-found" },
    { choice: "on", key: "plugins-choice-on" },
    { choice: "off", key: "plugins-choice-off" },
  ];
  const SHOWN_SIGNS = 6;
  /** What a plugin kept in the Companion's own folder, by that folder's name, as a message key. */
  const DATA_WORDS: Record<string, string> = {
    "screen-notes": "plugins-sign-screen-notes",
    decisions: "plugins-sign-decisions",
  };

  /** An agent program whose own records show it has worked here (0.240.0), by the name the host gives it, as a message key. */
  const PROGRAM_WORDS: Record<string, string> = {
    "claude-code": "plugins-sign-claude-code",
  };

  let unread = $state<string | null>(null);
  let busy = $state(false);
  let said = $state<{ plugin: PluginId; ok: boolean; words: string } | null>(
    null,
  );

  async function load() {
    const answer = await readPlugins();
    if (answer.state === "ready") usePlugins(answer.plugins);
    else if (answer.state === "failed") unread = answer.failure.detail;
  }

  async function choose(plugin: PluginId, choice: PluginChoice) {
    busy = true;
    said = null;
    const answer = await choosePlugin(plugin, choice);
    busy = false;
    if (answer.state !== "ready") {
      said = {
        plugin,
        ok: false,
        words: t("plugins-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    usePlugins(answer.plugins);
    const on = answer.plugins.find((p) => p.id === plugin)?.on ?? false;
    said = {
      plugin,
      ok: true,
      words: t(on ? "plugins-kept-on" : "plugins-kept-off", {
        plugin: t(PLUGIN_WORDS[plugin].name),
      }),
    };
  }

  function signWords(sign: PluginSign): string {
    if (sign.kind === "repository")
      return t("plugins-sign-repository", {
        what: sign.what,
        repository: sign.repository ?? "",
      });
    if (sign.kind === "game") return t("plugins-sign-game");
    if (sign.kind === "program")
      return t(PROGRAM_WORDS[sign.what] ?? "plugins-sign-program");
    return t(DATA_WORDS[sign.what] ?? "plugins-sign-data");
  }

  onMount(load);
</script>

<section id="settings-plugins" aria-labelledby="plugins-title">
  <h2 id="plugins-title">{t("plugins-title")}</h2>
  <p class="small">{t("plugins-body")}</p>
  {#if unread}
    <p class="refused-line" role="status">
      {t("plugins-unread", { reason: unread })}
    </p>
  {:else if !plugins.status}
    <p class="muted small">{t("plugins-browser")}</p>
  {/if}
</section>

{#each PLUGINS as plugin (plugin.id)}
  {@const words = PLUGIN_WORDS[plugin.id]}
  {@const status = plugins.status?.find((p) => p.id === plugin.id)}
  <section
    id={`settings-plugin-${plugin.id}`}
    class="panel"
    aria-labelledby={`plugin-title-${plugin.id}`}
  >
    <h3 id={`plugin-title-${plugin.id}`}>{t(words.name)}</h3>
    <p class="small">{t(words.body)}</p>
    {#if status}
      <div
        class="toggles"
        role="group"
        aria-label={t("plugins-choice-label", { plugin: t(words.name) })}
      >
        {#each CHOICES as option (option.choice)}
          <button
            type="button"
            class="toggle"
            aria-pressed={status.choice === option.choice}
            disabled={busy}
            onclick={() => void choose(plugin.id, option.choice)}
            >{t(option.key)}</button
          >
        {/each}
      </div>
      <p class="small now">
        {status.on ? t("plugins-now-on") : t("plugins-now-off")}
      </p>
      {#if status.signs.length > 0}
        <details class="small">
          <summary>{t("plugins-found", { count: status.signs.length })}</summary
          >
          <ul class="signs">
            {#each status.signs.slice(0, SHOWN_SIGNS) as sign, index (index)}
              <li>{signWords(sign)}</li>
            {/each}
          </ul>
          {#if status.signs.length > SHOWN_SIGNS}
            <p class="muted">
              {t("plugins-found-more", {
                count: status.signs.length - SHOWN_SIGNS,
              })}
            </p>
          {/if}
        </details>
      {:else}
        <p class="muted small">{t("plugins-none-found")}</p>
      {/if}
      <!-- 0.137.0: where the installer left out the tools this plugin uses, how they stand. -->
      {#each (gameTools.shown?.games ?? []).filter((g) => g.plugin === plugin.id) as tools (tools.game)}
        <ToolsOfGame {tools} settings />
      {/each}
    {/if}
    <div aria-live="polite">
      {#if said?.plugin === plugin.id}
        <p class={said.ok ? "told" : "told refused"} role="status">
          {said.words}
        </p>
      {/if}
    </div>
  </section>
{/each}

<!-- 0.134.0: what a person adds from a file, after what comes with the Companion. -->
<AddedPlugins />

<style>
  h2,
  h3 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
  }

  h3 {
    font-size: 1.1rem;
  }

  .toggles {
    margin: 10px 0 8px;
  }

  .refused-line {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
    overflow-wrap: anywhere;
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
  }

  .told {
    margin-top: 10px;
    padding: 6px 10px;
    border: 1px solid var(--colour-success);
    border-radius: 4px;
    overflow-wrap: anywhere;
  }

  .told.refused {
    border-color: var(--colour-risk);
  }

  .now {
    font-weight: 600;
  }

  .signs {
    margin: 4px 0 0;
    padding-inline-start: 20px;
  }
</style>
