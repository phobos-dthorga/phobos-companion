<script lang="ts">
  import { t } from "../i18n/runtime";
  import MarkdownDocument from "../markdown/MarkdownDocument.svelte";
  import { parseDocument } from "../markdown/document";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { started } from "../shell/progress";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import { readLastWords } from "./desktopClient";
  import { clock } from "./presentation";
  import type { LastWords } from "./types";

  /**
   * One session's last words (0.238.0; phobos-rimworld's slice cc-s8, the owner's card of 30 Dec 2026: "Yes, on a press, never kept").
   * The one place this program shows a conversation. The words are read on the press and held here alone: pressing again, or leaving
   * the page, lets them go. `data-secret` covers them in a picture of the page and in what is given to an AI service.
   */
  let {
    id,
    who,
    until,
    open = $bindable(false),
  }: { id: string; who: string; until: string; open?: boolean } = $props();
  const { whileShown } = thisPage();

  type Reading =
    | { state: "reading" }
    | { state: "ready"; words: LastWords; at: string; until: string }
    | { state: "failed"; failure: Failure };

  let reading = $state<Reading | null>(null);
  let request = 0;

  async function read() {
    const mine = ++request;
    const asked = until;
    open = true;
    reading = { state: "reading" };
    const answer = await readLastWords(id, asked);
    if (mine === request)
      reading =
        answer.state === "ready"
          ? { ...answer, at: new Date().toISOString(), until: asked }
          : answer;
  }
  function letGo() {
    request += 1;
    open = false;
    reading = null;
  }
  whileShown(() => letGo);
</script>

<button
  type="button"
  class="toggle"
  aria-expanded={open}
  aria-label={t(open ? "story-words-hide-of" : "story-words-of", { who })}
  onclick={() => (open ? letGo() : void read())}
  >{t(open ? "story-words-hide" : "story-words")}</button
>
{#if reading?.state === "reading"}
  <ProgressBar progress={started()} fallback={t("story-words-reading")} />
{:else if reading?.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={read} />
{:else if reading?.state === "ready"}
  {@const { words } = reading}
  {#if words.messages.length === 0}
    <p class="small">{t("story-words-none")}</p>
  {:else}
    <div class="said" data-secret>
      {#each words.messages as message, i (i)}
        <div class="small muted">{clock(message.at, until)}</div>
        <MarkdownDocument blocks={parseDocument(message.text)} top={4} />
      {/each}
    </div>
  {/if}
  {#if !words.finished && words.messages.length > 0}
    <p class="small">{t("story-words-unfinished")}</p>
  {/if}
  {#if reading.until !== until}
    <p class="small">
      {t("story-words-older")}
      <button type="button" class="toggle" onclick={read}
        >{t("story-words-again")}</button
      >
    </p>
  {/if}
  {#if words.cut}<p class="small">{t("story-words-cut")}</p>{/if}
  <p class="small muted">
    {t("story-words-how", { at: clock(reading.at, until) })}
  </p>
{/if}

<style>
  .toggle {
    margin-top: 8px;
  }
  .said {
    max-width: 80ch;
    margin-block: 10px;
    padding-inline-start: 14px;
    border-inline-start: 3px solid var(--colour-accent);
    overflow-wrap: anywhere;
  }
</style>
