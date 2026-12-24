<script lang="ts">
  import { t } from "../i18n/runtime";
  import FilterBox from "../shell/FilterBox.svelte";
  import Pager from "../shell/Pager.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { formatWhen } from "../shell/dates";
  import { pageOf } from "../shell/paging";
  import { heard, started } from "../shell/progress";
  import { thisPage } from "../shell/thisPage.svelte";
  import ChangedValues from "./ChangedValues.svelte";
  import { putBack, readBetween, type Read } from "./desktopClient";
  import { namesOf, shownChanges, stampTime } from "./play";
  import type { Between, Change, Changes, PutBack } from "./types";

  /**
   * What changed in the mods' settings, and when (0.220.0), from the safe copies; what differs between two days; and one file put
   * back as it was, on a press and a yes naming the mod, the file and both dates. The tools refuse that while the game runs, or
   * when the file changed after the question, and keep the file it replaces.
   */
  let {
    game,
    changes,
    onchanged,
  }: { game: string; changes: Changes; onchanged: () => void } = $props();

  const { keepWhile, locked } = thisPage();
  const PER_PAGE = 10;
  /** The two files that hold the settings of many mods at once say so in the question. */
  const SHARED = "ModSettings.xml";

  let words = $state("");
  let page = $state(1);
  let first = $state("");
  let second = $state("");
  let compared = $state<Read<Between> | null>(null);
  let comparing = $state(false);
  let progress = $state(started());
  let asked = $state<{ change: Change; preview: PutBack } | null>(null);
  let busy = $state("");
  let said = $state<{ text: string; refused: boolean } | null>(null);

  const matching = $derived(shownChanges(changes.changes, words));
  const paged = $derived(pageOf(matching, page, PER_PAGE));

  keepWhile(() => busy !== "");

  function idOf(change: Change): string {
    return `${change.at ?? "now"}/${change.file}`;
  }

  function when(change: Change): string {
    const time = stampTime(change.at);
    return time ? formatWhen(time) : t("play-change-since");
  }

  function refusal(answer: { state: string; reason?: string }): string {
    return answer.reason ?? t("play-put-back-none");
  }

  async function ask(change: Change) {
    said = null;
    asked = null;
    busy = idOf(change);
    const answer = await putBack(game, change.file, change.from, null);
    busy = "";
    if (answer.state === "failed")
      said = {
        text: t("play-put-back-refused", { reason: answer.failure.detail }),
        refused: true,
      };
    else if (answer.state !== "ready")
      said = {
        text: t("play-put-back-refused", { reason: refusal(answer) }),
        refused: true,
      };
    else asked = { change, preview: answer.data };
  }

  async function yes(chosen: { change: Change; preview: PutBack }) {
    asked = null;
    busy = idOf(chosen.change);
    const answer = await putBack(
      game,
      chosen.change.file,
      chosen.change.from,
      chosen.preview.current,
    );
    busy = "";
    if (answer.state === "ready" && answer.data.applied) {
      said = {
        text: t("play-put-back-done", { file: chosen.change.file }),
        refused: false,
      };
      onchanged();
    } else {
      said = {
        text: t("play-put-back-refused", {
          reason:
            answer.state === "failed"
              ? answer.failure.detail
              : refusal(answer as { state: string; reason?: string }),
        }),
        refused: true,
      };
    }
  }

  async function compare() {
    comparing = true;
    progress = started(t("play-comparing"));
    const answer = await readBetween(game, first, second, (m) => {
      progress = heard(progress, m);
    });
    comparing = false;
    compared =
      answer.state === "failed"
        ? { state: "refused", reason: answer.failure.detail }
        : answer;
  }
</script>

