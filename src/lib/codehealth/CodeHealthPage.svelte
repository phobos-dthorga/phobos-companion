<script lang="ts">
  import { toShowAtOnce } from "../shell/desktopClient";
  import { onMount, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import type { GameHome } from "../home/types";
  import { heard, started } from "../shell/progress";
  import Tabs from "../shell/Tabs.svelte";
  import { tabsOf } from "../shell/tabs";
  import {
    keptGuards,
    keptRepeats,
    readGuards,
    readRepeats,
  } from "./desktopClient";
  import GuardsPart from "./GuardsPart.svelte";
  import { guardsState, settled, stepped } from "./presentation";
  import RepeatsPart from "./RepeatsPart.svelte";
  import type { GuardsReading, Held, RepeatsData } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { here, setFocus, goTab, offerKeys, readsAgain } = thisPage();

  /**
   * Code health (0.129.0; the owner's cards of 1 Dec 2026): for one of the game's repositories, the rules it keeps in one place
   * and any new copy of one (the kit's `code guards`), and the code repeated across its files, drifted copies first (the kit's
   * `code repeats`). Both only read; each shows its last answer at once while it reads again. Works for any game's repository: one
   * that keeps no guards file is told guards are off and how to turn them on.
   */
  let { game }: { game: GameHome } = $props();

  const repositories = $derived(game.repositories ?? []);
  const repository = $derived(
    here().focus.repository && repositories.includes(here().focus.repository)
      ? here().focus.repository
      : (repositories[0] ?? null),
  );

  let guards = $state<Held<GuardsReading>>({ state: "reading" });
  let repeats = $state<Held<RepeatsData>>({ state: "reading" });
  let guardsBusy = $state(false);
  let repeatsBusy = $state(false);
  let guardsProgress = $state(started());
  let repeatsProgress = $state(started());
  let driftedOnly = $state(false);

  /** Each reading has a number, and only the newest one's answer is shown. */
  let guardsAsked = 0;
  let repeatsAsked = 0;

  async function loadGuards(name: string, fresh = false) {
    const mine = ++guardsAsked;
    guardsBusy = true;
    guardsProgress = started(t("codehealth-guards-reading"));
    const kept = await toShowAtOnce(keptGuards(game.id, name));
    if (mine !== guardsAsked) return;
    if (kept?.reading.state === "ready" && guards.state === "reading")
      guards = {
        state: "ready",
        data: kept.reading.data,
        keptAt: kept,
        again: null,
      };
    const now = await readGuards(
      game.id,
      name,
      (message) => {
        guardsProgress = heard(guardsProgress, message);
      },
      { fresh },
    );
    if (mine !== guardsAsked) return;
    guards = settled(guards, now);
    guardsBusy = false;
  }

  async function loadRepeats(name: string, fresh = false) {
    const mine = ++repeatsAsked;
    repeatsBusy = true;
    repeatsProgress = started(t("codehealth-repeats-reading"));
    const kept = await toShowAtOnce(keptRepeats(game.id, name));
    if (mine !== repeatsAsked) return;
    if (kept?.reading.state === "ready" && repeats.state === "reading")
      repeats = {
        state: "ready",
        data: kept.reading.data,
        keptAt: kept,
        again: null,
      };
    const now = await readRepeats(
      game.id,
      name,
      (message) => {
        repeatsProgress = heard(repeatsProgress, message);
      },
      { fresh },
    );
    if (mine !== repeatsAsked) return;
    repeats = settled(repeats, now);
    repeatsBusy = false;
  }

  /**
   * Both readings again; what is on screen stays while they read. `fresh` on the person's press: nothing from memory, and not the
   * answer of a reading that began before it.
   */
  function readAgain(fresh: boolean): Promise<unknown> | void {
    if (!repository || (!fresh && (guardsBusy || repeatsBusy))) return;
    return Promise.all([
      loadGuards(repository, fresh),
      loadRepeats(repository, fresh),
    ]);
  }
  readsAgain(["repositories"], readAgain);

  $effect(() => {
    const name = repository;
    if (!name) return;
    untrack(() => {
      guards = { state: "reading" };
      repeats = { state: "reading" };
      void loadGuards(name);
      void loadRepeats(name);
    });
  });

  function choose(name: string) {
    setFocus({ repository: name });
  }

  /** What waits behind each tab, in words: new copies of a guarded rule, and drifted families. */
  const guardsRead = $derived(
    guards.state === "ready" ? guardsState(guards.data) : null,
  );
  const marks = $derived({
    guards:
      guardsRead?.kind === "read" && guardsRead.data.new.length > 0
        ? t("codehealth-tab-mark-new", { count: guardsRead.data.new.length })
        : null,
    repeats:
      repeats.state === "ready" && repeats.data.drifted > 0
        ? t("codehealth-tab-mark-drifted", { count: repeats.data.drifted })
        : null,
  });
  const tabs = $derived(tabsOf("codehealth", marks));

  /** J and K step through the families listed, one at a time; Shift + D shows drifted families only, or every family again. */
  function stepFamily(by: 1 | -1) {
    const buttons = [
      ...document.querySelectorAll<HTMLButtonElement>("main [data-family]"),
    ];
    if (buttons.length === 0) return;
    const at = buttons.findIndex((button) => button === document.activeElement);
    const next = stepped(at, buttons.length, by);
    buttons[next].focus();
    buttons[next].scrollIntoView({ block: "nearest" });
  }

  offerKeys({
    scope: "codehealth",
    inDialog: false,
    run: {
      "codehealth.next": () => stepFamily(1),
      "codehealth.previous": () => stepFamily(-1),
      "codehealth.drifted": () => {
        driftedOnly = !driftedOnly;
        if (here().focus.tab !== "repeats") goTab("repeats");
      },
    },
  });
</script>

<div class="eyebrow accent">{t("codehealth-kicker")}</div>
<h1>{t("codehealth-title", { game: game.name })}</h1>
<p class="lead">{t("codehealth-lead")}</p>

{#if repositories.length === 0}
  <p class="lead">{t("codemap-no-repositories", { game: game.name })}</p>
{:else if repository}
  <div class="controls">
    {#if repositories.length > 1}
      <div
        class="toggles"
        role="group"
        aria-label={t("codehealth-repository-label")}
      >
        {#each repositories as name (name)}
          <button
            type="button"
            class="toggle"
            aria-pressed={name === repository}
            onclick={() => choose(name)}>{name}</button
          >
        {/each}
      </div>
    {/if}
    <button
      type="button"
      class="action"
      disabled={guardsBusy || repeatsBusy}
      onclick={() => readAgain(true)}
      >{guardsBusy || repeatsBusy
        ? t("codehealth-reading-again")
        : t("codehealth-read-again")}</button
    >
  </div>

  <Tabs {tabs} id="codehealth" label={t("codehealth-tabs-label")}>
    {#snippet children(tab)}
      {#if tab === "repeats"}
        <RepeatsPart
          reading={repeats}
          busy={repeatsBusy}
          progress={repeatsProgress}
          game={game.id}
          {repository}
          bind:driftedOnly
          onretry={() => void loadRepeats(repository, true)}
        />
      {:else}
        <GuardsPart
          reading={guards}
          busy={guardsBusy}
          progress={guardsProgress}
          game={game.id}
          {repository}
          onretry={() => void loadGuards(repository, true)}
        />
      {/if}
    {/snippet}
  </Tabs>
{/if}

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin-block-end: 4px;
  }
</style>
