<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import type { GameHome } from "../home/types";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import { together } from "../shell/limits";
  import LimitsNote from "../shell/LimitsNote.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import type { Failure } from "../shell/types";
  import CommunityLists from "./CommunityLists.svelte";
  import {
    addRule,
    bringRulesOver,
    dropRule,
    readMods,
    readRules,
    sortModList,
    undoEdit,
  } from "./desktopClient";
  import type { Findable } from "./editor";
  import ModFinder from "./ModFinder.svelte";
  import {
    RULE_KINDS,
    RULE_WORDS,
    SOURCE_WORDS,
    movedBy,
    movesByKind,
    namesOf,
  } from "./sorting";
  import type {
    ModsListing,
    OwnRule,
    RuleKind,
    RulesListing,
    SortAnswer,
  } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { keepWhile, readsAgain } = thisPage();

  /**
   * Sort (0.47.0; the owner's choices of 22 Nov 2026: both sorts, chosen at the press; RimSort's rules read as they are, plus the
   * owner's own kept by the tools). **Fewest moves** keeps the list's order and moves only what a rule says is out of place; **Full
   * re-sort** rebuilds it, as RimSort does. Each shows every move and whose rule asked for it before anything is written: **Use this
   * order** writes it after a backup, and Undo takes it back. Your rules: make one by finding the mods by name.
   */
  let { game }: { game: GameHome } = $props();

  const SHOWN = 60;

  type Reading =
    | { state: "reading" }
    | { state: "ready"; listing: ModsListing; rules: RulesListing }
    | { state: "failed"; failure: Failure };

  let reading = $state<Reading>({ state: "reading" });
  let listKey = $state("");
  let preview = $state<SortAnswer["data"] | null>(null);
  /**
   * What the sort shown, or just written, could not read (0.229.0; kit 1.344.1), said above its moves: the order lacks those rules.
   * Writing sorts again, so a file held at that moment is told of too.
   */
  let lacking = $state<string[]>([]);
  let full = $state(false);
  let showAll = $state(false);
  let sorted = $state(false);
  let busy = $state(false);
  let progress = $state(started());
  let said = $state<{ text: string; refused: boolean } | null>(null);
  let ruleMod = $state<Findable | null>(null);
  let ruleKind = $state<RuleKind>("after");

  function hearing() {
    return (m: Parameters<typeof heard>[1]) => {
      progress = heard(progress, m);
    };
  }

  /** Each reading has a number, and only the newest one's answer is shown. */
  let request = 0;
  let loading = false;

  async function load() {
    const mine = ++request;
    loading = busy = true;
    progress = started(t("modlist-sort-reading"));
    const [mods, rules] = await Promise.all([
      readMods(game.id, hearing()),
      readRules(game.id),
    ]);
    if (mine !== request) return;
    loading = busy = false;
    if (mods.state === "ready" && rules.state === "ready") {
      reading = { state: "ready", listing: mods.listing, rules: rules.listing };
      if (!mods.listing.lists.some((l) => l.key === listKey)) {
        listKey =
          mods.listing.lists.find((l) => l.writable)?.key ??
          mods.listing.lists[0]?.key ??
          "";
      }
    } else {
      const failed = mods.state === "failed" ? mods : rules;
      if (failed.state === "failed" && reading.state === "ready")
        said = {
          text: t("modlist-read-failed", { reason: failed.failure.detail }),
          refused: true,
        };
      else if (failed.state === "failed")
        reading = { state: "failed", failure: failed.failure };
    }
  }

  /** Lets the sort shown go, with what it said it lacked. */
  function setAside() {
    preview = null;
    lacking = [];
  }

  function refused(reason: string) {
    said = { text: t("modlist-change-failed", { reason }), refused: true };
  }

  async function sort(rebuild: boolean) {
    said = null;
    setAside();
    showAll = false;
    full = rebuild;
    busy = true;
    progress = started(t("modlist-sort-sorting"));
    const answer = await sortModList(
      game.id,
      listKey,
      rebuild,
      false,
      hearing(),
    );
    busy = false;
    if (answer.state === "failed") return refused(answer.failure.detail);
    if (!answer.result.ok) return refused(answer.result.refusal ?? "");
    preview = answer.result.data;
    lacking = together([answer.result.data.limits]);
  }

  async function useIt() {
    said = null;
    busy = true;
    progress = started(t("modlist-changing"));
    const answer = await sortModList(game.id, listKey, full, true, hearing());
    busy = false;
    if (answer.state === "failed") return refused(answer.failure.detail);
    if (!answer.result.ok) return refused(answer.result.refusal ?? "");
    preview = null;
    lacking = together([answer.result.data.limits]);
    sorted = true;
    said = {
      text: t("modlist-sort-done", {
        count: answer.result.data.moves?.length ?? 0,
      }),
      refused: false,
    };
  }

  async function undo() {
    said = null;
    busy = true;
    progress = started(t("modlist-changing"));
    const answer = await undoEdit(game.id, listKey, hearing());
    busy = false;
    if (answer.state === "failed") return refused(answer.failure.detail);
    if (!answer.result.ok) return refused(answer.result.refusal ?? "");
    sorted = false;
    lacking = [];
    said = {
      text: t("modlist-undone", { change: answer.result.data.undoes ?? "" }),
      refused: false,
    };
  }

  async function keepRule(other: Findable | null) {
    if (!ruleMod) return;
    const answer = await addRule(
      game.id,
      ruleMod.id,
      ruleKind,
      other?.id ?? "",
    );
    if (answer.state === "failed") return refused(answer.failure.detail);
    if (!answer.result.ok) return refused(answer.result.refusal ?? "");
    said = { text: t("modlist-rule-kept"), refused: false };
    ruleMod = null;
    await reloadRules();
  }

  async function takeAway(rule: OwnRule) {
    if (rule.number === undefined) return;
    const answer = await dropRule(game.id, rule.number);
    if (answer.state === "failed") return refused(answer.failure.detail);
    if (!answer.result.ok) return refused(answer.result.refusal ?? "");
    said = { text: t("modlist-rule-dropped"), refused: false };
    await reloadRules();
  }

  /** Copies the owner's RimSort rules into their own (0.112.0), so they stay when RimSort goes. */
  async function bringOver() {
    said = null;
    const answer = await bringRulesOver(game.id);
    if (answer.state === "failed") return refused(answer.failure.detail);
    if (!answer.result.ok) return refused(answer.result.refusal ?? "");
    const imported = (answer.result.data as { imported?: unknown[] }).imported;
    said = {
      text: t("modlist-rules-brought", { count: imported?.length ?? 0 }),
      refused: false,
    };
    await reloadRules();
  }

  async function reloadRules() {
    const rules = await readRules(game.id);
    if (rules.state === "ready" && reading.state === "ready") {
      reading = { ...reading, rules: rules.listing };
    }
  }

  onMount(() => {
    void load();
  });
  // Something under way here is finished first, and what it shows stays.
  readsAgain(["installed", "game", "workshop"], () =>
    busy && !loading ? undefined : load(),
  );

  // A sort under way.
  keepWhile(() => busy);
