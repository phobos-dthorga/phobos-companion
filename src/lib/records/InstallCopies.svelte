<script lang="ts">
  import { onMount } from "svelte";
  import { LOCALE, t } from "../i18n/runtime";
  import { formatWhen } from "../shell/dates";
  import { every } from "../shell/every";
  import Panel from "../shell/Panel.svelte";
  import { formatSize } from "../shell/sizes";
  import { thisPage } from "../shell/thisPage.svelte";
  import {
    chooseFolding,
    readInstallCopies,
    readPaidOriginals,
    thinInstallCopies,
  } from "./desktopClient";
  import { agreed, goingOf, madeAt } from "./installCopies";
  import type { InstallCopies, InstallCopy, PaidOriginals } from "./types";

  const { whileShown, keepWhile } = thisPage();

  /**
   * The copies made before each install (0.249.0; the owner's cards of 1 Jan 2027), on Settings, Backups and space: how many there
   * are and the room they take; whether their repeated files are kept once by itself, off at first; thinning, which shows what would go
   * and waits for its number to be typed; and whether the paid pictures the installer leaves out are on GitHub.
   */
  const LOOK_MS = 60_000;

  let copies = $state<InstallCopies | null>(null);
  let unread = $state<string | null>(null);
  let originals = $state<PaidOriginals | null>(null);
  let originalsUnread = $state<string | null>(null);
  let asking = $state(false);
  let typed = $state("");
  let busy = $state(false);
  let told = $state<{ ok: boolean; words: string } | null>(null);

  const size = (bytes: number) => formatSize(bytes, LOCALE);
  const list = $derived(copies?.list ?? null);
  const going = $derived(list ? goingOf(list.copies, list.going) : []);

  async function load() {
    const answer = await readInstallCopies();
    if (answer.state === "ready") {
      // A list that changed is a new question: what was typed agreed to the old one.
      if (copies && answer.copies.list.plan !== copies.list.plan) stop();
      copies = answer.copies;
      unread = null;
    } else {
      unread = answer.failure.detail;
    }
  }

  async function lookForOriginals() {
    const answer = await readPaidOriginals();
    if (answer.state === "ready") originals = answer.originals;
    else originalsUnread = answer.failure.detail;
  }

  function stop() {
    asking = false;
    typed = "";
  }

  async function choose(on: boolean) {
    busy = true;
    told = null;
    const answer = await chooseFolding(on);
    busy = false;
    if (answer.state !== "ready") {
      told = {
        ok: false,
        words: t("install-copies-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    if (copies) copies = { ...copies, folds: answer.on };
    told = {
      ok: true,
      words: answer.on
        ? t("install-copies-kept-on")
        : t("install-copies-kept-off"),
    };
  }

  async function thin() {
    if (!list?.plan || !agreed(typed, going.length)) return;
    busy = true;
    told = null;
    const answer = await thinInstallCopies(list.plan, going.length);
    busy = false;
    stop();
    if (answer.state !== "done") {
      told = {
        ok: false,
        words: t("install-copies-failed", { reason: answer.failure.detail }),
      };
    } else if (!answer.result.ok || !answer.result.done) {
      told = {
        ok: false,
        words: t("install-copies-failed", {
          reason: answer.result.refusal ?? "",
        }),
      };
    } else {
      const { deleted, freed, left } = answer.result.done;
      const words = t("install-copies-done", {
        count: deleted.length,
        size: size(freed),
      });
      told = {
        ok: left.length === 0,
        words: left.length
          ? `${words} ${t("install-copies-left", {
              count: left.length,
              reason: left[0]?.why ?? "",
            })}`
          : words,
      };
    }
    await load();
  }

  onMount(() => {
    void load();
    void lookForOriginals();
  });

  // A fold under way in the background shows here as it gets on.
  whileShown(() =>
    every(LOOK_MS, async () => {
      if (!busy) await load();
    }),
  );

  // A thinning under way.
  keepWhile(() => busy);
</script>

{#snippet rows(shown: InstallCopy[])}
  <ul class="copies">
    {#each shown as copy (copy.name)}
      <li class="small">
        {t("install-copies-row", {
          when: formatWhen(madeAt(copy.name)),
          size: size(copy.bytes),
          form: copy.form,
          kept: copy.kept ?? "none",
        })}
      </li>
    {/each}
  </ul>
{/snippet}

<Panel
  id="settings-install-copies"
  title={t("install-copies-title")}
  lead={t("install-copies-body")}
>
  {#if unread}
    <p class="told refused" role="status">
      {t("install-copies-unread", { reason: unread })}
    </p>
  {:else if !copies || !list}
    <p class="muted" role="status">{t("install-copies-reading")}</p>
  {:else if list.copies.length === 0}
    <p>{t("install-copies-none")}</p>
  {:else}
    <p>
      {t("install-copies-total", {
        count: list.copies.length,
        size: size(list.bytes),
      })}
    </p>
    <p class="small where">
      {t("install-copies-folder", { path: list.folder })}
    </p>
    <details>
      <summary>{t("install-copies-show")}</summary>
      {@render rows(list.copies)}
    </details>

    <h3 id="install-copies-once">{t("install-copies-once-title")}</h3>
    <p class="small">{t("install-copies-once-body")}</p>
    <div class="toggles" role="group" aria-labelledby="install-copies-once">
      <button
        type="button"
        class="toggle"
        aria-pressed={copies.folds}
        disabled={busy}
        onclick={() => void choose(true)}>{t("install-copies-on")}</button
      >
      <button
        type="button"
        class="toggle"
        aria-pressed={!copies.folds}
        disabled={busy}
        onclick={() => void choose(false)}>{t("install-copies-off")}</button
      >
    </div>
    {#if copies.folds}
      <p class="small">
        {t("install-copies-plain", { count: list.plain })}
      </p>
    {/if}

    <h3>{t("install-copies-thin-title")}</h3>
    <p class="small">
      {t("install-copies-rule", { newest: list.newest, days: list.days })}
    </p>
    {#if going.length === 0}
      <p>{t("install-copies-nothing")}</p>
    {:else if !asking}
      <p>
        {t("install-copies-would", {
          count: going.length,
          size: size(list.frees),
        })}
      </p>
      <button
        type="button"
        class="action"
        disabled={busy}
        onclick={() => (asking = true)}>{t("install-copies-thin")}</button
      >
    {:else}
      <div class="asking">
        <p>
          <strong
            >{t("install-copies-sure", {
              count: going.length,
              size: size(list.frees),
              stay: list.copies.length - going.length,
            })}</strong
          >
        </p>
        {@render rows(going)}
        <label for="install-copies-typed"
          >{t("install-copies-type", { count: going.length })}</label
        >
        <input
          id="install-copies-typed"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          bind:value={typed}
          disabled={busy}
        />
        <div class="buttons">
          <button type="button" class="action" disabled={busy} onclick={stop}
            >{t("install-copies-keep")}</button
          >
          <button
            type="button"
            class="action"
            disabled={busy || !agreed(typed, going.length)}
            onclick={() => void thin()}
            >{busy
              ? t("install-copies-deleting")
              : t("install-copies-delete", { count: going.length })}</button
          >
        </div>
      </div>
    {/if}
  {/if}
  <div aria-live="polite">
    {#if told}
      <p class={told.ok ? "told" : "told refused"} role="status">
        {told.words}
      </p>
    {/if}
  </div>

  {#if originalsUnread}
    <h3>{t("originals-title")}</h3>
    <p class="small">{t("originals-unread", { reason: originalsUnread })}</p>
  {:else if originals && originals.originals > 0}
    <h3>{t("originals-title")}</h3>
    <p class="small">{t("originals-body")}</p>
    {#if originals.missing.length === 0}
      <p>{t("originals-all", { count: originals.originals })}</p>
    {:else}
      <p>
        <strong
          >{t("originals-missing", {
            count: originals.missing.length,
            all: originals.originals,
          })}</strong
        >
      </p>
      <ul class="copies">
        {#each originals.missing as file (file.path)}
          <li class="small where">{file.path} ({size(file.bytes)})</li>
        {/each}
      </ul>
    {/if}
  {/if}
</Panel>

<style>
  h3 {
    margin-block: 16px 4px;
    font-size: 1.0625rem;
  }

  .where {
    overflow-wrap: anywhere;
  }

  summary {
    min-height: 44px;
    align-content: center;
    cursor: pointer;
  }

  .copies {
    max-height: 320px;
    overflow-y: auto;
  }

  .toggles,
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
  }

  .asking {
    padding-inline-start: 12px;
    border-inline-start: 3px solid var(--colour-risk);
  }

  input {
    display: block;
    min-height: 44px;
    width: 8rem;
    padding-inline: 10px;
    color: var(--colour-text);
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    margin-block: 6px 12px;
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
</style>
