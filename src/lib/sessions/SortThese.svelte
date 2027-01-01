<script lang="ts">
  import { onMount } from "svelte";
  import AskAi from "../ai/AskAi.svelte";
  import { ai, loadAi } from "../ai/state.svelte";
  import type { AiAnswer, AiPrepared } from "../ai/types";
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";
  import { checkSort, plainSort, prepareSort, useSort } from "./desktopClient";
  import type { NextWork, SortCheck } from "./nextWork";
  import When from "./When.svelte";
  import WhoseWord from "./WhoseWord.svelte";

  /**
   * Sort these for me (0.252.0; phobos-rimworld's slice cc-s28, the owner's card of 1 Jan 2027: "All of it"; CC74, CC75, CC105). An AI is
   * asked only on a press, and only after everything it would be sent was shown. **Its answer changes nothing by itself**: plain code holds
   * it to the lists and says each fault in a line, and the person uses it or not. What can run side by side is never its word.
   */
  let {
    sorting,
    many,
    now,
    busy,
    onchanged,
  }: {
    sorting: NextWork["sorting"];
    /** There are two slices or more that could be joined. */
    many: boolean;
    now: Date;
    busy: boolean;
    onchanged: (words: string) => unknown;
  } = $props();
  const { locked } = thisPage();
  onMount(() => void loadAi());

  let given = $state.raw<{ text: string; by: string } | null>(null);
  let checked = $state.raw<SortCheck | null>(null);
  let failed = $state("");
  let working = $state(false);
  /** Goes up once an answer was used, so the question is a button again. */
  let round = $state(0);
  const held = $derived(busy || working || locked());

  async function check(answer: AiAnswer, prepared: AiPrepared) {
    given = { text: answer.text, by: prepared.service };
    checked = null;
    failed = "";
    const got = await checkSort(answer.text);
    if (got.state === "ready") checked = got.answer;
    else failed = got.failure.detail;
  }

  async function use() {
    if (!given || working) return;
    working = true;
    const got = await useSort(given.text, given.by);
    working = false;
    if (got.state !== "ready") failed = got.failure.detail;
    else if (!got.answer.ok) checked = got.answer;
    else {
      const by = given.by;
      leave();
      await onchanged(t("next-sort-used", { who: by }));
    }
  }

  function leave() {
    given = checked = null;
    failed = "";
    round++;
  }

  async function plain() {
    if (working) return;
    working = true;
    const got = await plainSort();
    working = false;
    if (got.state !== "ready") failed = got.failure.detail;
    else await onchanged(t("next-sort-plain-told"));
  }
</script>

<div class="sort">
  {#if sorting}
    <p class="small">
      <WhoseWord by={sorting.by} />
      {t("next-sorted-by", { who: sorting.by })}
      <When iso={sorting.at} {now} />
    </p>
    <div>
      <button type="button" class="action" disabled={held} onclick={plain}
        >{t("next-sort-plain")}</button
      >
    </div>
  {/if}
  {#if ai.status?.ready && many}
    {#key round}
      <AskAi
        key="next-sort"
        button={t("next-sort")}
        folded
        prepare={() => prepareSort(checked !== null && !checked.ok)}
        onanswer={(answer, prepared) => {
          void check(answer, prepared);
          return "";
        }}
      />
    {/key}
  {:else if ai.status && !ai.status.ready && many}
    <p class="small muted">{t("next-sort-no-ai")}</p>
  {/if}
  {#if checked}
    <section class="checked" aria-labelledby="next-sort-title">
      <h3 id="next-sort-title">
        {t(checked.ok ? "next-sort-holds" : "next-sort-faults")}
      </h3>
      {#if checked.ok}
        <ul>
          {#each checked.groups as group, i (i)}
            <li>
              <p><strong>{group.name}</strong></p>
              {#if group.why}<p class="small">{group.why}</p>{/if}
              <p class="small muted">
                {group.slices.map((one) => one.name).join("; ")}
              </p>
            </li>
          {/each}
        </ul>
        <p class="small muted">{t("next-sort-rest")}</p>
      {:else}
        <ul class="faults">
          {#each checked.problems as problem (problem)}<li>{problem}</li>{/each}
        </ul>
        <p class="small" id="next-sort-again">{t("next-sort-again")}</p>
      {/if}
      <div class="buttons">
        <button
          type="button"
          class="action"
          disabled={held || !checked.ok}
          aria-describedby={checked.ok ? undefined : "next-sort-again"}
          onclick={use}>{t("next-sort-use")}</button
        >
        <button type="button" class="action" disabled={held} onclick={leave}
          >{t("next-sort-leave")}</button
        >
      </div>
    </section>
  {/if}
  {#if failed}<p class="small refused" role="status">
      {t("next-sort-failed", { why: failed })}
    </p>{/if}
</div>

<style>
  .sort {
    display: grid;
    gap: 8px;
    margin-block: 8px;
  }
  .sort p,
  .sort h3 {
    margin: 0;
  }
  .checked {
    display: grid;
    gap: 10px;
    padding: 14px 16px;
    border: 1px solid var(--colour-line);
    border-radius: 6px;
    overflow-wrap: anywhere;
  }
  ul {
    display: grid;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .faults {
    gap: 4px;
    padding-inline-start: 20px;
    color: var(--colour-risk);
    list-style: disc;
  }
  .refused {
    color: var(--colour-risk);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
