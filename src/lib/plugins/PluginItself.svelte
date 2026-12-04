<script lang="ts">
  import { t } from "../i18n/runtime";
  import { formatUnixWhen } from "../shell/dates";
  import { EVERY_WORDS } from "./added";
  import {
    letPluginByItself,
    runPluginNow,
    type InstalledRead,
  } from "./desktopClient";
  import type { InstalledPlugin, PluginItself } from "./types";

  /**
   * Whether a plugin works by itself (0.140.0, `docs/plugin-abilities.md`): off until the person says how often, under the list of
   * what it would read. It may only read; the host holds it to that and to the choice.
   */
  let {
    plugin,
    itself,
    onkeep,
    ondo,
  }: {
    plugin: InstalledPlugin;
    itself: PluginItself;
    onkeep: (ask: () => Promise<InstalledRead>, words: string) => Promise<void>;
    /** The same for what takes longer, so no choice waits for it. */
    ondo: (ask: () => Promise<InstalledRead>, words: string) => Promise<void>;
  } = $props();

  const id = $derived(`itself-${plugin.id}`.replaceAll(".", "-"));
  let doing = $state(false);

  /** It stays a button the keyboard is on while it works, and a second press does nothing. */
  async function now() {
    if (doing) return;
    doing = true;
    await ondo(
      () => runPluginNow(plugin.id),
      t("plugin-itself-done", { name: plugin.name }),
    );
    doing = false;
  }

  const CHOICES = [null, 1, 6, 24] as const;
  const words = (every: number | null) =>
    t(EVERY_WORDS[every ?? 0] ?? "plugin-itself-never");
</script>

<h4 {id}>{t("plugin-itself")}</h4>
<p class="small">{t("plugin-itself-body")}</p>
<ul class="small">
  {#each itself.reads as read, index (index)}
    <li>
      {read.what}
      {#if read.online}<span class="muted">{t("reports-online")}</span>{/if}
    </li>
  {/each}
</ul>
{#if itself.changed}
  <p class="small changed">{t("plugin-itself-changed")}</p>
{/if}
<div class="toggles" role="group" aria-labelledby={id}>
  {#each CHOICES as every (every)}
    <button
      type="button"
      class="toggle"
      aria-pressed={itself.every === every}
      onclick={() =>
        void onkeep(
          () => letPluginByItself(plugin.id, plugin.version, every),
          t(every === null ? "plugin-itself-kept-off" : "plugin-itself-kept", {
            name: plugin.name,
            often: words(every),
          }),
        )}>{words(every)}</button
    >
  {/each}
</div>
{#if !plugin.on && itself.every !== null}
  <p class="small muted">{t("plugin-itself-waits")}</p>
{/if}
{#if itself.last !== null}
  <p class="small">
    {t("plugin-itself-last", { when: formatUnixWhen(itself.last) })}
  </p>
{/if}
{#if itself.failed}
  <p class="small failed">
    {t("plugin-itself-failed", { reason: itself.failed })}
  </p>
{/if}
{#if plugin.on}
  <button
    type="button"
    class="action"
    aria-disabled={doing}
    onclick={() => void now()}
    >{t(doing ? "plugin-itself-doing" : "plugin-itself-now")}</button
  >
{/if}

<style>
  h4 {
    margin: 12px 0 4px;
    font-size: 1rem;
    font-weight: 600;
  }

  ul {
    margin: 4px 0;
    padding-inline-start: 20px;
  }

  p,
  li {
    overflow-wrap: anywhere;
  }

  .toggles {
    margin: 8px 0;
  }

  .changed {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-accent);
  }

  .failed {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
  }
</style>