<p class="muted small">{t("play-changes-limits")}</p>
{#if said}
  <p class:refused={said.refused} role="status">{said.text}</p>
{/if}

<details class="between">
  <summary>{t("play-between")}</summary>
  <form
    class="buttons"
    onsubmit={(event) => {
      event.preventDefault();
      if (first) void compare();
    }}
  >
    <label
      >{t("play-between-first")}
      <input type="date" bind:value={first} required /></label
    >
    <label
      >{t("play-between-second")}
      <input type="date" bind:value={second} min={first} /></label
    >
    <button type="submit" class="action" disabled={comparing || !first}
      >{t("play-between-go")}</button
    >
  </form>
  {#if comparing}
    <ProgressBar {progress} fallback={t("play-comparing")} />
  {:else if compared?.state === "refused"}
    <p class="refused" role="status">{compared.reason}</p>
  {:else if compared?.state === "ready"}
    {@const found = compared.data}
    <p role="status">{t("play-between-found", { count: found.mods.length })}</p>
    {#if found.unknown.length}
      <p class="muted small">
        {t("play-between-unknown", { count: found.unknown.length })}
      </p>
    {/if}
    {#each found.mods as mod (mod.file + mod.key)}
      <ChangedValues {mod} gone={mod.gone} />
    {/each}
  {/if}
</details>

{#if changes.changes.length === 0}
  <p>{t("play-changes-none")}</p>
{:else}
  <FilterBox
    bind:value={words}
    label={t("play-changes-filter")}
    shown={matching.length}
    total={changes.changes.length}
  />
  <ol class="changes" aria-label={t("play-part-changes")}>
    {#each paged.items as change (idOf(change))}
      <li>
        <h3>{when(change)}</h3>
        {#each change.mods as mod (mod.key)}
          <ChangedValues {mod} gone={change.gone} />
        {/each}
        <button
          type="button"
          class="action"
          disabled={busy !== "" || locked()}
          aria-label={t("play-put-back-of", {
            file: change.file,
            when: when(change),
          })}
          onclick={() => ask(change)}
          >{busy === idOf(change)
            ? t("play-put-back-looking")
            : t("play-put-back")}</button
        >
        {#if asked && asked.change === change}
          {@const waiting = asked}
          <div
            class="confirm"
            role="group"
            aria-label={t("play-put-back-label")}
          >
            {#if waiting.preview.same}
              <p>{t("play-put-back-same", { file: change.file })}</p>
            {:else}
              <p>
                {t("play-put-back-confirm", {
                  names: namesOf(waiting.preview.mods),
                  file: change.file,
                  when: when(change),
                  written: formatWhen(change.written),
                })}
              </p>
              {#if change.file === SHARED}
                <p>{t("play-put-back-shared")}</p>
              {/if}
              {#each waiting.preview.mods as mod (mod.key)}
                <ChangedValues {mod} />
              {/each}
              {#if waiting.preview.whyNot}
                <p class="refused">
                  {t("play-put-back-not-now", {
                    reason: waiting.preview.whyNot,
                  })}
                </p>
              {/if}
            {/if}
            <div class="buttons">
              {#if !waiting.preview.same && !waiting.preview.whyNot}
                <button
                  type="button"
                  class="action"
                  onclick={() => yes(waiting)}>{t("play-put-back-yes")}</button
                >
              {/if}
              <button
                type="button"
                class="action"
                onclick={() => (asked = null)}>{t("play-cancel")}</button
              >
            </div>
          </div>
        {/if}
      </li>
    {/each}
  </ol>
  <Pager
    page={paged.page}
    pages={paged.pages}
    first={paged.first}
    last={paged.last}
    total={paged.total}
    label={t("play-part-changes")}
    onchange={(next) => (page = next)}
  />
{/if}

<style>
  .between {
    margin: 10px 0 14px;
  }

  .between form {
    align-items: end;
    margin: 8px 0;
  }

  .between label {
    display: grid;
    gap: 4px;
  }

  .changes {
    list-style: none;
    margin: 10px 0;
    padding: 0;
  }

  .changes > li {
    padding: 10px 0 12px;
    border-bottom: 1px solid var(--colour-line);
  }

  .changes .action {
    margin-top: 8px;
  }

  h3 {
    margin: 0;
  }

  .confirm {
    margin: 10px 0 0;
    padding: 10px 14px;
    border-inline-start: 3px solid var(--colour-accent);
    background: var(--colour-surface-raised);
    overflow-wrap: anywhere;
  }

  .refused {
    color: var(--colour-risk);
  }
</style>
