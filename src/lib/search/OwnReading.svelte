<script lang="ts">
  import { untrack } from "svelte";
  import OpenInEditor from "../editors/OpenInEditor.svelte";
  import { t } from "../i18n/runtime";
  import MarkdownDocument from "../markdown/MarkdownDocument.svelte";
  import { parseDocument } from "../markdown/document";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { formatWhen } from "../shell/dates";
  import { thisPage } from "../shell/thisPage.svelte";
  import { openOwn } from "./desktopClient";
  import { further, isPrivate, ownEditor, START, whereWords } from "./own";
  import type { Asked, Opened, OpenedPart } from "./types";

  /**
   * One match in the person's own records, read on the Search page with what stands before and after it (0.253.0): a section of a record
   * among its neighbours, or a message in its conversation. It comes from the index, so the file is never opened. **Nothing of a
   * note or a conversation is held once the page is left**: it is read again on coming back. `data-secret` covers both in a picture of
   * the page and in what an AI is given of it.
   */
  let {
    source,
    unit,
    spot,
    game,
    onback,
    onspot,
  }: {
    source: string;
    unit: string;
    spot: number;
    game: string | null;
    onback: () => void;
    /** The panel holds all it may: it goes on from another entry. */
    onspot: (spot: number) => void;
  } = $props();

  const { inFront } = thisPage();

  let reading = $state<Asked<{ data: Opened }> | null>(null);
  let shown = $state({ ...START });
  let asked = 0;
  let heading = $state<HTMLElement | null>(null);

  const secret = $derived(isPrivate(source) || undefined);
  const opened = $derived(
    reading?.state === "ready" ? reading.value.data : null,
  );
  const where = $derived(opened?.found ? whereWords(opened.target) : null);

  async function read(quiet = false) {
    const mine = ++asked;
    if (!quiet) reading = { state: "reading" };
    const answer = await openOwn(source, unit, spot, shown.before, shown.after);
    if (mine === asked) reading = answer;
  }

  $effect(() => {
    void [source, unit, spot];
    if (!inFront()) {
      asked += 1;
      if (secret) untrack(() => (reading = null));
      return;
    }
    untrack(() => void read(reading?.state === "ready"));
  });

  // The panel takes the place of the list, so the keyboard goes with it.
  $effect(() => heading?.focus({ preventScroll: true }));

  function more(side: "before" | "after") {
    if (!opened) return;
    const next = further(side, shown, opened.items);
    shown = next.shown;
    if (next.spot === null) void read(true);
    else onspot(next.spot);
  }

  function partName(part: OpenedPart): string {
    if (part.target.kind !== "chat") return part.name;
    const who =
      part.kind === "Session"
        ? "own-search-session-began"
        : part.target.picked
          ? "own-search-picked-at"
          : part.target.who === "person"
            ? "own-search-you-at"
            : "own-search-agent-at";
    return t(who, { when: formatWhen(part.target.at) });
  }
</script>

<section class="view" aria-labelledby="own-search-reading">
  <button type="button" class="action" onclick={onback}
    >{t("own-search-back")}</button
  >
  <h2 id="own-search-reading" tabindex="-1" bind:this={heading}>
    <span data-secret={secret}
      >{opened?.title || t("own-search-reading-title")}</span
    >
  </h2>
  {#if !reading || reading.state === "reading"}
    <Placeholder shape="rows" rows={6} />
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={() => void read()} />
  {:else if opened && !opened.found}
    <p class="said">{t("own-search-gone")}</p>
  {:else if opened}
    <p class="small muted">
      {opened.kind} · {opened.group || t("own-search-no-repository")}
      {#if where}
        · <span data-secret={secret}
          >{t(where.key, {
            ...where.facts,
            when: formatWhen(where.when),
          })}</span
        >
      {/if}
    </p>
    {#if secret}
      <p class="small">{t("own-search-private")}</p>
    {/if}
    <OpenInEditor place={ownEditor(opened.target, game)} keyed />
    {#if opened.before > 0}
      <button type="button" class="action" onclick={() => more("before")}
        >{t("own-search-before", { count: opened.before })}</button
      >
    {/if}
    {#each opened.items as part (part.spot)}
      {@const name = partName(part)}
      <article class:here={part.here} data-secret={secret}>
        {#if part.here}
          <p class="mark small">{t("own-search-here")}</p>
        {/if}
        {#if name}<h3>{name}</h3>{/if}
        {#if part.target.kind === "chat" && part.name && part.name !== opened.title}
          <p>{part.name}</p>
        {/if}
        <MarkdownDocument blocks={parseDocument(part.text)} top={4} />
        {#if part.cut}<p class="small">{t("own-search-cut")}</p>{/if}
      </article>
    {/each}
    {#if opened.after > 0}
      <button type="button" class="action" onclick={() => more("after")}
        >{t("own-search-after", { count: opened.after })}</button
      >
    {/if}
  {/if}
</section>

<style>
  .view {
    margin-block: 12px;
    overflow-wrap: anywhere;
  }

  h2 {
    margin: 8px 0;
    font-size: var(--type-lead);
  }

  h3 {
    margin: 0 0 4px;
    font-size: var(--type-body);
  }

  article {
    max-width: 90ch;
    margin-block: 8px;
    padding: 10px 12px;
    border: 1px solid var(--colour-line);
    border-radius: 6px;
  }

  article.here {
    border-width: 3px;
    border-color: var(--colour-accent);
  }

  .mark {
    margin: 0 0 4px;
    font-weight: 600;
  }
</style>
