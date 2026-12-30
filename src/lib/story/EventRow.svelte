<script lang="ts">
  import { commitRequest } from "../code/presentation";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { timeWords } from "../shell/dates";
  import { thisPage } from "../shell/thisPage.svelte";
  import Mark from "./Mark.svelte";
  import { markOf } from "./marks";
  import type { StoryEvent } from "./types";
  import { MARK_WORDS, eventWords } from "./words";

  /**
   * One thing that happened (0.237.0): when, whose, and what, with a commit's code one press away. The code opens with the entry its
   * repository is under (`game`), whichever game is looked at; one on no list has none, and is words alone (0.240.0).
   */
  let {
    event,
    name,
    game,
  }: { event: StoryEvent; name: string | null; game: string | null } = $props();
  const { here } = thisPage();
  const mark = $derived(markOf(event));
  const said = $derived(eventWords(event));
</script>

<li data-event tabindex="-1">
  <span class="time">{timeWords(event.at)}</span>
  <Mark {mark} />
  <div>
    <div>
      <span class="hidden-words">{t(MARK_WORDS[mark])}:</span>
      {#if event.kind === "commit" && event.repository && game}
        {@const repository = event.repository}
        <button
          type="button"
          class="subject"
          onclick={() =>
            go({
              page: "story",
              game,
              focus: here().focus,
              dialog: {
                kind: "code",
                request: commitRequest(repository, event.hash, event.subject),
              },
            })}>{said.text}</button
        >
      {:else}
        {said.text ?? t(said.words.key, said.words.args)}
      {/if}
    </div>
    <div class="small muted">
      {#if event.kind !== "pc"}<strong>{name ?? t("story-nobodys")}</strong
        >{/if}{#if event.repository}{" · "}{event.repository}{/if}{#each said.more as words, i (i)}{" · "}{t(
          words.key,
          words.args,
        )}{/each}{#if event.kind === "commit"}{#each event.tags as tag (tag)}{" · "}{t(
            "story-tagged",
            { tag },
          )}{/each}{/if}
    </div>
  </div>
</li>

<style>
  li {
    display: grid;
    grid-template-columns: 5.2rem auto minmax(0, 1fr);
    gap: 4px 12px;
    align-items: start;
    padding: 8px 4px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  .time {
    color: var(--colour-text-muted);
    font-variant-numeric: tabular-nums;
  }
  .hidden-words {
    position: absolute;
    clip-path: inset(50%);
  }
  .subject {
    padding: 0;
    font: inherit;
    color: inherit;
    text-align: start;
    text-decoration: underline;
    text-decoration-color: var(--colour-line);
    text-underline-offset: 3px;
    background: none;
    border: 0;
    cursor: pointer;
  }
  .subject:hover {
    text-decoration-color: var(--colour-accent);
  }
  @container story (max-width: 34rem) {
    li {
      grid-template-columns: auto minmax(0, 1fr);
    }
    .time {
      grid-column: 1 / -1;
    }
  }
</style>
