<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { readSessionWay } from "../notes/desktopClient";
  import type { SessionWay } from "../notes/notes";
  import { thisPage } from "../shell/thisPage.svelte";
  import { openAsker } from "./desktopClient";
  import { SHOWN } from "./nextWork";
  import type { Notice } from "./notices";
  import When from "./When.svelte";

  /**
   * Questions left in sessions' last words (0.251.0; phobos-rimworld's slice cc-s30; `docs/what-next.md`, CC91 to CC95): each with that one
   * sentence, a way to the session that asked, and Not now. The newest come first. The sentence is part of a conversation, so it is under
   * `data-secret`: pictures of the page, and what an AI is given of it, leave it out.
   */
  let {
    questions,
    now,
    busy,
    onaway,
  }: {
    questions: readonly Notice[];
    now: Date;
    busy: boolean;
    onaway: (keys: string[]) => unknown;
  } = $props();
  const { locked } = thisPage();

  let all = $state(false);
  let way = $state<SessionWay | null>(null);
  let opening = $state("");
  let said = $state<{ key: string; words: string; refused: boolean } | null>(
    null,
  );
  const shown = $derived(all ? questions : questions.slice(0, SHOWN));
  const editor = $derived(way && "editor" in way ? way.editor : null);
  onMount(async () => {
    const answer = await readSessionWay();
    if (answer.state === "ready") way = answer.way;
  });

  async function open(one: Notice) {
    if (opening) return;
    opening = one.key;
    const answer = await openAsker(one.key);
    opening = "";
    said =
      answer.state === "ready"
        ? {
            key: one.key,
            words: t("next-asked-opened", { editor: answer.answer.editor }),
            refused: false,
          }
        : {
            key: one.key,
            words: t("next-asked-not-opened", { why: answer.failure.detail }),
            refused: true,
          };
  }
</script>

<h3 class="head">{t("next-asked", { count: questions.length })}</h3>
<p class="small muted">{t("next-asked-how")}</p>
<ul>
  {#each shown as one (one.key)}
    <li>
      <h4>{one.name}</h4>
      <p data-secret>{one.facts.question}</p>
      <p class="small muted"><When iso={one.at} {now} /></p>
      <div class="buttons">
        {#if way?.state === "ready"}
          <button
            type="button"
            class="action"
            aria-label={t("next-asked-open-one", {
              name: one.name,
              editor: editor ?? "",
            })}
            disabled={opening !== "" || locked()}
            onclick={() => void open(one)}
            >{t("next-asked-open", { editor: editor ?? "" })}</button
          >
        {/if}
        <button
          type="button"
          class="action"
          aria-label={t("notice-not-now-one", { name: one.name })}
          disabled={busy || locked()}
          onclick={() => onaway([one.key])}>{t("notice-not-now")}</button
        >
      </div>
      <p class="small" class:refused={said?.refused} role="status">
        {said?.key === one.key ? said.words : ""}
      </p>
    </li>
  {/each}
</ul>
<div class="buttons">
  {#if questions.length > shown.length}
    <button type="button" class="action" onclick={() => (all = true)}
      >{t("next-others", { count: questions.length - shown.length })}</button
    >
  {/if}
  {#if questions.length > 1}
    <button
      type="button"
      class="action"
      disabled={busy || locked()}
      onclick={() => onaway(questions.map((one) => one.key))}
      >{t("next-asked-none-now", { count: questions.length })}</button
    >
  {/if}
</div>

<style>
  .head {
    margin: 16px 0 2px;
  }
  ul {
    margin: 10px 0 12px;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    gap: 6px;
    padding-block: 12px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  li h4,
  li p {
    margin: 0;
  }
  li p:empty {
    display: none;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .refused {
    color: var(--colour-risk);
  }
</style>