</script>

{#if said}
  <p class="told" class:refused={said.refused} role="status">{said.text}</p>
{/if}

{#if reading.state === "reading"}
  <ProgressBar {progress} fallback={t("modlist-sort-reading")} />
  <Placeholder shape="rows" />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else if !reading.listing.supported}
  {#each reading.listing.notes as note, index (index)}
    <p>{note}</p>
  {/each}
{:else}
  {@const listing = reading.listing}
  {@const rules = reading.rules}
  {@const unread = together(rules.sets.map((set) => set.limits))}
  {@const named = namesOf(listing)}
  {@const nameFor = (id: string) => named.get(id.toLowerCase()) ?? id}
  {@const list = listing.lists.find((l) => l.key === listKey)}
  {@const running = listing.running.length > 0}
  {@const locked = busy || running || !list?.writable}
  {@const everyMod = listing.mods.map((m) => ({
    key: m.key,
    name: m.name,
    id: m.id,
  }))}

  {#if running}
    <p class="told refused" role="status">
      {t("modlist-running", { names: listing.running.join(", ") })}
    </p>
  {/if}

  <section class="panel" aria-labelledby="modlist-sort-title">
    <h2 id="modlist-sort-title">{t("modlist-sort-title")}</h2>
    <p class="how">{t("modlist-sort-how")}</p>
    {#if listing.lists.length > 1}
      <div
        class="buttons"
        role="group"
        aria-label={t("modlist-edit-which-list")}
      >
        {#each listing.lists as choice (choice.key)}
          <button
            type="button"
            class="action toggle"
            aria-pressed={choice.key === listKey}
            onclick={() => {
              listKey = choice.key;
              setAside();
            }}>{choice.label}</button
          >
        {/each}
      </div>
    {/if}
    <div class="buttons">
      <button
        type="button"
        class="action strong"
        disabled={busy || !list}
        onclick={() => sort(false)}>{t("modlist-sort-fewest")}</button
      >
      <button
        type="button"
        class="action"
        disabled={busy || !list}
        onclick={() => sort(true)}>{t("modlist-sort-full")}</button
      >
      {#if sorted}
        <button type="button" class="action" disabled={locked} onclick={undo}
          >{t("modlist-undo")}</button
        >
      {/if}
    </div>
    {#if busy}
      <ProgressBar {progress} fallback={t("modlist-sort-sorting")} />
    {/if}

    {#if lacking.length > 0}
      <LimitsNote
        limits={lacking}
        title={t("modlist-sort-limits-title")}
        lead={t("modlist-sort-limits-lead")}
        again={t("modlist-sort-limits-again")}
      />
    {/if}

    {#if preview}
      {@const moves = preview.moves ?? []}
      <!-- No rule needs any move (0.62.0): Not now comes first, and the order is used only "anyway". -->
      {@const nothingGained =
        moves.length > 0 && movesByKind(moves).explained.length === 0}
      {@const used = preview.rules}
      <div class="result">
        <p
          class="summary"
          class:clean={moves.length === 0 && lacking.length === 0}
        >
          {moves.length === 0
            ? t(
                lacking.length > 0
                  ? "modlist-sort-nothing-lacking"
                  : "modlist-sort-nothing",
              )
            : t(full ? "modlist-sort-moves-full" : "modlist-sort-moves", {
                count: moves.length,
                total: preview.count ?? 0,
              })}
        </p>
        {#if used}
          <ul class="sources" aria-label={t("modlist-sort-rules-read")}>
            <li class="chip yours">
              {t("modlist-sort-read-yours", { count: used.yours })}
            </li>
            <li class="chip code">
              {t("modlist-sort-read-code", { count: used.code ?? 0 })}
            </li>
            <li class="chip own">
              {t("modlist-sort-read-own", { count: used.own })}
            </li>
            <li class="chip needs">
              {t("modlist-sort-read-needs", { count: used.needs })}
            </li>
            <li class="chip workshop">
              {t("modlist-sort-read-workshop", { count: used.workshop ?? 0 })}
            </li>
            <li class="chip community">
              {t("modlist-sort-read-community", { count: used.community })}
            </li>
          </ul>
        {/if}

        {#if (preview.set_aside ?? []).length > 0}
          <div class="aside">
            <h3>{t("modlist-sort-aside-title")}</h3>
            <p class="small">{t("modlist-sort-aside-why")}</p>
            <ul>
              {#each preview.set_aside ?? [] as gone, index (index)}
                <li>
                  <strong>{gone.rule}</strong>
                  <span class="muted small"
                    >{t("modlist-sort-aside-loop", { loop: gone.loop })}</span
                  >
                </li>
              {/each}
            </ul>
          </div>
        {/if}

        {#if moves.length > 0}
          {@const kinds = movesByKind(moves)}
          {#if kinds.explained.length === 0}
            <p class="none-needed">
              {t(
                lacking.length > 0
                  ? "modlist-sort-none-needed-lacking"
                  : "modlist-sort-none-needed",
              )}
            </p>
          {:else}
            <h3>
              {t("modlist-sort-explained-title", {
                count: kinds.explained.length,
              })}
            </h3>
          {/if}
          {#if kinds.explained.length > 0}
            <ol class="moves">
              {#each showAll ? kinds.explained : kinds.explained.slice(0, SHOWN) as move (move.key)}
                {@const by = movedBy(move)}
                <li class={by.direction}>
                  <div class="line">
                    <span class="from-to">{move.from} → {move.to}</span>
                    <strong>{move.name}</strong>
                    <span class="direction"
                      >{t(
                        by.direction === "up"
                          ? "modlist-sort-up"
                          : "modlist-sort-down",
                        { count: by.places },
                      )}</span
                    >
                    {#each move.sources as source (source)}
                      <span class="chip {source}"
                        >{t(SOURCE_WORDS[source])}</span
                      >
                    {/each}
                  </div>
                  <ul class="why">
                    {#each move.why as reason, index (index)}
                      <li>{reason}</li>
                    {/each}
                  </ul>
                </li>
              {/each}
            </ol>
            {#if kinds.explained.length > SHOWN && !showAll}
              <button
                type="button"
                class="action"
                onclick={() => (showAll = true)}
                >{t("modlist-sort-show-all", {
                  count: kinds.explained.length,
                })}</button
              >
            {/if}
          {/if}
          {#each [{ list: kinds.grouped, words: "modlist-sort-grouped-title", reasons: true }, { list: kinds.ordered, words: "modlist-sort-ordered-title", reasons: false }] as fold (fold.words)}
            {#if fold.list.length > 0}
              <details class="folded">
                <summary>{t(fold.words, { count: fold.list.length })}</summary>
                <ul class="compact" class:reasons={fold.reasons}>
                  {#each fold.list as move (move.key)}
                    <li>
                      <span class="from-to">{move.from} → {move.to}</span>
                      {fold.reasons ? (move.why[0] ?? move.name) : move.name}
                    </li>
                  {/each}
                </ul>
              </details>
            {/if}
          {/each}
          <div class="confirm">
            {#if full}
              <p class="caution">
                {t("modlist-sort-full-caution", {
                  count: moves.length,
                  total: preview.count ?? 0,
                })}
              </p>
            {/if}
            <p>{t("modlist-sort-confirm", { count: moves.length })}</p>
            <div class="buttons">
              {#if nothingGained}
                <button type="button" class="action strong" onclick={setAside}
                  >{t("modlist-sort-set-aside")}</button
                >
                <button
                  type="button"
                  class="action"
                  disabled={locked}
                  onclick={useIt}>{t("modlist-sort-use-anyway")}</button
                >
              {:else}
                <button
                  type="button"
                  class="action strong"
                  disabled={locked}
                  onclick={useIt}>{t("modlist-sort-use")}</button
                >
                <button type="button" class="action" onclick={setAside}
                  >{t("modlist-sort-set-aside")}</button
                >
              {/if}
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </section>

  <section class="panel" aria-labelledby="modlist-rules-title">
    <h2 id="modlist-rules-title">{t("modlist-rules-title")}</h2>
    <p class="how">{t("modlist-rules-how")}</p>

    <div class="maker">
      {#if !ruleMod}
        <ModFinder
          mods={everyMod}
          label={t("modlist-rules-which")}
          pickWords={(m) => m.name}
          onpick={(m) => (ruleMod = m)}
        />
      {:else}
        {@const chosen = ruleMod}
        <p>
          <strong>{chosen.name}</strong>
          <button type="button" class="action" onclick={() => (ruleMod = null)}
            >{t("modlist-rules-other-mod")}</button
          >
        </p>
        <div class="buttons" role="group" aria-label={t("modlist-rules-where")}>
          {#each RULE_KINDS as kind (kind.id)}
            <button
              type="button"
              class="action toggle"
              aria-pressed={ruleKind === kind.id}
              onclick={() => (ruleKind = kind.id)}>{t(kind.words)}</button
            >
          {/each}
        </div>
        {#if ruleKind === "after" || ruleKind === "before"}
          <ModFinder
            mods={everyMod.filter((m) => m.key !== chosen.key)}
            label={t(
              ruleKind === "after"
                ? "modlist-rules-after-which"
                : "modlist-rules-before-which",
              { name: chosen.name },
            )}
            pickWords={(m) =>
              t(
                ruleKind === "after"
                  ? "modlist-rules-keep-after"
                  : "modlist-rules-keep-before",
                { name: chosen.name, other: m.name },
              )}
            onpick={(m) => keepRule(m)}
          />
        {:else}
          <button
            type="button"
            class="action strong"
            onclick={() => keepRule(null)}
            >{t(
              ruleKind === "top"
                ? "modlist-rules-keep-top"
                : "modlist-rules-keep-bottom",
              { name: chosen.name },
            )}</button
          >
        {/if}
      {/if}
    </div>

    <h3>{t("modlist-rules-here", { count: rules.rules.length })}</h3>
    {#if rules.rules.length === 0}
      <p class="muted">{t("modlist-rules-none")}</p>
    {:else}
      <ul class="rules">
        {#each rules.rules as rule (rule.number)}
          <li class="yours">
            <span
              >{t(RULE_WORDS[rule.kind], {
                mod: nameFor(rule.mod),
                other: nameFor(rule.other),
              })}</span
            >
            <button type="button" class="action" onclick={() => takeAway(rule)}
              >{t("modlist-rules-take-away")}</button
            >
          </li>
        {/each}
      </ul>
    {/if}

    {#if rules.theirs.length > 0}
      <h3>{t("modlist-rules-rimsort", { count: rules.theirs.length })}</h3>
      <p class="muted">
        {t("modlist-rules-bring-over-body", {
          manager: rules.manager?.name || "RimSort",
        })}
      </p>
      <button type="button" class="action strong" onclick={bringOver}
        >{t("modlist-rules-bring-over")}</button
      >
      <ul class="rules">
        {#each rules.theirs as rule, index (index)}
          <li class="yours">
            <span
              >{t(RULE_WORDS[rule.kind], {
                mod: nameFor(rule.mod),
                other: nameFor(rule.other),
              })}</span
            >
            {#if rule.note}<span class="muted small">{rule.note}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#if rules.theirs.length === 0 && rules.manager?.broughtOver}
      <p class="muted">
        {t("modlist-rules-brought-over", { manager: rules.manager.name })}
      </p>
    {/if}

    <h3>{t("modlist-rules-read-title")}</h3>
    {#if unread.length > 0}
      <LimitsNote
        limits={unread}
        title={t("modlist-rules-limits-title")}
        lead={t("modlist-rules-limits-lead")}
        again={t("modlist-rules-limits-again")}
      />
    {/if}
    <ul class="sets">
      {#each rules.sets as set (set.where)}
        <li>
          <span class="chip {set.source}">{t(SOURCE_WORDS[set.source])}</span>
          <strong>{set.label}</strong>
          <span class="muted small"
            >{t("modlist-rules-set-count", { count: set.count })} · {set.where}</span
          >
        </li>
      {/each}
    </ul>

    <CommunityLists game={game.id} />
  </section>
{/if}

<style>
  h2 {
    margin-bottom: 4px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  h3 {
    margin: 16px 0 8px;
    font-size: 1.0625rem;
    font-weight: 600;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 8px 0;
  }

  .action.strong {
    border-width: 2px;
  }

  .summary {
    font-weight: 600;
  }

  .summary.clean {
    color: var(--colour-success);
  }

  .sources,
  .sets,
  .rules,
  .why,
  .aside ul {
    list-style: none;
    padding: 0;
  }

  .sources {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 8px 0;
  }

  .moves {
    list-style: none;
    margin: 12px 0;
    padding: 0;
  }

  .moves > li {
    margin-bottom: 8px;
    padding: 8px 12px;
    border-inline-start: 3px solid var(--colour-line);
    background: var(--colour-surface-soft);
    border-radius: 4px;
    overflow-wrap: anywhere;
  }

  .moves > li.up {
    border-inline-start-color: var(--colour-success);
    background: var(--shade-success);
  }

  .moves > li.down {
    border-inline-start-color: var(--colour-observed);
    background: var(--shade-observed);
  }

  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
  }

  .from-to {
    font-variant-numeric: tabular-nums;
    color: var(--colour-text-muted);
  }

  .direction {
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
  }

  .why li {
    margin-top: 4px;
    font-size: var(--type-small);
  }

  .aside {
    margin: 12px 0;
    padding: 10px 14px;
    border-inline-start: 3px solid var(--colour-accent);
    background: var(--shade-accent);
    border-radius: 4px;
  }

  .folded {
    margin: 8px 0;
  }

  .folded summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
    font-weight: 600;
  }

  .compact {
    columns: 2 20em;
    margin: 4px 0 8px;
    padding: 0;
    list-style: none;
    font-size: var(--type-small);
  }

  .compact.reasons {
    columns: 1;
  }

  .none-needed {
    margin: 8px 0;
    padding: 10px 12px;
    border-left: 4px solid var(--good, currentColor);
    font-weight: 600;
  }

  .compact li {
    break-inside: avoid;
    padding: 2px 0;
  }

  .caution {
    padding: 6px 10px;
    border-inline-start: 3px solid var(--colour-risk);
    background: var(--shade-risk);
  }

  .confirm {
    position: sticky;
    bottom: 0;
    margin-top: 12px;
    padding: 10px 14px;
    border: 2px solid var(--colour-accent);
    background: var(--colour-surface-raised);
    border-radius: 4px;
  }

  .maker {
    margin: 8px 0 12px;
  }

  .rules li,
  .sets li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    padding: 6px 10px;
    border-inline-start: 3px solid transparent;
    overflow-wrap: anywhere;
  }

  .rules li.yours {
    border-inline-start-color: var(--colour-accent);
    background-image: linear-gradient(var(--tint-accent), var(--tint-accent));
  }

  .rules li:nth-child(even),
  .sets li:nth-child(even) {
    background: color-mix(
      in srgb,
      var(--colour-surface-soft) 45%,
      var(--colour-surface-raised)
    );
  }

  /* Whose rule: words always, a shade of the theme as well. */
  .chip {
    display: inline-block;
    padding: 2px 8px;
    font-size: var(--type-caption);
    border: 1px solid var(--colour-line);
    border-radius: 999px;
    color: var(--colour-text);
  }

  .chip.yours {
    background: var(--shade-accent);
    border-color: var(--colour-accent);
  }

  /* What a mod's code builds on: read from its assemblies, the shade of what is read from files, with a double edge. */
  .chip.code {
    background: var(--shade-observed);
    border: 3px double var(--colour-observed);
  }

  .chip.own {
    background: var(--shade-observed);
    border-color: var(--colour-observed);
  }

  .chip.needs {
    background: var(--shade-comparison);
    border-color: var(--colour-comparison);
  }

  /* A Workshop page's required items are needs too: the needs shade, with a dashed edge to tell them apart. */
  .chip.workshop {
    background: var(--shade-comparison);
    border: 1px dashed var(--colour-comparison);
  }

  .chip.community {
    background: var(--shade-success);
    border-color: var(--colour-success);
  }

  .told {
    margin-bottom: 12px;
  }

  .told.refused {
    color: var(--colour-risk);
  }
</style>
