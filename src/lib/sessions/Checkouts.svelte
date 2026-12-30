<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import { readCheckouts } from "./desktopClient";
  import FileScale from "./FileScale.svelte";
  import { filesBy, speaks } from "./presentation";
  import type { Checkout } from "./types";

  /**
   * Whose each unfinished file is, in every repository on the games list, or where sessions work with no list (0.236.0, 0.240.0; SC39 to SC42, SC53): a scale for each changed file,
   * in words beside it, and the files themselves one press away. Read by itself, as it takes some seconds.
   */
  const { quietly, readsAgain } = thisPage();

  type Reading =
    | { state: "reading" }
    | { state: "ready"; checkouts: Checkout[] }
    | { state: "failed"; failure: Failure };
  /** More scales than this say nothing more; the words give the whole count. */
  const MOST_SCALES = 60;
  const KINDS = ["one", "nobody", "two"] as const;
  const KIND_WORDS: Record<(typeof KINDS)[number], string> = {
    one: "sessions-files-one",
    nobody: "sessions-files-nobody",
    two: "sessions-files-two",
  };
  const KEY_WORDS: Record<(typeof KINDS)[number], string> = {
    one: "sessions-key-one",
    nobody: "sessions-key-nobody",
    two: "sessions-key-two",
  };

  let reading = $state<Reading>({ state: "reading" });
  let progress = $state(started());
  let request = 0;

  async function load() {
    const mine = ++request;
    if (!quietly()) reading = { state: "reading" };
    progress = started();
    const answer = await readCheckouts((message) => {
      if (mine === request) progress = heard(progress, message);
    });
    if (mine !== request) return;
    reading =
      answer.state === "ready"
        ? { state: "ready", checkouts: answer.answer }
        : answer;
  }

  onMount(load);
  readsAgain(["everywhere", "sessions"], load);
  const speaking = $derived(
    reading.state === "ready" ? reading.checkouts.filter(speaks) : [],
  );
</script>

{#if reading.state === "reading"}
  <ProgressBar {progress} fallback={t("sessions-checkouts-reading")} />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else if speaking.length === 0}
  <p>
    {reading.checkouts.length === 0
      ? t("sessions-checkouts-none")
      : t("sessions-checkouts-clean", { count: reading.checkouts.length })}
  </p>
{:else}
  <ul class="all">
    {#each speaking as one (one.root)}
      {@const by = filesBy(one)}
      {@const files = one.files ?? []}
      <li class="checkout">
        <div>
          <strong>{one.repository}</strong>
          {#if speaking.some((other) => other !== one && other.repository === one.repository)}
            <span class="small muted">{one.root}</span>
          {/if}
          {#if one.main}
            <span class="small muted"
              >{one.behind
                ? t("sessions-behind", { count: one.behind })
                : t("sessions-level")}{#if one.ahead}{" · "}{t(
                  "sessions-ahead",
                  { count: one.ahead },
                )}{/if}</span
            >
          {/if}
        </div>
        {#if one.refusal}
          <p class="small">{one.refusal}</p>
        {:else if files.length > 0}
          <div class="scales" aria-hidden="true">
            {#each files.slice(0, MOST_SCALES) as file (file.path)}
              <FileScale whose={file.whose} />
            {/each}
          </div>
          <details>
            <summary class="small"
              >{KINDS.filter((kind) => by[kind] > 0)
                .map((kind) => t(KIND_WORDS[kind], { count: by[kind] }))
                .join(" ")}</summary
            >
            <ul class="files small">
              {#each files as file (file.path)}
                <li>
                  <FileScale whose={file.whose} />
                  <span
                    >{file.path}{#if file.who.length > 0}<span class="muted"
                        >{" · "}{file.who.join(", ")}</span
                      >{/if}</span
                  >
                </li>
              {/each}
            </ul>
          </details>
        {/if}
      </li>
    {/each}
  </ul>
  {#if reading.checkouts.length > speaking.length}
    <p class="small muted">
      {t("sessions-checkouts-quiet", {
        count: reading.checkouts.length - speaking.length,
      })}
    </p>
  {/if}
  <div class="key small muted">
    {#each KINDS as kind (kind)}
      <span><FileScale whose={kind} />{t(KEY_WORDS[kind])}</span>
    {/each}
  </div>
{/if}

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .all {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr));
    gap: 0 24px;
    align-items: start;
  }
  .checkout {
    padding-block: 12px;
    border-top: 1px solid var(--colour-line);
  }
  .scales {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
    margin-block: 6px;
  }
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  .files li {
    display: flex;
    gap: 8px;
    align-items: center;
    padding-block: 3px;
    overflow-wrap: anywhere;
  }
  .files {
    max-height: 22rem;
    overflow: auto;
  }
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 18px;
    margin-top: 10px;
  }
  .key span {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }
</style>
