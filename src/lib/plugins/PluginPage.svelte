<script lang="ts">
  import { onMount } from "svelte";
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { added, loadInstalled } from "./added.svelte";
  import { askForPage, closePage, openPage } from "./desktopClient";
  import { looks, openDoor, type Door } from "./door";
  import JobAtWork from "./JobAtWork.svelte";
  import JobLast from "./JobLast.svelte";
  import { jobs, planFromPage } from "./jobs.svelte";
  import type { OpenedPage } from "./types";
  import Unoffered from "./Unoffered.svelte";
  import { thisPage } from "../shell/thisPage.svelte";

  const { here, readsAgain } = thisPage();
  // Its maker's own page: Look again never runs anything of it (0.217.0).
  readsAgain([]);

  /**
   * A plugin's own page (0.135.0, `docs/plugins.md`, slice 3), held in a frame that can reach nothing of the Companion: the host
   * serves its files with the locks on, and `frame_trial.rs` tries to break them each time the gate runs. The heading and the
   * buttons over it are the Companion's, so it is always said whose page this is.
   */
  let {
    plugin: id,
    show,
    game,
  }: { plugin: string; show: string; game: GameHome | null } = $props();

  const plugin = $derived(
    added.status?.plugins.find((one) => one.id === id) ?? null,
  );
  const page = $derived(plugin?.pages.find((one) => one.name === show) ?? null);
  const name = $derived(plugin?.name ?? id);
  /** A page for one game says so under another, rather than showing that game's things. */
  const elsewhere = $derived(
    page !== null && page.game !== null && page.game !== game?.id,
  );

  let opened = $state<OpenedPage | null>(null);
  let failed = $state<string | null>(null);
  let frame = $state<HTMLIFrameElement | undefined>();
  let heading = $state<HTMLElement | undefined>();
  let gone = false;
  let opening = false;

  async function open() {
    if (opening) return;
    opening = true;
    const before = opened;
    opened = null;
    failed = null;
    if (before) void closePage(before.name);
    const answer = await openPage(id, show);
    opening = false;
    if (answer.state !== "ready") failed = answer.failure.detail;
    else if (gone) void closePage(answer.opened.name);
    else opened = answer.opened;
  }

  $effect(() => {
    if (page && !elsewhere && !opened && failed === null) void open();
  });

  /** Its plugin's jobs, as the page is told of them, and the one at work, which is shown over the page (0.139.0). */
  const own = $derived(jobs.list.filter((job) => job.plugin === id));
  const atWork = $derived(own.find((job) => job.how === "running") ?? null);
  const told = $derived(
    own.slice(0, 20).map(({ id, title, how }) => ({ id, title, how })),
  );

  /** Its plugin's settings as they stand, which its page is told again when one changes (0.140.0). */
  const chosen = $derived(
    Object.fromEntries(
      (plugin?.settings ?? []).map(({ name, value }) => [name, value]),
    ),
  );

  const shownGame = () => (game ? { id: game.id, name: game.name } : null);
  let door: Door | null = null;
  $effect(() => {
    const held = frame;
    const name = opened?.name;
    if (!held || !name) return;
    door = openDoor(held, {
      context: () => ({
        format: 1,
        ...looks(),
        game: shownGame(),
        page: show,
        settings: $state.snapshot(chosen),
        jobs: $state.snapshot(told),
      }),
      ask: (asked, onProgress) => askForPage(name, asked, onProgress),
      plan: (asked, onProgress) => planFromPage(name, asked, onProgress),
      leave: () => {
        if (document.activeElement === held) heading?.focus();
      },
    });
    return () => {
      door?.close();
      door = null;
    };
  });
  $effect(() => {
    void shownGame();
    void told;
    void chosen;
    door?.tell();
  });

  onMount(() => {
    // The theme and how much colour are on the window's root, whoever changes them.
    const watch = new MutationObserver(() => door?.tell());
    watch.observe(document.documentElement, {
      attributeFilter: ["style", "data-colour"],
    });
    return () => {
      gone = true;
      watch.disconnect();
      if (opened) void closePage(opened.name);
      // A report it asked for may have said something for Home (0.140.0).
      void loadInstalled();
    };
  });
</script>

<div class="eyebrow accent">{t("plugin-page-from", { plugin: name })}</div>
<h1 tabindex="-1" bind:this={heading}>{page?.title ?? t("page-plugin")}</h1>

{#if added.status && !page}
  <p class="lead">{t("plugin-page-missing")}</p>
{:else if elsewhere}
  <p class="lead">{t("plugin-page-elsewhere")}</p>
{:else if failed !== null}
  <p class="lead" role="status">
    {t("plugin-page-failed", { reason: failed })}
  </p>
{:else}
  <p class="small muted">{t("plugin-page-keys")}</p>
{/if}
<div class="buttons">
  {#if page && !elsewhere}
    <button type="button" class="action" onclick={() => void open()}
      >{t("plugin-page-again")}</button
    >
  {/if}
  <button
    type="button"
    class="action"
    onclick={() => goPage("settings", { panel: "added-plugins" })}
    >{t("plugin-page-settings")}</button
  >
</div>
<Unoffered plugin={id} />
{#if atWork}
  <section class="at-work" aria-label={t("jobs-of-this-page")}>
    <JobAtWork job={atWork} />
  </section>
{:else if own[0] && !(own[0].tell && own[0].how !== "done")}
  <section class="at-work" aria-label={t("jobs-last-of-this-page")}>
    <JobLast job={own[0]} />
  </section>
{/if}
{#if opened && page && !elsewhere}
  {#key opened.name}
    <iframe
      bind:this={frame}
      title={t("plugin-page-frame", { title: opened.title, plugin: name })}
      sandbox={opened.sandbox}
      referrerpolicy="no-referrer"
      src={opened.address}
    ></iframe>
  {/key}
{/if}

<style>
  h1:focus {
    outline: none;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 12px 0;
  }

  .at-work {
    margin: 0 0 12px;
    padding: 4px 16px 12px;
    border: 1px solid var(--page-hue);
    border-radius: 4px;
  }

  /* As tall as the window leaves it, with its own scrolling: a page never sets the window's size. */
  iframe {
    display: block;
    width: 100%;
    height: calc(100vh - 340px);
    min-height: 420px;
    background: var(--colour-surface);
    border: 1px solid var(--page-hue);
    border-radius: 4px;
  }

  iframe:focus {
    outline: 3px solid var(--colour-accent);
    outline-offset: 2px;
  }
</style>
