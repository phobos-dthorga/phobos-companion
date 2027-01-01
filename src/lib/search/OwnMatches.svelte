<script lang="ts">
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Pager from "../shell/Pager.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { formatWhen } from "../shell/dates";
  import type { Failure } from "../shell/types";
  import { openOwn } from "./desktopClient";
  import Marked from "./Marked.svelte";
  import { isPrivate, leavesPage, ownPlace, whereWords } from "./own";
  import type { OwnRecords } from "./own.svelte";
  import type { Match, OwnTarget } from "./types";

  /**
   * Matches in the person's own records (0.253.0): a card that still stands opens on Decisions and a changelog entry on Changes; everything
   * else opens in the reading panel on this page. Agents' notes and conversations are under `data-secret`, so a picture of the page
   * and what an AI is given of it leave them out.
   */
  let {
    own,
    title,
    every,
    game,
    onback,
    onpage,
    onread,
  }: {
    own: OwnRecords;
    title: string;
    /** Every match in one list, so each row says its source. */
    every: boolean;
    game: string | null;
    onback: () => void;
    onpage: (page: number) => void;
    onread: (match: Match) => void;
  } = $props();

  let failed = $state<{ failure: Failure; match: Match } | null>(null);
  let opening = $state(false);

  const targetOf = (match: Match) => match.target as OwnTarget;

  function nameOf(match: Match): string {
    const target = targetOf(match);
    if (match.name) return match.name;
    if (target.kind === "chat")
      return t(
        target.picked
          ? "own-search-picked"
          : target.who === "person"
            ? "own-search-you"
            : "own-search-agent",
      );
    return ("title" in target && target.title) || match.kind;
  }

  function whereOf(target: OwnTarget): string {
    const { key, facts, when } = whereWords(target);
    return t(key, { ...facts, when: formatWhen(when) });
  }

  async function open(match: Match) {
    const target = targetOf(match);
    failed = null;
    if (!leavesPage(target)) return onread(match);
    let text: string | null = null;
    if (target.kind === "entry") {
      opening = true;
      const answer = await openOwn(
        match.source,
        match.unit ?? "",
        match.spot ?? 0,
        0,
        0,
      );
      opening = false;
      if (answer.state === "failed") {
        failed = { failure: answer.failure, match };
        return;
      }
      text =
        answer.state === "ready" && answer.value.data.found
          ? answer.value.data.items[0].text
          : null;
    }
    const where = ownPlace(target, game, text);
    if (where) go(where);
    else onread(match);
  }
</script>

<section class="view" aria-labelledby="own-search-matches">
  <button type="button" class="action" onclick={onback}
    >{t("search-back-overview")}</button
  >
  <h2 id="own-search-matches">{title}</h2>
  {#if failed}
    {@const { failure, match } = failed}
    <FailurePanel {failure} onretry={() => void open(match)} />
  {/if}
  {#if !own.matches || own.matches.state === "reading"}
    <Placeholder shape="rows" rows={6} />
  {:else if own.matches.state === "failed"}
    <FailurePanel failure={own.matches.failure} onretry={() => own.again()} />
  {:else if own.matches.state === "ready" && own.matches.value.available}
    {@const list = own.matches.value.data}
    <p class="small muted">
      {t("search-matches-count", { count: list.count, ms: list.ms })}
    </p>
    <ul aria-busy={opening}>
      {#each list.items as match, index (index)}
        {@const secret = isPrivate(match.source) || undefined}
        <li>
          <button
            type="button"
            class="action match"
            onclick={() => void open(match)}
            ><span data-secret={secret}
              >{#if match.name}<Marked
                  text={match.name}
                  spans={match.marks.name}
                />{:else}{nameOf(match)}{/if}</span
            ></button
          >
          {#if match.label && targetOf(match).kind === "card"}
            <span><Marked text={match.label} spans={match.marks.label} /></span>
          {/if}
          <span class="small muted">
            {every ? `${own.title(match.source)} · ` : ""}{match.kind}
            · {match.group || t("own-search-no-repository")} ·
            <span data-secret={secret}>{whereOf(targetOf(match))}</span>
          </span>
          {#if match.text}
            <p class="small" data-secret={secret}>
              <Marked text={match.text} spans={match.marks.text} />
            </p>
          {/if}
        </li>
      {/each}
    </ul>
    <Pager
      page={list.page}
      pages={list.pages}
      first={list.count ? (list.page - 1) * list.per + 1 : 0}
      last={(list.page - 1) * list.per + list.items.length}
      total={list.count}
      plain
      label={t("search-matches-label")}
      onchange={onpage}
    />
  {/if}
</section>

<style>
  .view {
    margin-block: 12px;
    overflow-wrap: anywhere;
  }

  h2 {
    margin: 0 0 8px;
    font-size: var(--type-lead);
  }

  ul {
    margin: 4px 0;
    padding-inline-start: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: baseline;
    padding: 6px 0;
    border-bottom: 1px solid var(--colour-line);
  }

  li p {
    flex-basis: 100%;
    margin: 2px 0 0;
  }

  .match {
    font-weight: 600;
    text-align: start;
  }
</style>
