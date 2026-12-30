<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import ClashMark from "./ClashMark.svelte";
  import {
    clashAnswer,
    kindWords,
    leftOutWords,
    nextWords,
    sideWords,
    withClashes,
  } from "./clashes";
  import { readClashes } from "./desktopClient";
  import type { ClashesAnswer } from "./types";
  import When from "./When.svelte";

  /**
   * Where two sessions' unfinished work would clash once both land (0.237.0; phobos-rimworld's slice cc-s4.2, `docs/coordinator.md`,
   * CC14 to CC21): each place, both sessions, and who changes theirs. Read by itself, as it takes some seconds. The sessions hear of
   * it from the tool kit; this page tells them nothing.
   */
  let { now }: { now: Date } = $props();
  const { quietly, readsAgain } = thisPage();

  type Reading =
    | { state: "reading" }
    | { state: "ready"; answer: ClashesAnswer }
    | { state: "failed"; failure: Failure };

  let reading = $state<Reading>({ state: "reading" });
  let progress = $state(started());
  let request = 0;

  async function load() {
    const mine = ++request;
    if (!quietly()) reading = { state: "reading" };
    progress = started();
    const answer = await readClashes((message) => {
      if (mine === request) progress = heard(progress, message);
    });
    if (mine !== request) return;
    reading = answer;
  }

  onMount(load);
  readsAgain(["everywhere", "sessions"], load);
</script>

{#if reading.state === "reading"}
  <ProgressBar {progress} fallback={t("clashes-reading")} />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else}
  {@const found = reading.answer.repositories}
  <p>
    {clashAnswer(found)
      .map((words) => t(words.key, words.args))
      .join(" ")}
  </p>
  {#each withClashes(found) as one (one.root)}
    <h3>{one.repository}</h3>
    <ul>
      {#each one.clashes as clash, at (at)}
        {@const next = nextWords(clash)}
        {@const more = (clash.files?.length ?? 1) - 1}
        <li>
          <ClashMark kind={clash.kind} />
          <div>
            <div class="small muted">{t(kindWords(clash))}</div>
            <div class="file">
              <strong>{clash.path}</strong>{#if more > 0}{" "}{t(
                  "clashes-more-files",
                  {
                    count: more,
                  },
                )}{/if}
            </div>
            <ul class="sides small">
              {#each clash.sides as side, number (number)}
                {@const said = sideWords(side)}
                <li>
                  {#each said.people as one, i (i)}{#if i > 0}{", "}{/if}{one.name}{#if one.notes.length > 0}<span
                        class="muted"
                        >{" "}({one.notes
                          .map((note) => t(note))
                          .join(", ")})</span
                      >{/if}{:else}{t(
                      "clashes-nobody-known",
                    )}{/each}{#if said.at}<span class="muted"
                      >{", "}{t(said.at.key, said.at.args)}</span
                    >{/if}
                </li>
              {/each}
            </ul>
            <div class="small">
              {next.map((words) => t(words.key, words.args)).join(" ")}
            </div>
            {#if clash.place}
              <details class="small">
                <summary>{t("clashes-where-in-it")}</summary>
                <p>{clash.place}</p>
              </details>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  {/each}
  {#each leftOutWords(found) as words, i (i)}
    <p class="small muted">{t(words.key, words.args)}</p>
  {/each}
  <p class="small muted">
    {t("clashes-how")}
    <When iso={reading.answer.at} {now} />
  </p>
{/if}

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  h3 {
    margin-block: 12px 0;
  }
  ul:not(.sides) > li {
    display: flex;
    gap: 12px;
    align-items: start;
    padding-block: 12px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  li > div {
    min-width: 0;
  }
  .sides {
    margin-block: 4px;
  }
  .sides li {
    padding-inline-start: 12px;
    border-inline-start: 2px solid var(--colour-line);
  }
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  details p {
    font-family: var(--font-mono, monospace);
  }
</style>
