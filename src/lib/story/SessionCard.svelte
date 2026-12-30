<script lang="ts">
  import { t } from "../i18n/runtime";
  import Eye from "../sessions/Eye.svelte";
  import { DOING_WORDS } from "../sessions/words";
  import Mark from "./Mark.svelte";
  import type { Mark as MarkName } from "./marks";
  import { fromTo, workedFor, workedWords } from "./presentation";
  import type { StorySession } from "./types";

  /** One session's night (0.237.0): when, how long it worked, what it did in counts, and what it is doing now. */
  let {
    session,
    near,
    chosen,
    onchoose,
  }: {
    session: StorySession;
    near: string;
    chosen: boolean;
    onchoose: () => void;
  } = $props();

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
      ] as [MarkName, string, number][]
    ).filter(([, , count]) => count > 0),
  );
</script>

<li data-session tabindex="-1" class:chosen>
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
    {t("story-now", { doing: t(DOING_WORDS[session.now?.doing ?? "off"]) })}
  </div>
</li>

<style>
  li[data-session] {
    padding: 12px 14px;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    overflow-wrap: anywhere;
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
