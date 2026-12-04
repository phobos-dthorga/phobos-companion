<script lang="ts">
  import { onMount } from "svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import type { Failure } from "../shell/types";
  import { chooseLanguage, readLanguages } from "./desktopClient";
  import type { Language, LanguageChoice, Languages } from "./desktopClient";
  import { rememberLanguage } from "./opening";
  import { ENGLISH, t, usable } from "./runtime";
  import { writable } from "./words";

  /**
   * The Companion's language, on Settings → Look and keys (0.141.0, `docs/plugin-abilities.md`, slice 8): English, or one a plugin
   * that is on brings. Choosing one loads the window again, since what is drawn stays as it was written. English is named in English
   * whatever the language, so there is always a way back.
   */
  let held = $state<Languages | null>(null);
  let failure = $state<Failure | null>(null);
  let busy = $state(false);
  let copied = $state<{ of: string; done: boolean } | null>(null);

  const every = Object.keys(ENGLISH).length;
  const shown = $derived(
    (held?.languages ?? []).map((language) => ({
      language,
      id: `${language.plugin} ${language.file}`,
      written: writable(language.locale) !== null,
      has: usable(language),
    })),
  );
  const inUse = (language: Language) =>
    held?.chosen?.plugin === language.plugin &&
    held.chosen.file === language.file;
  const inEnglish = $derived(!(held?.languages ?? []).some(inUse));

  async function read() {
    failure = null;
    const answer = await readLanguages();
    if (answer.state === "failed") failure = answer.failure;
    if (answer.state === "ready") held = answer.held;
  }

  async function choose(choice: LanguageChoice) {
    busy = true;
    const answer = await chooseLanguage(choice);
    if (answer.state === "failed") {
      failure = answer.failure;
      busy = false;
      return;
    }
    rememberLanguage(choice !== null);
    window.location.reload();
  }

  /** Copies messages in English, in the form a translation has them in, for whoever goes on with it. */
  async function copy(of: string, keys: string[]) {
    const words = Object.fromEntries(keys.map((key) => [key, ENGLISH[key]]));
    try {
      await navigator.clipboard.writeText(JSON.stringify(words, null, 2));
      copied = { of, done: true };
    } catch {
      copied = { of, done: false };
    }
  }

  onMount(() => void read());
</script>

<section id="settings-language" class="panel" aria-labelledby="language-title">
  <h2 id="language-title">{t("language-title")}</h2>
  <p class="small">{t("language-body")}</p>
  {#if failure}
    <FailurePanel {failure} onretry={read} />
  {/if}
  {#if held}
    <ul>
      <li>
        <div class="row">
          <strong lang="en">English</strong>
          {#if inEnglish}
            <span class="used">{t("language-in-use")}</span>
          {:else}
            <button
              type="button"
              class="action"
              disabled={busy}
              onclick={() => void choose(null)}
              >{t("language-use", { name: "English" })}</button
            >
          {/if}
          <button
            type="button"
            class="action"
            onclick={() => void copy("", Object.keys(ENGLISH))}
            >{t("language-copy-all")}</button
          >
        </div>
        {@render said("")}
      </li>
      {#each shown as { language, id, written, has } (id)}
        <li>
          <div class="row">
            <strong lang={written ? language.locale : undefined}
              >{language.name}</strong
            >
            <span class="muted small"
              >{t("language-from", { plugin: language.plugin_name })}</span
            >
            {#if inUse(language)}
              <span class="used">{t("language-in-use")}</span>
            {:else if written}
              <button
                type="button"
                class="action"
                disabled={busy}
                onclick={() =>
                  void choose({
                    plugin: language.plugin,
                    file: language.file,
                  })}>{t("language-use", { name: language.name })}</button
              >
            {/if}
            {#if has.missing.length + has.refused.length > 0}
              <button
                type="button"
                class="action"
                onclick={() => void copy(id, [...has.missing, ...has.refused])}
                >{t("language-copy-missing")}</button
              >
            {/if}
          </div>
          <p class="small muted">
            {#if !written}
              {t("language-unknown", { locale: language.locale })}
            {:else}
              {t("language-has", {
                used: Object.keys(has.used).length,
                every,
              })}
              {#if has.refused.length > 0}{t("language-refused", {
                  count: has.refused.length,
                })}{/if}
              {#if !language.signed}{t("language-unsigned")}{/if}
            {/if}
          </p>
          {@render said(id)}
        </li>
      {/each}
    </ul>
    {#if held.languages.length === 0}
      <p class="small muted">{t("language-none")}</p>
    {/if}
  {/if}
</section>

{#snippet said(of: string)}
  <div aria-live="polite">
    {#if copied?.of === of}
      <p class="small" role="status">
        {copied.done ? t("copy-done") : t("copy-failed")}
      </p>
    {/if}
  </div>
{/snippet}

<style>
  .panel {
    margin-block: 12px;
  }

  h2 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  .small {
    max-width: 80ch;
  }

  ul {
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding-block: 8px;
    border-block-start: 1px solid var(--colour-line);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
  }

  strong,
  p {
    overflow-wrap: anywhere;
  }

  .used {
    color: var(--colour-success);
  }
</style>
