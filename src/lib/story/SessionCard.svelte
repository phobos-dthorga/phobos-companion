<script lang="ts">
  import { t } from "../i18n/runtime";
  import Eye from "../sessions/Eye.svelte";
  import { DOING_WORDS } from "../sessions/words";
  import Mark from "./Mark.svelte";
  import type { Mark as MarkName } from "./marks";
  import LastWords from "./LastWords.svelte";
  import { fromTo, unknownRuns, workedFor, workedWords } from "./presentation";
  import type { Story, StorySession } from "./types";

  /** One session's night (0.237.0): when, how long it worked, what it did in counts, what it is doing now, and its last words on a press. */
  let {
    session,
    story,
    chosen,
    onchoose,
  }: {
    session: StorySession;
    story: Story;
    chosen: boolean;
    onchoose: () => void;
  } = $props();

  let reads = $state(false);
  const near = $derived(story.window.to);
  /** With no word of it now, it is closed only where the ones that run could be read. */
  const doing = $derived(
    session.now?.doing ??
      (session.id && story.waitingKnown !== false ? "off" : "unknown"),
  );
  const when = $derived(fromTo(session, near));
  const worked = $derived(workedFor(session));
  const did = $derived(
    (
      [
        ["landed", "story-did-landed", session.landed],
        ["elsewhere", "story-did-elsewhere", session.elsewhere],
        ["failed", "story-did-open", session.open],
        ["mended", "story-did-mended", session.failed - session.open],
        ["turned", "story-did-turned", session.turned],
        ["passed", "story-did-passed", session.passed],
        ["unknown", "story-did-unknown", unknownRuns(story, session)],
      ] as [MarkName, string, number][]
    ).filter(([, , count]) => count > 0),
  );
</script>

<li data-session tabindex="-1" class:chosen class:wide={reads}>
  <div class="top">
    <strong>{session.name}</strong>
    <button
      type="button"
      class="toggle"
      aria-pressed={chosen}
      aria-label={t("story-only-one", { who: session.name })}
      onclick={onchoose}>{t("story-only")}</button
    >
  </div>
  <div class="small muted">
    {[session.program, session.folder].filter(Boolean).join(" · ")}
  </div>
  <div class="small">
    {t(when.key, when.args)}{#if worked > 0}{" · "}{t(
        workedWords(worked).key,
        workedWords(worked).args,
      )}{/if}
  </div>
  {#if did.length > 0 || session.edits > 0}
    <ul class="did small">
      {#each did as [mark, words, count] (mark)}
        <li><Mark {mark} />{t(words, { count })}</li>
      {/each}
      {#if session.edits > 0}
        <li>{t("story-did-edits", { count: session.edits })}</li>
      {/if}
    </ul>
  {:else}
    <p class="small muted none">{t("story-did-nothing")}</p>
  {/if}
  <div class="small now">
    <Eye doing={session.now?.doing ?? "off"} />
    {t("story-now", { doing: t(DOING_WORDS[doing]) })}
  </div>
  {#if session.id}
    <LastWords
      id={session.id}
      who={session.name}
      until={near}
      bind:open={reads}
    />
  {/if}
</li>

<style>
  li[data-session] {
    padding: 12px 14px;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    overflow-wrap: anywhere;
  }
  /* Words need room: the card takes the whole row while they show. */
  .wide {
    grid-column: 1 / -1;
  }
  .chosen {
    border-color: var(--colour-accent);
    box-shadow: inset 0 0 0 1px var(--colour-accent);
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    align-items: center;
    justify-content: space-between;
  }
  .top strong {
    flex: 1 1 10rem;
  }
  .did {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 14px;
    margin: 6px 0;
    padding: 0;
    list-style: none;
  }
  .did li {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .none {
    margin: 6px 0;
  }
  .now {
    display: flex;
    gap: 10px;
    align-items: center;
  }
</style>
