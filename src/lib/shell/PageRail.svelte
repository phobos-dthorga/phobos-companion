<script lang="ts">
  import { untrack } from "svelte";
  import { hiddenPages } from "../navigation/hidden.svelte";
  import { pageServes, type GameKind } from "../home/kinds";
  import { t } from "../i18n/runtime";
  import type { PageName } from "../navigation/place";
  import { keyWords } from "../shortcuts/keys";
  import { keyFor } from "../shortcuts/state.svelte";
  import type { OwnPage } from "../plugins/types";
  import { PLUGIN_GROUP, railGroups, roleVariable } from "./pageGroups";

  /**
   * The pages, down the window's left side (0.66.0; the owner's choice of 23 Nov 2026, in place of the bar across the top that
   * wrapped onto several lines): grouped as before into what you play with, the code behind it and the tools' own pages, each with
   * its key beside it and, only when something there waits on you, how many.
   */
  let {
    page,
    kind,
    noGame = false,
    counts,
    marks = {},
    own = [],
    shown = null,
    onchoose,
    onown,
  }: {
    page: PageName;
    kind: GameKind | undefined;
    /** The list was read and holds no game (0.243.0): the pages about games are one line that opens on a press. */
    noGame?: boolean;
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

  /** Each group with its colour (0.126.0) and the pages that are on: one list, `pageGroups.ts`. A group with none is left out. */
  const groups = $derived(railGroups(hiddenPages(), noGame));

  /** Whether the folded group is open: on a press, or since a page in it was opened by its key or a link. */
  let unfolded = $state(false);
  const folded = $derived(
    groups.find((group) => group.shape === "folded")?.pages ?? [],
  );
  $effect(() => {
    if (folded.includes(page)) untrack(() => (unfolded = true));
  });
  /** What waits on the pages out of sight, so folding hides no number. */
  const waitingInside = $derived(
    folded.reduce((sum, one) => sum + (counts[one] ?? 0), 0),
  );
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

<nav class="rail" aria-label={t("pages-label")}>
  {#each groups as group (`${group.id} ${group.shape}`)}
    {@const alone = group.shape === "alone"}
    <div
      class="group"
      role={alone ? undefined : "group"}
      aria-labelledby={alone ? undefined : `pages-${group.id}`}
      style:--group-hue={roleVariable(group.hue)}
    >
      {#if group.shape === "folded"}
        <button
          type="button"
          class="page fold"
          aria-expanded={unfolded}
          aria-current={!unfolded && folded.includes(page) ? "page" : undefined}
          onclick={() => (unfolded = !unfolded)}
        >
          <span class="turn" class:open={unfolded} aria-hidden="true">▸</span>
          <span class="group-name" id={`pages-${group.id}`}
            >{t(group.words)}</span
          >
          <span class="words small"
            >{t("pages-folded", { count: group.pages.length })}</span
          >
          {#if waitingInside > 0 && !unfolded}<span
              class="count"
              aria-hidden="true">{waitingInside}</span
            ><span class="unseen"
              >{t("pages-waiting-label", { count: waitingInside })}</span
            >{/if}
        </button>
      {:else if !alone}
        <span class="group-name" id={`pages-${group.id}`}
          ><span class="sq" aria-hidden="true"></span>{t(group.words)}</span
        >
      {/if}
      {#if group.shape !== "folded" || unfolded}
        {#each group.pages as next (next)}
          {@render row(next)}
        {/each}
      {/if}
    </div>
  {/each}
  {#if own.length > 0}
    <div
      class="group"
      role="group"
      aria-labelledby="pages-plugins"
      style:--group-hue={roleVariable(PLUGIN_GROUP.hue)}
    >
      <span class="group-name" id="pages-plugins"
        ><span class="sq" aria-hidden="true"></span>{t(
          PLUGIN_GROUP.words,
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
</nav>

<style>
  .rail {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .group {
    display: flex;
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
    align-items: center;
    gap: 8px;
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

  /* The pages about games as one line (0.243.0): the group's name, how many pages it holds, and which way it is. */
  .fold .group-name {
    padding: 0;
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
    flex: 1;
    min-width: 0;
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
