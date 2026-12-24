<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import Placeholder from "../shell/Placeholder.svelte";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import {
    readLicences,
    readTexts,
    type LicencesReading,
    type TextsReading,
  } from "./desktopClient";
  import { carriedParts } from "./presentation";
  import type { Carried, Library } from "./types";

  /**
   * Built with (0.25.0; every licence text since 0.216.0, after the owner's screen note of 24 Dec 2026: "Where did all the
   * third-party tool mentions go?"). Everything the program carries that others made, each with the licence text it came with. A
   * list that is missing or not whole is said in words, never left blank; the main libraries are built into the program itself.
   */
  let { libraries }: { libraries: Library[] } = $props();

  let reading = $state<LicencesReading>({ state: "reading" });
  let wanted = $state("");
  let open = $state<Carried | null>(null);
  let texts = $state<TextsReading>({ state: "reading" });

  const parts = $derived(
    reading.state === "ready"
      ? carriedParts(reading.licences.components, wanted)
      : [],
  );

  async function load() {
    reading = { state: "reading" };
    reading = await readLicences();
  }

  async function show(at: number, one: Carried) {
    open = one;
    texts = { state: "reading" };
    const answer = await readTexts(at);
    if (open === one) texts = answer;
  }

  onMount(load);
</script>

<section aria-labelledby="about-built-with">
  <h2 id="about-built-with">{t("about-built-with-title")}</h2>
  {#if libraries.length > 0}
    <ul class="libraries">
      {#each libraries as library (library.name)}
        <li>
          <strong>{library.name}</strong>
          <span class="muted">{library.licence}</span>
        </li>
      {/each}
    </ul>
  {:else}
    <p>{t("about-built-with-none")}</p>
  {/if}
</section>

<section aria-labelledby="about-carried">
  <h2 id="about-carried">{t("about-carried-title")}</h2>
  {#if reading.state === "reading"}
    <Placeholder shape="rows" rows={4} />
  {:else if reading.state === "failed"}
    <p>{t("about-carried-missing")}</p>
    <p class="path">{reading.failure.detail}</p>
  {:else if reading.state === "ready"}
    <p>
      {t("about-carried-lead", { count: reading.licences.components.length })}
    </p>
    <p class="path">{reading.licences.page}</p>
    <label class="find">
      <span>{t("about-carried-find")}</span>
      <input type="search" bind:value={wanted} />
    </label>
    {#each parts as part (part.name)}
      <details open={wanted.trim() !== ""}>
        <summary>
          {t("about-carried-part", {
            part: part.name,
            count: part.rows.length,
          })}
        </summary>
        <ul class="carried">
          {#each part.rows as { at, one } (at)}
            <li>
              <button type="button" class="action" onclick={() => show(at, one)}
                >{t("about-carried-one", {
                  name: one.name,
                  version: one.version,
                })}</button
              >
              <span class="muted">{one.licence}</span>
            </li>
          {/each}
        </ul>
      </details>
    {:else}
      <p>{t("about-carried-no-match")}</p>
    {/each}
  {/if}
</section>

{#if open}
  <WindowDialog
    kicker={t("about-licence-kicker")}
    title={t("about-carried-one", { name: open.name, version: open.version })}
    closeLabel={t("about-licence-close")}
    width={1000}
    onclose={() => (open = null)}
  >
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class="texts"
      tabindex="0"
      role="region"
      aria-label={t("about-licence-kicker")}
    >
      {#if open.licence}<p>{open.licence}</p>{/if}
      {#if open.note}<p>{open.note}</p>{/if}
      {#if open.source}<p class="path">{open.source}</p>{/if}
      {#if texts.state === "reading"}
        <Placeholder shape="rows" rows={6} />
      {:else if texts.state === "failed"}
        <p>{t("about-carried-missing")}</p>
        <p class="path">{texts.failure.detail}</p>
      {:else if texts.state === "ready"}
        {#each texts.texts as text, at (at)}
          <pre>{text}</pre>
        {/each}
      {/if}
    </div>
  </WindowDialog>
{/if}

<style>
  section {
    max-width: 90ch;
    margin-top: 20px;
  }

  h2 {
    margin: 0 0 8px;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
  }

  .path,
  pre {
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-size: var(--type-small);
    overflow-wrap: anywhere;
    user-select: text;
  }

  .libraries,
  .carried {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
    gap: 6px 16px;
  }

  .carried {
    grid-template-columns: 1fr;
    margin-bottom: 12px;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    overflow-wrap: anywhere;
  }

  .find {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 12px 0;
  }

  .find input {
    min-height: 44px;
    min-width: min(100%, 280px);
  }

  summary {
    display: flex;
    align-items: center;
    min-height: 44px;
    font-weight: 600;
    cursor: pointer;
  }

  summary::before {
    content: "▸";
    margin-inline-end: 8px;
  }

  details[open] > summary::before {
    content: "▾";
  }

  .texts {
    padding: 12px 16px;
    overflow-y: auto;
  }

  pre {
    margin: 12px 0 0;
    padding-top: 12px;
    border-top: 1px solid var(--colour-line);
    white-space: pre-wrap;
  }
</style>
