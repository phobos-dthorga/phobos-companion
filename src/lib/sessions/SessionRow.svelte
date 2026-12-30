<script lang="ts">
  import { t } from "../i18n/runtime";
  import Eye from "./Eye.svelte";
  import { DOING_WORDS, moreWords } from "./words";
  import type { Session } from "./types";
  import When from "./When.svelte";

  /** One agent session (0.236.0): what it is doing, since when, and what it holds on the claims board, one press away. */
  let { session, now }: { session: Session; now: Date } = $props();
  const more = $derived(moreWords(session));
</script>

<li class:call={session.doing === "you"} data-session tabindex="-1">
  <Eye doing={session.doing} />
  <div>
    <strong>{session.name}</strong>
    <div class="small">
      {t(DOING_WORDS[session.doing])}{#if more}<span class="muted"
          >: {more}</span
        >{/if}
    </div>
    <div class="small muted">
      {[session.program, session.folder]
        .filter(Boolean)
        .join(" · ")}{#if session.since}{" · "}{t("sessions-since")}{" "}<When
          iso={session.since}
          {now}
        />{/if}
    </div>
    {#if session.holds.length > 0}
      <details class="small">
        <summary>{t("sessions-holds", { count: session.holds.length })}</summary
        >
        <ul>
          {#each session.holds as what (what)}<li>{what}</li>{/each}
        </ul>
      </details>
    {/if}
  </div>
</li>

<style>
  li[data-session] {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 4px 14px;
    align-items: start;
    padding: 10px 12px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  .call {
    background-image: linear-gradient(var(--tint-accent), var(--tint-accent));
    border-inline-start: 3px solid var(--colour-accent);
  }
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  ul {
    margin: 0 0 6px;
    padding-inline-start: 18px;
  }
</style>
