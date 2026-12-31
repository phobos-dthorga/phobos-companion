<script lang="ts" module>
  import { readTestCode, readTestLists } from "../tests/desktopClient";
  import type { CodePlace } from "../tests/links";
  import type { TestList } from "../tests/types";

  /**
   * What was read, kept while the window is open: a picture re-centres often, and the test list changes only when the owner
   * judges a row or the game notes one. Reading the Tests page again does not refresh this; a restart does.
   */
  const placesRead = new Map<string, Promise<CodePlace[]>>();
  const listsRead = new Map<string, Promise<TestList[]>>();

  /**
   * The panel beside the page takes what a page read, but a page never takes the panel's (0.246.0): that one may still wait behind
   * the page.
   */
  function kept<T>(
    read: Map<string, Promise<T>>,
    key: string,
    panel: boolean,
    ask: () => Promise<T>,
  ): Promise<T> {
    const own = panel && !read.has(key) ? `${key} (panel)` : key;
    if (!read.has(own)) read.set(own, ask());
    return read.get(own)!;
  }

  const placesOf = (game: string, repository: string, panel: boolean) =>
    kept(placesRead, `${game}/${repository}`, panel, () =>
      readTestCode(game, repository, false, panel).then((answer) =>
        answer.state === "ready" ? answer.code.places : [],
      ),
    );

  const listsOf = (game: string, panel: boolean) =>
    kept(listsRead, game, panel, () =>
      readTestLists(game, false, panel).then((read) =>
        read.state === "ready" ? read.lists : [],
      ),
    );
</script>

<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { rowOf, rowsWatching } from "../tests/links";

  /**
   * The in-game test rows a thing's code notes (cross-links L3): the rows whose seen-in-play keys it, or one of its members, writes.
   * Shown only in a repository that keeps a test list, and only when a row watches the thing; each opens on the Tests page.
   */
  let {
    game,
    repository,
    node,
    name,
    panel = false,
  }: {
    game: string;
    repository: string;
    node: string;
    name: string;
    /** In the panel beside the page, whose questions wait behind the page's own. */
    panel?: boolean;
  } = $props();

  let places = $state<CodePlace[]>([]);
  let lists = $state<TestList[]>([]);

  onMount(async () => {
    places = await placesOf(game, repository, panel);
    if (rowsWatching(places, node).length > 0)
      lists = await listsOf(game, panel);
  });

  // A thing put in the middle later may be watched when the first was not.
  $effect(() => {
    if (rows.length > 0 && lists.length === 0)
      void listsOf(game, panel).then((found) => (lists = found));
  });

  const rows = $derived(rowsWatching(places, node));

  function open(row: string) {
    go({ page: "tests", game, focus: { repository, row }, dialog: null });
  }
</script>

{#if rows.length > 0}
  <section
    class="panel watching"
    aria-label={t("connections-rows-title", { name })}
  >
    <h4>{t("connections-rows-title", { name })}</h4>
    <p class="muted small">{t("connections-rows-why")}</p>
    <div class="rows">
      {#each rows as row (row)}
        {@const found = rowOf(lists, repository, row)}
        <button type="button" class="action" onclick={() => open(row)}>
          {found
            ? t("connections-row", { row, title: found.title })
            : t("connections-row-number", { row })}
        </button>
      {/each}
    </div>
  </section>
{/if}

<style>
  .watching {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .watching h4,
  .watching p {
    margin: 0;
  }

  .watching h4 {
    font-size: var(--type-small);
    font-weight: 600;
  }

  .rows {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .rows .action {
    text-align: start;
  }
</style>
