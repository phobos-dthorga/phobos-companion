<script lang="ts">
  import { onMount, untrack } from "svelte";
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import { started } from "../shell/progress";
  import {
    fromAddress,
    fromEverything,
    fromLookUp,
    KINDS,
    rank,
    type Candidate,
    type Kind,
  } from "./goto";
  import { Gathered, SOURCE_KIND } from "./gather.svelte";
  import type { PageName, Place } from "./place";
  import { isSmile, playOn } from "../play/play.svelte";
  import PlayPart from "../play/PlayPart.svelte";

  /**
   * Go to anything (docs/cross-links.md, N2): one search over pages, changelog versions and entries, methods, classes and Defs,
   * test rows, timeline versions, settings and reports, for the game shown; or a pasted address. A result opens its place. Since
   * 0.160.0 its top row, Everything about "…", opens the Search page with the same words; what it searches is gathered in
   * `gather.svelte.ts`, shared with that page.
   */
  let {
    game,
    from = "home",
    onclose,
    onchoose,
  }: {
    game: GameHome | null;
    /** The page shown behind it, where a search started from here begins. */
    from?: PageName;
    onclose: () => void;
    onchoose: (where: Place) => void;
  } = $props();

  let query = $state("");
  const gathered = untrack(() => new Gathered(game));
  let input: HTMLInputElement;

  const KIND_KEYS: Record<Kind, string> = {
    everything: "goto-kind-everything",
    address: "goto-kind-address",
    page: "goto-kind-page",
    action: "goto-kind-action",
    lookup: "goto-kind-lookup",
    guide: "goto-kind-guide",
    mod: "goto-kind-mod",
    commit: "goto-kind-commit",
    code: "goto-kind-code",
    version: "goto-kind-version",
    entry: "goto-kind-entry",
    test: "goto-kind-test",
    fact: "goto-kind-fact",
    setting: "goto-kind-setting",
    report: "goto-kind-report",
    watch: "goto-kind-watch",
    recording: "goto-kind-recording",
  };

  const reading = $derived(gathered.reading);
  const searchingCode = $derived(gathered.searchingCode);
  const failed = $derived(
    gathered.failed.map((k) => t(KIND_KEYS[SOURCE_KIND[k]])),
  );
  const candidates = $derived<Candidate[]>([
    ...fromEverything(game?.id ?? null, query, from, (words) =>
      t("goto-everything", { words }),
    ),
    ...fromAddress(query, t("goto-open-address")),
    ...fromLookUp(game?.id ?? null, query, (name) =>
      t("goto-look-up", { name }),
    ),
    ...gathered.candidates,
  ]);
  const results = $derived(rank(candidates, query));
  const groups = $derived(
    KINDS.map((kind) => ({
      kind,
      items: results.filter((r) => r.kind === kind),
    })).filter((g) => g.items.length > 0),
  );

  onMount(() => {
    input.focus();
    gathered.start();
    return () => gathered.stop();
  });

  /** The dragon is greeted (0.256.0, `docs/delights.md`): a greeting, so it searches no code and goes nowhere. */
  const greeted = $derived(playOn() && isSmile(query));

  // Code is searched as you type, a moment after the last key, in every repository of the game.
  $effect(() => {
    const text = greeted ? "" : query;
    untrack(() => gathered.searchCode(text));
  });

  function choose(candidate: Candidate) {
    onchoose(candidate.place);
  }

  function keydown(event: KeyboardEvent) {
    if (event.key === "Enter" && results.length > 0) {
      event.preventDefault();
      if (greeted) return;
      // Enter still jumps to the best thing found; Everything about "…" only when nothing else was.
      choose(results.find((r) => r.kind !== "everything") ?? results[0]);
    }
  }
</script>

<WindowDialog
  kicker={t("goto-kicker")}
  title={t("goto-title")}
  closeLabel={t("goto-close")}
  width={900}
  {onclose}
>
  <div class="body">
    <label for="goto-query">{t("goto-search-label")}</label>
    <input
      id="goto-query"
      type="search"
      bind:this={input}
      bind:value={query}
      onkeydown={keydown}
      spellcheck="false"
      autocomplete="off"
    />
    <p class="muted small">{t("goto-hint")}</p>
    {#if greeted}
      <PlayPart part={() => import("../play/Smile.svelte")} given={{}} />
    {/if}
    {#if reading || searchingCode}
      <ProgressBar
        progress={started()}
        fallback={searchingCode
          ? t("goto-searching-code")
          : t("goto-gathering")}
      />
    {/if}
    {#if failed.length > 0}
      <p class="muted small">
        {t("goto-failed", { sources: failed.join(", ") })}
      </p>
    {/if}
    {#if query.trim() && groups.length === 0 && !reading && !searchingCode}
      <p class="muted">{t("goto-none", { query: query.trim() })}</p>
    {/if}
    {#each groups as group (group.kind)}
      <section aria-label={t(KIND_KEYS[group.kind])}>
        <h3>{t(KIND_KEYS[group.kind])}</h3>
        <ul>
          {#each group.items as item, index (`${group.kind}-${index}`)}
            <li>
              <button type="button" class="result" onclick={() => choose(item)}>
                <span class="label">{item.label}</span>
                {#if item.detail}<span class="muted small">{item.detail}</span
                  >{/if}
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
</WindowDialog>

<style>
  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-inline-end: 6px;
  }

  label {
    font-size: var(--type-small);
  }

  input {
    min-height: var(--control-min);
    padding-inline: 10px;
    font: inherit;
    font-size: var(--type-lead);
    color: var(--colour-text);
    background: var(--colour-canvas);
    border: 2px solid var(--colour-accent);
    border-radius: 4px;
  }

  h3 {
    margin: 10px 0 4px;
    font-size: var(--type-caption);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--colour-text-muted);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .result {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 12px;
    width: 100%;
    min-height: var(--control-min);
    padding: 6px 10px;
    font: inherit;
    color: var(--colour-text);
    text-align: start;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  .label {
    font-weight: 600;
  }
</style>
