<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import Pager from "../shell/Pager.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { formatIsoDate } from "../shell/dates";
  import { pageOf } from "../shell/paging";
  import { matchesFilter } from "../shell/filter";
  import { readOne, showHidden, type Read } from "./desktopClient";
  import PlayValue from "./PlayValue.svelte";
  import type { Saved, Value } from "./types";

  /**
   * One mod's saved settings (0.220.0): each value, with its label and default where the mod's own code could be read. A value that
   * looks like a key or a password is hidden until pressed; what the press shows is kept only while the mod is open.
   */
  let { game, which }: { game: string; which: string } = $props();

  const PER_PAGE = 25;

  type Reading = { state: "reading" } | Read<{ files: Saved[] }>;
  let reading = $state<Reading>({ state: "reading" });
  let words = $state("");
  let pages = $state<Record<string, number>>({});
  let shown = $state<Record<string, string>>({});
  let refused = $state("");
  const label = $props.id();

  let request = 0;
  async function load(of: string) {
    const mine = ++request;
    const answer = await readOne(game, of);
    if (mine !== request) return;
    shown = {};
    reading =
      answer.state === "failed"
        ? { state: "refused", reason: answer.failure.detail }
        : answer;
  }

  $effect(() => {
    const of = which;
    untrack(() => {
      reading = { state: "reading" };
      pages = {};
      words = "";
      refused = "";
      void load(of);
    });
  });

  export function again(): Promise<void> {
    return load(which);
  }

  const files = $derived(reading.state === "ready" ? reading.data.files : []);
  const many = $derived(
    files.reduce((sum, f) => sum + (f.values?.length ?? 0), 0) > PER_PAGE,
  );

  function matching(values: Value[]): Value[] {
    return values.filter((v) => matchesFilter([v.key, v.label], words));
  }

  function nameOf(value: { key: string; label: string | null }): string {
    return value.label ?? value.key;
  }

  async function show(file: Saved, value: Value) {
    refused = "";
    const answer = await showHidden(game, file.key, value.key);
    if (answer.state === "failed") refused = answer.failure.detail;
    else shown = { ...shown, [`${file.key}/${value.key}`]: answer.value };
  }

  function hide(at: string) {
    shown = Object.fromEntries(
      Object.entries(shown).filter(([one]) => one !== at),
    );
  }
</script>

{#if reading.state === "reading"}
  <Placeholder shape="rows" rows={3} />
{:else if reading.state === "refused"}
  <p class="refused" role="status">{reading.reason}</p>
{:else if files.length === 0}
  <p>{t("play-none-saved")}</p>
{:else}
  {#if many}
    <label class="small" for={label}>{t("play-values-filter")}</label>
    <input id={label} type="search" bind:value={words} />
  {/if}
  <p class="refused small" role="status">{refused}</p>
  {#each files as file (file.key)}
    {@const values = matching(file.values ?? [])}
    {@const page = pageOf(values, pages[file.key] ?? 1, PER_PAGE)}
    <div class="file">
      <p class="muted small">
        {t(file.within ? "play-file-within" : "play-file", {
          file: file.file,
          day: formatIsoDate(file.saved),
        })}
      </p>
      {#if file.problem}
        <p class="refused">{file.problem}</p>
      {:else if (file.values?.length ?? 0) === 0}
        <p>{t("play-all-default")}</p>
      {:else}
        <dl class="values">
          {#each page.items as value (value.key)}
            {@const at = `${file.key}/${value.key}`}
            <div>
              <dt>
                {nameOf(value)}
                {#if value.label}<code class="muted small">{value.key}</code
                  >{/if}
              </dt>
              <dd>
                {#if value.hidden && at in shown}
                  <PlayValue text={shown[at]} name={nameOf(value)} secret />
                  <button
                    type="button"
                    class="action small"
                    aria-label={t("play-hide-of", { name: nameOf(value) })}
                    onclick={() => hide(at)}>{t("play-hide")}</button
                  >
                {:else if value.hidden}
                  <span class="muted">{t("play-hidden")}</span>
                  <button
                    type="button"
                    class="action small"
                    aria-label={t("play-show-of", { name: nameOf(value) })}
                    onclick={() => show(file, value)}>{t("play-show")}</button
                  >
                {:else}
                  <PlayValue text={value.value} name={nameOf(value)} />
                {/if}
                {#if value.default !== null}
                  <span class="muted small"
                    >{t("play-default", { value: value.default })}</span
                  >
                {/if}
              </dd>
            </div>
          {/each}
        </dl>
        <Pager
          page={page.page}
          pages={page.pages}
          first={page.first}
          last={page.last}
          total={page.total}
          plain
          label={t("play-values-pages", { name: file.label })}
          onchange={(next) => (pages = { ...pages, [file.key]: next })}
        />
      {/if}
      {#if file.atDefault?.length}
        <details>
          <summary
            >{t("play-at-default", { count: file.atDefault.length })}</summary
          >
          <dl class="values">
            {#each file.atDefault as one (one.key)}
              <div>
                <dt>{nameOf(one)}</dt>
                <dd><code>{one.default}</code></dd>
              </div>
            {/each}
          </dl>
        </details>
      {/if}
    </div>
  {/each}
{/if}

<style>
  .file + .file {
    margin-top: 14px;
  }

  .values {
    margin: 6px 0;
  }

  .values > div {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: 4px 14px;
    padding: 5px 0;
    border-bottom: 1px solid var(--colour-line);
  }

  dt,
  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }

  dt code {
    display: block;
  }

  .refused {
    color: var(--colour-risk);
  }

  @media (max-width: 700px) {
    .values > div {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
