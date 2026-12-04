<script lang="ts">
  import { tick } from "svelte";
  import { t } from "../i18n/runtime";
  import { pickPluginFolder, setPluginSetting } from "./desktopClient";
  import type { InstalledRead } from "./desktopClient";
  import { wholeNumber } from "./added";
  import type { InstalledPlugin, PluginSetting } from "./types";

  /**
   * A plugin's own settings (0.140.0, `docs/plugin-abilities.md`): the plugin lists them, and the Companion draws, checks and keeps
   * them, so they look and work alike. Each is kept as it is changed; the host decides whether a value may be.
   */
  let {
    plugin,
    onkeep,
  }: {
    plugin: InstalledPlugin;
    /** Waits for the host's answer, and says the words where this plugin is. */
    onkeep: (ask: () => Promise<InstalledRead>, words: string) => Promise<void>;
  } = $props();

  const fieldId = (setting: PluginSetting) =>
    `setting-${plugin.id}-${setting.name}`.replaceAll(".", "-");

  function keep(setting: PluginSetting, value: unknown) {
    return onkeep(
      () => setPluginSetting(plugin.id, plugin.version, setting.name, value),
      t(value === null ? "plugin-setting-back" : "plugin-setting-kept", {
        title: setting.title,
      }),
    );
  }

  /** What was typed, once the person leaves the field; one that can't be kept goes back to what stands. */
  async function typed(setting: PluginSetting, field: HTMLInputElement) {
    const value =
      setting.kind === "number" ? wholeNumber(field.value) : field.value.trim();
    if (value !== setting.value) await keep(setting, value ?? field.value);
    field.value = String(
      plugin.settings.find((one) => one.name === setting.name)?.value ?? "",
    );
  }

  /** Back to the default. Its button goes with it, so the keyboard goes to what the setting is chosen with. */
  async function letGo(setting: PluginSetting, button: HTMLButtonElement) {
    const control = button.parentElement;
    await keep(setting, null);
    await tick();
    control?.querySelector<HTMLElement>("button, input")?.focus();
  }

  function pick(setting: PluginSetting) {
    void onkeep(
      () =>
        pickPluginFolder(
          plugin.id,
          plugin.version,
          setting.name,
          t("plugin-setting-folder-title", { title: setting.title }),
        ),
      t("plugin-setting-kept", { title: setting.title }),
    );
  }
</script>

<h4>{t("plugin-settings")}</h4>
<p class="small muted">{t("plugin-settings-body")}</p>
<ul>
  {#each plugin.settings as setting (setting.name)}
    {@const id = fieldId(setting)}
    <li>
      {#if setting.kind === "number" || setting.kind === "text"}
        <label for={id}>{setting.title}</label>
      {:else}
        <span class="title" {id}>{setting.title}</span>
      {/if}
      {#if setting.help}<p class="small muted" id={`${id}-help`}>
          {setting.help}
        </p>{/if}
      <div class="control">
        {#if setting.kind === "switch"}
          <div class="toggles" role="group" aria-labelledby={id}>
            {#each [true, false] as on (on)}
              <button
                type="button"
                class="toggle"
                aria-pressed={setting.value === on}
                onclick={() => void keep(setting, on)}
                >{t(on ? "plugin-setting-on" : "plugin-setting-off")}</button
              >
            {/each}
          </div>
        {:else if setting.kind === "choice"}
          <div class="toggles" role="group" aria-labelledby={id}>
            {#each setting.choices as choice (choice.name)}
              <button
                type="button"
                class="toggle"
                aria-pressed={setting.value === choice.name}
                onclick={() => void keep(setting, choice.name)}
                >{choice.title}</button
              >
            {/each}
          </div>
        {:else if setting.kind === "folder"}
          <span class="path" class:muted={setting.value === null}
            >{setting.value ?? t("plugin-setting-no-folder")}</span
          >
          <button
            type="button"
            class="action"
            aria-describedby={id}
            onclick={() => pick(setting)}>{t("plugin-setting-folder")}</button
          >
        {:else}
          <input
            {id}
            type={setting.kind === "number" ? "number" : "text"}
            min={setting.kind === "number" ? setting.least : null}
            max={setting.kind === "number" ? setting.most : null}
            step={setting.kind === "number" ? 1 : null}
            maxlength={setting.kind === "text" ? 200 : null}
            value={setting.value}
            aria-describedby={[
              setting.help ? `${id}-help` : "",
              setting.kind === "number" ? `${id}-limits` : "",
            ]
              .join(" ")
              .trim() || null}
            onchange={(event) => void typed(setting, event.currentTarget)}
          />
          {#if setting.kind === "number"}
            <span class="small muted" id={`${id}-limits`}
              >{t("plugin-setting-limits", {
                least: setting.least,
                most: setting.most,
                unit: setting.unit ?? "",
              })}</span
            >
          {/if}
        {/if}
        {#if setting.chosen}
          <button
            type="button"
            class="action"
            aria-describedby={id}
            onclick={(event) => void letGo(setting, event.currentTarget)}
            >{t(
              setting.kind === "folder"
                ? "plugin-setting-forget"
                : "plugin-setting-default",
            )}</button
          >
        {/if}
      </div>
    </li>
  {/each}
</ul>

<style>
  h4 {
    margin: 12px 0 4px;
    font-size: 1rem;
    font-weight: 600;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    margin-top: 12px;
    overflow-wrap: anywhere;
  }

  label,
  .title {
    font-weight: 600;
  }

  .control {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
  }

  input {
    min-height: 44px;
    padding: 6px 10px;
    color: var(--colour-text);
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    font: inherit;
  }

  input[type="number"] {
    width: 10ch;
  }

  input[type="text"] {
    flex: 1 1 24ch;
    min-width: 0;
    max-width: 60ch;
  }

  .path {
    font-family: ui-monospace, Consolas, monospace;
    font-size: var(--type-small);
  }
</style>
