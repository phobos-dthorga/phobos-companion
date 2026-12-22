<script lang="ts">
  import { onMount, tick } from "svelte";
  import { t } from "../i18n/runtime";
  import { added, loadInstalled, useInstalled } from "./added.svelte";
  import { entriesOf } from "./added";
  import {
    allowPlugin,
    goBackPlugin,
    installPlugin,
    lookAtListed,
    lookAtPlugin,
    removePlugin,
    switchPlugin,
    type InstalledRead,
  } from "./desktopClient";
  import { formatUnixWhen } from "../shell/dates";
  import JobsPanel from "./JobsPanel.svelte";
  import { jobs, planFromButton } from "./jobs.svelte";
  import OwnRiskDialog from "./OwnRiskDialog.svelte";
  import PluginCard from "./PluginCard.svelte";
  import PluginItself from "./PluginItself.svelte";
  import PluginSettings from "./PluginSettings.svelte";
  import PluginsGlance from "./PluginsGlance.svelte";
  import PublicList from "./PublicList.svelte";
  import type {
    InstalledPlugin,
    LookedPlugin,
    OwnJob,
    Standing,
  } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { keepWhile } = thisPage();

  /**
   * Plugins a person adds (0.134.0, `docs/plugins.md`, slice 2), from a file or the public list (0.136.0), under the ones that come
   * with the Companion. Looking at one, installing it and allowing it are three presses: the first installs nothing, the second
   * runs nothing, and the third stands under the list of what is allowed. The host holds each step; this only asks.
   */
  const STANDING_WORDS: Record<Standing, string> = {
    new: "added-standing-new",
    newer: "added-standing-newer",
    older: "added-standing-older",
    same: "added-standing-same",
  };

  let looked = $state<LookedPlugin | null>(null);
  let busy = $state(false);
  let removing = $state<string | null>(null);
  /** What the last press did, said where it was pressed: on a plugin's own panel, or on the first one (null). */
  let said = $state<{
    plugin: string | null;
    ok: boolean;
    words: string;
  } | null>(null);
  let lookedAt = $state<HTMLElement | undefined>();
  /** The plugin whose warning is open (0.136.0). */
  let warning = $state<InstalledPlugin | null>(null);
  /** Why a newer version on the public list did not put itself in. */
  const NEWER_WORDS = {
    left: "added-newer-left",
    unsigned: "added-newer-unsigned",
    waits: "added-newer-waits",
  };

  async function look(
    asking: ReturnType<typeof lookAtPlugin>,
    plugin: string | null = null,
  ) {
    busy = true;
    said = null;
    looked = null;
    const answer = await asking;
    busy = false;
    if (answer.state !== "ready") {
      said = {
        plugin,
        ok: false,
        words: t("added-look-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    if (!answer.looked) {
      said = { plugin: null, ok: true, words: t("added-dialog-closed") };
      return;
    }
    looked = answer.looked;
    await tick();
    lookedAt?.focus();
  }

  /** One press that the host answers with how every plugin stands, and what to say when it was done. */
  async function press(
    asking: Promise<InstalledRead>,
    words: string,
    plugin: string | null = null,
  ) {
    busy = true;
    said = null;
    const answer = await asking;
    if (answer.state !== "ready") {
      busy = false;
      said = {
        plugin,
        ok: false,
        words: t("added-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    looked = null;
    removing = null;
    await useInstalled(answer.status);
    busy = false;
    said = { plugin, ok: true, words };
  }

  /** The choices being kept, one after another, so the last answer taken is the newest (0.140.0). */
  let keeping: Promise<void> = Promise.resolve();

  /** Keeps a plugin's setting or how often it works. Nothing is switched off meanwhile, so the keyboard keeps its place. */
  function keep(
    plugin: string,
    ask: () => Promise<InstalledRead>,
    words: string,
  ): Promise<void> {
    keeping = keeping.then(() => take(plugin, ask, words));
    return keeping;
  }

  async function take(
    plugin: string,
    ask: () => Promise<InstalledRead>,
    words: string,
  ) {
    const answer = await ask();
    const ok = answer.state === "ready";
    if (ok) await useInstalled(answer.status);
    said = {
      plugin,
      ok,
      words: ok ? words : t("added-failed", { reason: answer.failure.detail }),
    };
  }

  function install(from: LookedPlugin) {
    const running = added.status?.plugins.find(
      (plugin) => plugin.id === from.card.id,
    )?.on;
    const asksMore = from.card.asks.some((asked) => !asked.allowed);
    const key =
      running && !asksMore ? "added-installed-on" : "added-installed-waits";
    void press(
      installPlugin(from.token),
      t(key, { name: from.card.name, version: from.card.version }),
    );
  }

  function allow(plugin: InstalledPlugin, ownRisk: boolean) {
    warning = null;
    void press(
      allowPlugin(plugin.id, plugin.version, ownRisk),
      t("plugins-kept-on", { plugin: plugin.name }),
      plugin.id,
    );
  }

  /** The job being planned, before its plan is shown (0.139.0). */
  let planning = $state<OwnJob | null>(null);

  async function plan(
    plugin: InstalledPlugin,
    job: OwnJob,
    button: HTMLButtonElement,
  ) {
    planning = job;
    said = null;
    const answer = await planFromButton(
      plugin.id,
      { command: job.command, job: job.name, input: null },
      () => {},
    );
    planning = null;
    if (answer.state !== "ready")
      said = {
        plugin: plugin.id,
        ok: false,
        words: t("jobs-not-planned", { reason: answer.why }),
      };
    else
      said = {
        plugin: plugin.id,
        ok: true,
        words: t(answer.began ? "jobs-began" : "jobs-refused"),
      };
    // A button off while it worked loses the keyboard's place: back to it, or to its heading while its job is at work.
    await tick();
    const heading = button.closest("section")?.querySelector("h4.its-jobs");
    (button.disabled ? (heading as HTMLElement | null) : button)?.focus();
  }

  onMount(loadInstalled);

  // A plugin looked at and waiting for its yes, or being brought in.
  keepWhile(() => busy || looked !== null);
</script>

<section
  id="settings-added-plugins"
  class="panel"
  aria-labelledby="added-title"
>
  <h3 id="added-title">{t("added-title")}</h3>
  <p class="small">{t("added-body")}</p>
  {#if !added.status}
    <p class="muted small">{t("added-browser")}</p>
  {:else}
    {#if !added.status.keys}
      <p class="small note" role="note">{t("added-no-key")}</p>
    {/if}
    {#if added.status.problem}
      <p class="refused-line" role="status">
        {t("added-unread", { reason: added.status.problem })}
      </p>
    {/if}
    <div class="buttons">
      <button
        type="button"
        class="action"
        disabled={busy}
        onclick={() => void look(lookAtPlugin(t("added-look-title")))}
        >{t("added-look")}</button
      >
    </div>
  {/if}
  {@render outcome(null)}

  {#if looked}
    {@const from = looked}
    <div class="looked">
      <h4 tabindex="-1" bind:this={lookedAt}>{from.card.name}</h4>
      <p class="small">
        {t(STANDING_WORDS[from.standing], {
          file: from.file,
          version: from.card.version,
          installed: from.installed ?? "",
        })}
      </p>
      <PluginCard card={from.card} />
      {#if from.refusal}
        <p class="refused-line" role="status">
          {t("added-refused", { reason: from.refusal })}
        </p>
      {:else}
        <p class="small">{t("added-install-next")}</p>
      {/if}
      <div class="buttons">
        {#if !from.refusal}
          <button
            type="button"
            class="action"
            disabled={busy}
            onclick={() => install(from)}
            >{t("added-install", { name: from.card.name })}</button
          >
        {/if}
        <button type="button" class="action" onclick={() => (looked = null)}
          >{t("added-look-close")}</button
        >
      </div>
    </div>
  {/if}
</section>

{#if added.status}
  <PublicList
    {busy}
    onlook={(id, version) => void look(lookAtListed(id, version))}
  />
{/if}

{#each added.status?.plugins ?? [] as plugin (plugin.id)}
  {@const name = plugin.name}
  {@const broken = entriesOf(plugin).broken}
  <section class="panel" aria-labelledby={`added-${plugin.id}`}>
    <h3 id={`added-${plugin.id}`}>{name}</h3>
    {#if plugin.problem}
      <p class="refused-line" role="status">
        {t("added-problem", { reason: plugin.problem })}
        {#if plugin.withdrawn}{t("added-withdrawn-next")}{/if}
      </p>
    {/if}
    {#if plugin.card}<PluginCard card={plugin.card} />{/if}
    <p class="small now">
      {#if plugin.on}{t("plugins-now-on")}
      {:else if plugin.waits}{t("added-now-waits")}
      {:else}{t("plugins-now-off")}{/if}
    </p>
    {#if plugin.updated}
      <p class="small">
        {t("added-updated", {
          from: plugin.updated.from,
          to: plugin.updated.to,
          when: formatUnixWhen(plugin.updated.time),
        })}
      </p>
    {/if}
    {#if plugin.newer}
      <p class="small">
        {t(NEWER_WORDS[plugin.newer.why], { version: plugin.newer.version })}
      </p>
    {/if}
    {#if plugin.jobs.length > 0}
      {@const working = jobs.list.some(
        (job) => job.plugin === plugin.id && job.how === "running",
      )}
      <h4 class="its-jobs" tabindex="-1">{t("jobs-its")}</h4>
      <p class="small">{t("jobs-its-body")}</p>
      <div class="buttons">
        {#each plugin.jobs as job (`${job.command} ${job.name}`)}
          <button
            type="button"
            class="action"
            disabled={busy || planning !== null || working}
            onclick={(event) => void plan(plugin, job, event.currentTarget)}
            >{planning === job
              ? t("jobs-planning")
              : t("jobs-plan", { title: job.title })}</button
          >
        {/each}
      </div>
    {/if}
    {#if plugin.itself && !plugin.waits}
      <PluginItself
        {plugin}
        itself={plugin.itself}
        onkeep={(ask, words) => keep(plugin.id, ask, words)}
        ondo={(ask, words) => take(plugin.id, ask, words)}
      />
    {/if}
    {#if plugin.settings.length > 0}
      <PluginSettings
        {plugin}
        onkeep={(ask, words) => keep(plugin.id, ask, words)}
      />
    {/if}
    {#each broken as file (file.name)}
      <p class="muted small">
        {t("added-guide-broken", { file: file.name, reason: file.why })}
      </p>
    {/each}
    <div class="buttons">
      {#if plugin.card && plugin.waits}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={() =>
            plugin.card?.own_risk ? (warning = plugin) : allow(plugin, false)}
          >{t(plugin.card.own_risk ? "added-warning" : "added-allow", {
            name,
          })}</button
        >
      {:else if plugin.card}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={() =>
            void press(
              switchPlugin(plugin.id, !plugin.on),
              t(plugin.on ? "plugins-kept-off" : "plugins-kept-on", {
                plugin: name,
              }),
              plugin.id,
            )}
          >{t(plugin.on ? "added-switch-off" : "added-switch-on", {
            name,
          })}</button
        >
      {/if}
      {#if plugin.newer}
        {@const version = plugin.newer.version}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={() => void look(lookAtListed(plugin.id, version), plugin.id)}
          >{t("added-newer-look", { name, version })}</button
        >
      {/if}
      {#if plugin.previous}
        {@const version = plugin.previous}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={() =>
            void press(
              goBackPlugin(plugin.id),
              t("added-went-back", { name, version }),
              plugin.id,
            )}>{t("added-go-back", { name, version })}</button
        >
      {/if}
      {#if removing !== plugin.id}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={() => (removing = plugin.id)}
          >{t("added-remove", { name })}</button
        >
      {/if}
    </div>
    {#if removing === plugin.id}
      <p class="small ask">
        {plugin.kept > 0
          ? t("added-remove-kept", { name, count: plugin.kept })
          : t("added-remove-nothing-kept", { name })}
      </p>
      <div class="buttons">
        <button
          type="button"
          class="action danger"
          disabled={busy}
          onclick={() =>
            void press(
              removePlugin(plugin.id, false),
              t("added-removed", { name }),
            )}
          >{plugin.kept > 0
            ? t("added-remove-keep-files")
            : t("added-remove-yes", { name })}</button
        >
        {#if plugin.kept > 0}
          <button
            type="button"
            class="action danger"
            disabled={busy}
            onclick={() =>
              void press(
                removePlugin(plugin.id, true),
                t("added-removed-all", { name }),
              )}>{t("added-remove-all")}</button
          >
        {/if}
        <button type="button" class="action" onclick={() => (removing = null)}
          >{t("added-remove-no")}</button
        >
      </div>
    {/if}
    {@render outcome(plugin.id)}
  </section>
{/each}

{#if added.status}<PluginsGlance />{/if}
{#if added.status && (added.status.plugins.some((plugin) => plugin.card?.jobs.length) || jobs.list.length > 0)}
  <JobsPanel />
{/if}

{#if warning?.card}
  {@const asked = warning}
  <OwnRiskDialog
    card={warning.card}
    {busy}
    onallow={() => allow(asked, true)}
    onclose={() => (warning = null)}
  />
{/if}

{#snippet outcome(plugin: string | null)}
  <div aria-live="polite">
    {#if said && said.plugin === plugin}
      <p class={said.ok ? "told" : "told refused"} role="status">
        {said.words}
      </p>
    {/if}
  </div>
{/snippet}

<style>
  h3 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.1rem;
    font-weight: 600;
  }

  h4 {
    margin: 0 0 4px;
    font-size: 1rem;
    font-weight: 600;
  }

  .its-jobs {
    margin-top: 12px;
  }

  h4:focus {
    outline: none;
  }

  .looked {
    margin-top: 12px;
    padding: 12px 16px;
    background: var(--colour-surface);
    border: 1px solid var(--colour-accent);
    border-radius: 4px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }

  .note {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-accent);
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

  .ask {
    margin-top: 10px;
  }

  .now {
    margin-top: 10px;
    font-weight: 600;
  }
</style>
