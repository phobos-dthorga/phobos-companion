<script lang="ts">
  import { tick, untrack } from "svelte";
  import { hiddenPages } from "../navigation/hidden.svelte";
  import { pageServes, type GameKind } from "../home/kinds";
  import { t } from "../i18n/runtime";
  import type { PageName } from "../navigation/place";
  import { keyWords } from "../shortcuts/keys";
  import { keyFor } from "../shortcuts/state.svelte";
  import type { OwnPage } from "../plugins/types";
  import {
    FOOT_PAGES,
    OWN_HUE,
    PLUGIN_HUE,
    TOOL_PAGES,
    TOP_PAGES,
    pagesOf,
    roleVariable,
    shownSides,
    sideShown,
    unserved,
  } from "./pageGroups";
  import { listShows, sideAsked, turnTo, turnToPage } from "./pageList.svelte";

  /**
   * The pages, down the window's left side (0.66.0; the owner's choice of 23 Nov 2026, in place of the bar across the top that
   * wrapped onto several lines), each with its key beside it and, only when something there waits on you, how many. Since 0.253.0 one
   * side is shown at a time, the agent sessions, the games or the code, with Home, Search and the program's own pages always in view.
   */
  let {
    page,
    kind,
    noGame = false,
    surfaces = null,
    counts,
    marks = {},
    own = [],
    shown = null,
    onchoose,
    onown,
  }: {
    page: PageName;
    kind: GameKind | undefined;
    /** The list was read and holds no game: the list never starts on the games' side. */
    noGame?: boolean;
    /** What the chosen game's tools have, or null while that is not known (0.253.0): pages they have nothing for are left out. */
    surfaces?: readonly string[] | null;
    counts: Partial<Record<PageName, number>>;
    /** Pages marked without a number (0.67.0), each with the words for why, as a message key. */
    marks?: Partial<Record<PageName, string>>;
    /** The pages plugins bring (0.135.0), and which of them is open. */
    own?: (OwnPage & { plugin: string; from: string })[];
    shown?: { plugin: string; show: string } | null;
    onchoose: (page: PageName) => void;
    onown?: (plugin: string, show: string) => void;
  } = $props();

  /** Each page's name, as a message key. */
  const PAGE_WORDS: Record<PageName, string> = {
    home: "page-home",
    mods: "page-mods",
    modlist: "page-modlist",
    publish: "page-publish",
    tests: "page-tests",
    logs: "page-logs",
    memory: "page-memory",
    performance: "page-performance",
    gamefiles: "page-gamefiles",
    saves: "page-saves",
    plans: "page-plans",
    works: "page-works",
    explorer: "page-explorer",
    atlas: "page-atlas",
    changes: "page-changes",
    timeline: "page-timeline",
    codemap: "page-codemap",
    makeup: "page-makeup",
    codehealth: "page-codehealth",
    texts: "page-texts",
    search: "page-search",
    reports: "page-reports",
    chat: "page-chat",
    settings: "page-settings",
    safecopies: "page-safecopies",
    drivespace: "page-drivespace",
    decisions: "page-decisions",
    picks: "page-picks",
    designs: "page-designs",
    sessions: "page-sessions",
    story: "page-story",
    about: "page-about",
    guide: "page-guide",
    plugin: "page-plugin",
  };

  /** Why a page is marked, as a message key (written out, so the catalogue check finds each). */
  const MARK_WORDS: Record<string, string> = {
    "pages-mark-newer": "pages-mark-newer",
  };

  /** What is left out for everyone (plugins that are off, Chat until it is on), and what this game's tools have nothing for. */
  const hidden = $derived([
    ...hiddenPages(),
    ...unserved(surfaces).filter((one) => one !== page),
  ]);
  const sides = $derived(shownSides(hidden));
  const every = $derived(listShows() === "all");
  /** The side drawn, turned to the open page's own whenever another page is opened. */
  const shownNow = $derived(sideShown(sides, sideAsked(), noGame));
  const drawn = $derived(
    every ? sides : sides.filter((side) => side.id === shownNow),
  );
  $effect(() => {
    const opened = page;
    untrack(() => turnToPage(opened));
  });

  const sideKey = $derived(keyWords(keyFor("page-list.next-side") ?? ""));

  const only = (pages: readonly PageName[]) =>
    pages.filter((one) => !hidden.includes(one));
  const sum = (pages: readonly PageName[]) =>
    pages.reduce((total, one) => total + (counts[one] ?? 0), 0);

  /** Whether the tools are open: on a press, or since one of them was opened by its key or a link. */
  let unfolded = $state(false);
  const tools = $derived(only(TOOL_PAGES));
  $effect(() => {
    if (tools.includes(page)) untrack(() => (unfolded = true));
  });

  /** How far down the window the list starts: under the top bar until that scrolls away, so the foot is never below the edge. */
  let list = $state<HTMLElement>();
  let above = $state(0);
  function fit(): void {
    above = Math.max(0, Math.round(list?.getBoundingClientRect().top ?? 0));
  }
  $effect(() => {
    fit();
    // The top bar may wrap and the activity strip come and go: then the row the list stands in changes, or the whole window's page does.
    if (!list || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(fit);
    for (const box of [list.parentElement, list.closest(".shell")])
      if (box) watch.observe(box);
    return () => watch.disconnect();
  });

  /** The open page's line is brought into the part that scrolls, by moving that part alone, never the window. */
  let middle = $state<HTMLElement>();
  $effect(() => {
    void page;
    void tick().then(() => {
      const line = middle?.querySelector('[aria-current="page"]');
      if (!middle || !line) return;
      const [seen, at] = [middle, line].map((one) =>
        one.getBoundingClientRect(),
      );
      if (at.bottom > seen.bottom) middle.scrollTop += at.bottom - seen.bottom;
      else if (at.top < seen.top) middle.scrollTop -= seen.top - at.top;
    });
  });
</script>

{#snippet row(next: PageName)}
  {@const key = keyFor(`page.${next}`)}
  {@const count = counts[next]}
  {@const mark = count ? undefined : marks[next]}
  <button
    type="button"
    class="page"
    class:elsewhere={!pageServes(kind, next)}
    aria-current={page === next ? "page" : undefined}
    aria-describedby={count || mark ? `pages-waiting-${next}` : undefined}
    onclick={() => onchoose(next)}
  >
    <span class="here" aria-hidden="true">◆</span><span
      class="dot"
      aria-hidden="true"
    ></span>
    <span class="words">{t(PAGE_WORDS[next])}</span>
    {#if count}<span class="count" aria-hidden="true">{count}</span
      >{:else if mark}<span class="count" aria-hidden="true">◆</span>{/if}
    {#if key}<kbd aria-hidden="true">{keyWords(key)}</kbd>{/if}
  </button>
  <!-- The count, read out as the page's description: its name stays the page's own, whatever waits (0.66.0). -->
  {#if count}<span class="unseen" id={`pages-waiting-${next}`}
      >{t("pages-waiting-label", { count })}</span
    >{:else if mark}<span class="unseen" id={`pages-waiting-${next}`}
      >{t(MARK_WORDS[mark] ?? "pages-mark-newer")}</span
    >{/if}
{/snippet}

{#snippet waits(count: number)}
  {#if count > 0}<span class="count" aria-hidden="true">{count}</span><span
      class="unseen">{t("pages-waiting-label", { count })}</span
    >{/if}
{/snippet}

<svelte:window onscroll={fit} onresize={fit} />

<nav
  class="rail"
  aria-label={t("pages-label")}
  bind:this={list}
  style:--above={`${above}px`}
>
  <div class="group" style:--group-hue={roleVariable(OWN_HUE)}>
    {#each only(TOP_PAGES) as next (next)}{@render row(next)}{/each}
  </div>
  {#if !every && sides.length > 1}
    <!-- One of three sides at a time (0.253.0). What waits on a side out of sight is counted on its button, so nothing is hidden. -->
    <div class="sides" role="group" aria-label={t("pages-sides-label")}>
      {#each sides as side (side.id)}
        <button
          type="button"
          class="side"
          style:--group-hue={roleVariable(side.hue)}
          aria-pressed={side.id === shownNow}
          title={t("pages-side-title", { key: sideKey })}
          onclick={() => turnTo(side.id)}
        >
          <span class="side-words">{t(side.words)}</span>
          {#if side.id !== shownNow}{@render waits(sum(pagesOf(side)))}{/if}
        </button>
      {/each}
    </div>
  {/if}
  <div class="middle" bind:this={middle}>
    {#each drawn as side (side.id)}
      <div
        class="side-pages"
        role="group"
        aria-label={t(side.words)}
        style:--group-hue={roleVariable(side.hue)}
      >
        {#if every}<span class="side-name"
            ><span class="sq" aria-hidden="true"></span>{t(side.words)}</span
          >{/if}
        {#each side.groups as group (group.id)}
          <div class="group" role="group" aria-labelledby={`pages-${group.id}`}>
            <span class="group-name" id={`pages-${group.id}`}
              >{t(group.words)}</span
            >
            {#each group.pages as next (next)}{@render row(next)}{/each}
          </div>
        {/each}
      </div>
    {/each}
    {#if own.length > 0}
      <div
        class="group"
        role="group"
        aria-labelledby="pages-plugins"
        style:--group-hue={roleVariable(PLUGIN_HUE)}
      >
        <span class="group-name" id="pages-plugins"
          ><span class="sq" aria-hidden="true"></span>{t(
            "pages-group-plugins",
          )}</span
        >
        {#each own as next (`${next.plugin} ${next.name}`)}
          <button
            type="button"
            class="page"
            title={t("plugin-page-from", { plugin: next.from })}
            aria-current={shown?.plugin === next.plugin &&
            shown.show === next.name
              ? "page"
              : undefined}
            onclick={() => onown?.(next.plugin, next.name)}
          >
            <span class="here" aria-hidden="true">◆</span><span
              class="dot"
              aria-hidden="true"
            ></span>
            <span class="words">{next.title}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>
  <div class="group foot" style:--group-hue={roleVariable(OWN_HUE)}>
    {#each only(FOOT_PAGES) as next (next)}{@render row(next)}{/each}
    {#if tools.length > 0}
      <button
        type="button"
        class="page fold"
        aria-expanded={unfolded}
        aria-current={!unfolded && tools.includes(page) ? "page" : undefined}
        onclick={() => (unfolded = !unfolded)}
      >
        <span class="turn" class:open={unfolded} aria-hidden="true">▸</span>
        <span class="words">{t("pages-group-tools")}</span>
        {#if !unfolded}{@render waits(sum(tools))}{/if}
      </button>
      {#if unfolded}<div class="tools">
          {#each tools as next (next)}{@render row(next)}{/each}
        </div>{/if}
    {/if}
  </div>
</nav>

<style>
  /* It stays in view however far down a page is read, so turning to another never loses the place (0.253.0). Only its middle scrolls,
     between what is always there, so a page reached by the keyboard is never behind the foot; in a very low window the whole list does.
     The padding keeps a focus ring from being cut. */
  .rail {
    position: sticky;
    top: 0;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-height: calc(100vh - var(--above, 0px));
    padding: 4px;
    margin: -4px;
    overflow-y: auto;
  }

  .middle {
    display: flex;
    flex: 0 1 auto;
    flex-direction: column;
    gap: 14px;
    min-height: 8rem;
    padding: 4px;
    margin: -4px;
    overflow-y: auto;
  }

  .group {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 1px;
  }

  /* Each group's colour (0.126.0, the colour round): a small square by its name at every amount; from Bold, a soft wash. */
  :global(:root[data-colour="bold"]) .group {
    padding: 4px;
    background: color-mix(in srgb, var(--group-hue) 8%, transparent);
    border-radius: 6px;
  }

  .sq {
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-inline-end: 8px;
    border-radius: 2px;
    background: var(--group-hue);
  }

  .group-name {
    padding: 0 10px 4px;
    font-size: var(--type-caption);
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--colour-text-muted);
  }

  /* 40 px, below the 44 px rule for a control: the owner's choice of 23 Nov 2026, so all of the pages show without scrolling in a
     window about 940 px high (AGENTS.md says so beside the rule). */
  .page {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 8px;
    min-height: 40px;
    padding: 2px 10px;
    font: inherit;
    text-align: start;
    color: var(--colour-text-muted);
    background: transparent;
    border: 1px solid transparent;
    border-radius: 4px;
    cursor: pointer;
  }

  .side-pages {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 10px;
  }

  .side-name {
    padding-inline: 10px;
    font-weight: 600;
    color: var(--colour-text);
  }

  /* The program's own pages, two beside each other, at the foot of the list while its side scrolls above them. */
  .foot {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 4fr);
    padding-block: 8px 0;
    border-block-start: 1px solid var(--colour-line);
  }

  .foot > .page {
    gap: 2px 4px;
    padding-inline: 4px;
  }

  .tools {
    grid-column: 1 / -1;
  }

  .tools .page {
    width: 100%;
  }

  /* The three sides: 44 px, since they are pressed most; the one shown is filled, underlined in its colour and said as pressed. */
  .sides {
    display: flex;
    flex: none;
    gap: 4px;
  }

  .side {
    flex: 1 1 auto;
    min-height: 44px;
    padding: 2px 6px;
    font: inherit;
    color: var(--colour-text-muted);
    background: transparent;
    border: 1px solid var(--colour-line);
    border-block-end: 3px solid var(--group-hue);
    border-radius: 4px;
    cursor: pointer;
  }

  .side:hover {
    color: var(--colour-text);
    background: var(--colour-surface-raised);
  }

  .side[aria-pressed="true"] {
    font-weight: 600;
    color: var(--colour-text);
    background: var(--colour-surface-soft);
    border-color: var(--group-hue);
  }

  .turn {
    flex: none;
    width: 12px;
    font-size: 1.375rem;
    line-height: 1;
    text-align: center;
    color: var(--group-hue);
  }

  .turn.open {
    transform: rotate(90deg);
  }

  .page:hover {
    color: var(--colour-text);
    background: var(--colour-surface-raised);
  }

  /* The open page: its group's colour as a stripe down its edge (0.126.0); from Medium, a shade of it under the name. */
  .page[aria-current="page"] {
    font-weight: 600;
    color: var(--colour-text);
    background: var(--colour-surface-soft);
    border-color: var(--colour-line);
    box-shadow: inset 4px 0 0 var(--group-hue);
  }

  :global(:root:is([data-colour="medium"], [data-colour="bold"]))
    .page[aria-current="page"] {
    background: color-mix(
      in srgb,
      var(--group-hue) 14%,
      var(--colour-surface-raised)
    );
    border-color: var(--group-hue);
  }

  /* A page with nothing for the entry looked at (a set of tools has no saves or log, 0.24.0): a dashed edge, and the page says why
     when opened. */
  .page.elsewhere {
    border-style: dashed;
    border-color: var(--colour-line);
  }

  .here {
    flex: none;
    width: 12px;
    font-size: var(--type-caption);
    color: var(--colour-accent);
    visibility: hidden;
  }

  .page[aria-current="page"] .here {
    visibility: visible;
    color: var(--group-hue);
  }

  /* From Medium, every other page carries a dot of its group's colour where the open page has its ◆. */
  .dot {
    display: none;
    flex: none;
    width: 8px;
    height: 8px;
    margin-inline: 2px;
    border-radius: 50%;
    background: var(--group-hue);
  }

  :global(:root:is([data-colour="medium"], [data-colour="bold"]))
    .page:not([aria-current="page"])
    .here {
    display: none;
  }

  :global(:root:is([data-colour="medium"], [data-colour="bold"]))
    .page:not([aria-current="page"])
    .dot {
    display: inline-block;
  }

  .words {
    /* Never narrower than its longest word: on a Linux desktop with wide letters the key goes under it, and the word stays whole. */
    flex: 1;
    min-width: min-content;
    overflow-wrap: break-word;
  }

  /* Read out, never drawn: the count is drawn beside the page's name. */
  .unseen {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .count {
    padding: 0 7px;
    font-size: var(--type-caption);
    font-weight: 400;
    font-variant-numeric: tabular-nums;
    color: var(--colour-accent);
    border: 1px solid var(--colour-accent);
    border-radius: 999px;
  }

  /* What waits on you: filled from Medium, solid at Bold (0.126.0). */
  :global(:root[data-colour="medium"]) .count {
    background: var(--shade-accent);
  }

  :global(:root[data-colour="bold"]) .count {
    font-weight: 600;
    color: var(--colour-canvas);
    background: var(--colour-accent);
  }

  kbd {
    min-width: 22px;
    margin-inline-start: auto;
    padding: 0 5px;
    font-family: inherit;
    font-size: var(--type-caption);
    font-weight: 400;
    text-align: center;
    color: var(--colour-text-muted);
    border: 1px solid var(--colour-line);
    border-radius: 3px;
    white-space: nowrap;
  }

  @container window (max-width: 44rem) {
    .rail {
      position: static;
      max-height: none;
    }

    .middle {
      min-height: 0;
      overflow: visible;
    }

    .group {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
    }

    .group-name {
      padding: 0 6px 0 4px;
    }
  }
</style>
