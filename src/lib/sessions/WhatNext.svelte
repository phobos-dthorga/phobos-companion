<script lang="ts">
  import { onMount, tick } from "svelte";
  import { saveToQueue } from "../designs/desktopClient";
  import GuideLink from "../guide/GuideLink.svelte";
  import { t } from "../i18n/runtime";
  import { every } from "../shell/every";
  import { lessOften } from "../shell/quiet.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { heard, started, type ProgressState } from "../shell/progress";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import {
    markSlice,
    notNow,
    readNextWork,
    readNotices,
  } from "./desktopClient";
  import { sliceDrafts } from "./drafts.svelte";
  import GroupOffer from "./GroupOffer.svelte";
  import { howFar, readHowFar } from "./howFar.svelte";
  import LevelDragon from "./LevelDragon.svelte";
  import { levelOf, SHOWS, STEP_WORDS } from "./levels";
  import LevelsPanel from "./LevelsPanel.svelte";
  import NeedsYou from "./NeedsYou.svelte";
  import {
    keyOf,
    leadWords,
    readAgain,
    SHOWN,
    sides,
    type Idea,
    type MarkKind,
    type NextWork,
    type Offer,
  } from "./nextWork";
  import { besideNeeds, questionsOf, type Notice } from "./notices";
  import SliceWords from "./SliceWords.svelte";
  import SortThese from "./SortThese.svelte";
  import UnlistedIdeas from "./UnlistedIdeas.svelte";
  import WaitingToStart from "./WaitingToStart.svelte";
  import WhoseWord from "./WhoseWord.svelte";
  import When from "./When.svelte";
  import WorkedOutHead from "./WorkedOutHead.svelte";
  import WorthKnowing from "./WorthKnowing.svelte";

  /**
   * What next (0.250.0; phobos-rimworld's slice cc-s25.2, the owner's go of 1 Jan 2027; `docs/what-next.md`, CC70 to CC112): what needs the
   * person, what can be started side by side now, what comes after what, what nobody can tell of, and why the rest is held back. Every line
   * says whether it was worked out, is the person's own word, or is an AI's. **Nothing here starts a session**, and an AI is asked only on a
   * press, after all it would be sent was shown (0.252.0: Sort these for me, and Ask for an unlisted idea).
   *
   * It opens with the last reading of the design lists, sorted with everything else as it is now, and says how old that is. The lists are
   * read again behind it, where one changed or the reading is old: that takes seconds, and far more on a busy computer.
   */
  const { readsAgain, whileShown, quietly, locked } = thisPage();
  const AGAIN_MS = 30_000;
  /** While lists go on changing, they are read no more often than this. */
  const LISTS_REST_MS = 2 * 60_000;

  let answer = $state.raw<NextWork | null>(null);
  let failure = $state<Failure | null>(null);
  let listsFailure = $state<Failure | null>(null);
  /** The lists are being read behind what is shown. */
  let reading = $state<ProgressState | null>(null);
  let now = $state(new Date());
  let request = 0;
  let listsAt = 0;
  /** Goes up with each sorting, and tells the queue to read again too. */
  let round = $state(0);
  let pressing = $state(false);
  let said = $state<{ words: string; refused: boolean } | null>(null);
  let saidBox = $state<HTMLElement>();
  /** What Not now did: its line is gone with it, so the words take the keyboard. */
  let told = $state<{ words: string; refused: boolean } | null>(null);
  let toldBox = $state<HTMLElement>();
  let levels = $state<HTMLElement>();
  let more = $state(false);

  /** What is worth saying once (0.251.0); null until it was read, and where it did not read. */
  let notices = $state.raw<Notice[] | null>(null);
  let noticesFailed = $state(false);
  let noticesRequest = 0;
  let puttingAway = $state(false);
  const questions = $derived(questionsOf(notices ?? []));
  const worth = $derived(
    besideNeeds(
      notices ?? [],
      (answer?.needs.items ?? []).flatMap((need) =>
        need.kind === "landing" ? [need.by] : [],
      ),
    ),
  );

  const offers = $derived(howFar.level > SHOWS);
  const level = $derived(levelOf(howFar.level));

  async function readWorth() {
    const mine = ++noticesRequest;
    const got = await readNotices();
    if (mine !== noticesRequest) return;
    noticesFailed = got.state !== "ready" && notices === null;
    if (got.state === "ready") notices = got.answer.notices;
  }

  /** Not now, for one or for several. */
  async function putAway(keys: string[]) {
    if (puttingAway) return;
    puttingAway = true;
    const got = await notNow(keys);
    await readWorth();
    puttingAway = false;
    told = {
      words:
        got.state === "ready"
          ? t("notice-put-away", { count: keys.length })
          : got.failure.detail,
      refused: got.state !== "ready",
    };
    await tick();
    toldBox?.focus();
  }

  /** Sorts again with everything as it is now; reads no list. */
  async function sort() {
    const mine = ++request;
    void readWorth();
    const got = await readNextWork(true);
    if (mine !== request) return;
    now = new Date();
    if (got.state !== "ready") {
      if (!answer) failure = got.failure;
      return;
    }
    failure = null;
    answer = got.answer;
    round++;
    if (
      !listsFailure &&
      readAgain(answer, now) &&
      now.getTime() - listsAt >= LISTS_REST_MS
    )
      void readLists();
  }

  /** Reads every design list again, behind what is shown. */
  async function readLists() {
    if (reading) return;
    reading = started();
    listsFailure = null;
    const got = await readNextWork(false, (message) => {
      if (reading) reading = heard(reading, message);
    });
    reading = null;
    now = new Date();
    listsAt = now.getTime();
    if (got.state !== "ready") {
      listsFailure = got.failure;
      return;
    }
    // A press since then is newer than what this began with: sort once more rather than show the older.
    await sort();
  }

  async function load(fresh = false) {
    if (!quietly() && !answer) failure = null;
    if (fresh) listsAt = 0;
    listsFailure = null;
    await sort();
    if (fresh) await readLists();
  }
  onMount(() => {
    void readHowFar();
    void load();
  });
  readsAgain(["own", "sessions", "repositories"], load);
  whileShown(() =>
    every(
      AGAIN_MS,
      lessOften(() => {
        if (document.visibilityState !== "visible") return;
        now = new Date();
        if (!pressing) return sort();
      }),
    ),
  );

  /** Says what a press did. Where its line goes away with it, the words take the keyboard, so nobody is left nowhere. */
  async function say(words: string, refused: boolean, gone = false) {
    said = { words, refused };
    await tick();
    if (gone && !refused) saidBox?.focus();
  }

  /** Puts one handoff in the queue, for one slice or for several. */
  async function prepare(
    slices: Offer[],
    words: string,
    draft: string,
    name?: string,
  ) {
    const [slice, ...others] = slices;
    if (pressing || !slice) return;
    pressing = true;
    const got = await saveToQueue(slice.repository, slice.id, words, {
      with: others.map((one) => one.id),
      name,
    });
    if (got.state !== "ready") await say(got.failure.detail, true);
    else if (!got.queued.ok)
      await say(
        t("next-prepare-refused", { why: got.queued.refusal ?? "" }),
        true,
      );
    else {
      sliceDrafts.delete(draft);
      await say(
        others.length > 0
          ? t("next-prepared-all", { count: slices.length })
          : t("next-prepared", { name: slice.name }),
        false,
      );
    }
    await sort();
    pressing = false;
  }

  const MARKED: Record<MarkKind, string> = {
    "not-ready": "next-told-not-ready",
    ready: "next-told-ready",
    first: "next-told-first",
    "in-order": "next-told-in-order",
    files: "next-told-files",
    "no-files": "next-told-no-files",
    apart: "next-told-apart",
    together: "next-told-together",
  };
  async function mark(
    slice: Pick<Offer, "repository" | "id" | "name">,
    kind: MarkKind,
    words = "",
  ) {
    if (pressing) return;
    pressing = true;
    const got = await markSlice(kind, slice.repository, slice.id, words);
    const refusal =
      got.state !== "ready"
        ? got.failure.detail
        : got.answer.ok
          ? null
          : (got.answer.refusal ?? "");
    if (refusal === null && words !== "") sliceDrafts.delete(keyOf(slice));
    await sort();
    await say(
      refusal === null
        ? t(MARKED[kind], { name: slice.name })
        : t("next-mark-refused", { why: refusal }),
      refusal !== null,
      true,
    );
    pressing = false;
  }

  let waiting = $state<WaitingToStart>();
  /** An idea's words go into the box of a handoff of the person's own, for them to change; nothing is saved yet. */
  const begin = async (idea: Idea) =>
    (await waiting?.begin(
      idea.idea,
      [idea.idea, idea.why].filter(Boolean).join("\n\n"),
      idea.repository,
    )) ?? false;

  /** The unknown slice whose box was empty when a button needed words. */
  let asked = $state("");
  const settle = (slice: Offer, kind: MarkKind) => {
    const words = sliceDrafts.get(keyOf(slice))?.trim() ?? "";
    asked = words === "" ? keyOf(slice) : "";
    if (words !== "") void mark(slice, kind, words);
  };
</script>

{#snippet hero(found: NextWork)}
  <section class="hero" aria-label={t("next-answer")}>
    <div class="answer">
      <p class="lead">
        {leadWords(found, questions.length)
          .map((words) => t(words.key, words.args))
          .join(" ")}
      </p>
      {#if howFar.known}
        <div>
          <p>
            <strong
              >{t("next-level-now", {
                number: level.level,
                name: t(level.name),
              })}</strong
            >
            {t(level.does)}
          </p>
          <p class="small">
            {t("next-gauge", {
              danger: t(STEP_WORDS[level.danger]),
              fog: t(STEP_WORDS[level.fog]),
            })}
          </p>
        </div>
      {/if}
      <div>
        <button
          type="button"
          class="action"
          onclick={() => {
            levels?.scrollIntoView({ block: "start" });
            levels?.focus({ preventScroll: true });
          }}>{t("next-levels-title")}</button
        >
      </div>
    </div>
    <LevelDragon {level} />
  </section>
{/snippet}

{#snippet ready(found: NextWork)}
  {@const { now: side, later } = sides(found.groups)}
  {@const few = more ? side : side.slice(0, SHOWN)}
  <section class="panel" aria-labelledby="next-ready-title">
    <h2 id="next-ready-title">{t("next-ready-title")}</h2>
    {#if said}
      <p
        bind:this={saidBox}
        class="said"
        class:refused={said.refused}
        role="status"
        tabindex="-1"
      >
        {said.words}
      </p>
    {/if}
    {#if offers}
      <SortThese
        sorting={found.sorting}
        many={found.groups
          .flatMap((group) => group.slices)
          .filter((slice) => !slice.apart).length > 1}
        {now}
        busy={pressing}
        onchanged={async (words) => {
          await sort();
          await say(words, false, true);
        }}
      />
    {/if}
    {#if found.notPrepared}
      <p class="small refused">
        {t("next-not-prepared", { why: found.notPrepared })}
      </p>
    {/if}
    {#if side.length > 0}
      <h3>{t("next-side-by-side", { count: side.length })}</h3>
      <p class="small muted">{t("next-side-by-side-how")}</p>
      <ul>
        {#each few as group, i (`${group.repository} ${group.id}`)}
          <GroupOffer
            {group}
            number={i + 1}
            {now}
            {offers}
            most={found.maxTogether}
            busy={pressing}
            onprepare={prepare}
            onmark={mark}
          />
        {/each}
      </ul>
      {#if side.length > few.length}
        <button type="button" class="action" onclick={() => (more = true)}
          >{t("next-others", { count: side.length - few.length })}</button
        >
      {/if}
    {:else if found.planAt !== null || found.lists === 0}
      <p>
        {t(
          found.lists === 0
            ? "next-lead-no-lists"
            : later.length > 0
              ? "next-lead-later"
              : "next-lead-nothing",
        )}
      </p>
    {/if}
    {#if later.length > 0}
      <details>
        <summary>{t("next-later", { count: later.length })}</summary>
        <ul>
          {#each later as group (`${group.repository} ${group.id}`)}
            <GroupOffer
              {group}
              number={null}
              {now}
              {offers}
              most={found.maxTogether}
              busy={pressing}
              onprepare={prepare}
              onmark={mark}
            />
          {/each}
        </ul>
      </details>
    {/if}
    {#if found.own.length > 0}
      <h3>{t("next-own", { count: found.own.length })}</h3>
      <ul>
        {#each found.own as one (one.id)}
          <li class="own">
            {one.name}
            <span class="small muted"
              >{one.repository} · <When iso={one.at} {now} /></span
            >
          </li>
        {/each}
      </ul>
      <p class="small muted">{t("next-own-how")}</p>
    {/if}
    {#if found.waitingForGo > 0}
      <p class="small muted">
        {t("next-waiting-for-go", { count: found.waitingForGo })}
      </p>
    {/if}
  </section>
{/snippet}

{#snippet unknown(found: NextWork)}
  <section class="panel" aria-labelledby="next-unknown-title">
    <WorkedOutHead id="next-unknown-title" title={t("next-unknown-title")} />
    <p class="small muted">{t("next-unknown-how")}</p>
    <ul>
      {#each found.unknown as slice (keyOf(slice))}
        <li class="each">
          <h3>{slice.name}</h3>
          <p class="small muted">{slice.id} · {slice.repository}</p>
          {#if offers}
            <SliceWords
              key={keyOf(slice)}
              name={slice.name}
              label={t("next-unknown-words-for", { name: slice.name })}
              hint={t("next-unknown-hint")}
            >
              <button
                type="button"
                class="action"
                aria-label={t("next-unknown-waits-one", { name: slice.name })}
                disabled={pressing || locked()}
                onclick={() => settle(slice, "not-ready")}
                >{t("next-unknown-waits")}</button
              >
              <button
                type="button"
                class="action"
                aria-label={t("next-unknown-files-one", { name: slice.name })}
                disabled={pressing || locked()}
                onclick={() => settle(slice, "files")}
                >{t("next-unknown-files")}</button
              >
            </SliceWords>
            {#if asked === keyOf(slice)}
              <p class="small refused" role="status">
                {t("next-unknown-empty")}
              </p>
            {/if}
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{/snippet}

{#snippet held(found: NextWork)}
  <section class="panel" aria-label={t("next-held-label")}>
    <details>
      <summary>{t("next-held", { count: found.heldBack.length })}</summary>
      <ul>
        {#each found.heldBack as one (`${one.repository} ${one.id}`)}
          <li class="each">
            <p><strong>{one.name}</strong></p>
            <p class="small muted">{one.id} · {one.repository}</p>
            <p class="small">
              <WhoseWord yours={one.kind === "yours"} />
              {one.kind === "yours"
                ? t("next-held-yours", { why: one.why })
                : one.why}
              {#if one.at}<span class="muted"><When iso={one.at} {now} /></span
                >{/if}
            </p>
            {#if one.kind === "yours"}
              <button
                type="button"
                class="action"
                aria-label={t("next-ready-now-one", { name: one.name })}
                disabled={pressing || locked()}
                onclick={() => mark(one, "ready")}>{t("next-ready-now")}</button
              >
            {/if}
          </li>
        {/each}
      </ul>
    </details>
  </section>
{/snippet}

{#if failure}
  <FailurePanel {failure} onretry={() => load()} />
{:else if !answer}
  <p role="status">{t("next-reading")}</p>
  <Placeholder shape="rows" />
{:else}
  {@render hero(answer)}
  <div class="age small">
    {#if reading}
      <ProgressBar
        progress={reading}
        fallback={t("next-reading-lists")}
        holdsPicture={answer.planAt === null}
      />
    {/if}
    {#if answer.planAt !== null}
      <p class="muted">
        {t("next-lists-read")}
        <When iso={answer.planAt} {now} />
      </p>
    {/if}
    {#if listsFailure}
      <FailurePanel failure={listsFailure} onretry={readLists} />
    {/if}
    {#each answer.refused as one (one.repository)}
      <p class="refused">
        {t("next-lists-refused", {
          repository: one.repository,
          why: one.refusal,
        })}
      </p>
    {/each}
  </div>
  {#if told}
    <p
      bind:this={toldBox}
      class="said"
      class:refused={told.refused}
      role="status"
      tabindex="-1"
    >
      {told.words}
    </p>
  {/if}
  <div class="two">
    <div>
      <NeedsYou
        items={answer.needs.items}
        unread={answer.needs.unread}
        {questions}
        {noticesFailed}
        {now}
        busy={puttingAway}
        onleft={sort}
        onaway={putAway}
      />
      {@render ready(answer)}
    </div>
    <div>
      <WorthKnowing notices={worth} {now} busy={puttingAway} onaway={putAway} />
      <WaitingToStart bind:this={waiting} {now} {round} />
      <UnlistedIdeas {now} {round} onhandoff={begin} />
      {#if answer.unknown.length > 0}{@render unknown(answer)}{/if}
      {#if answer.heldBack.length > 0}{@render held(answer)}{/if}
    </div>
  </div>
  <div bind:this={levels} tabindex="-1" class="how-far">
    <LevelsPanel onchosen={sort} />
  </div>
  <p class="small muted">{t("next-how")}</p>
  <GuideLink entry="page-sessions" words={t("sessions-guide")} />
{/if}

<style>
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    align-items: end;
    margin-block: 14px 8px;
    overflow: hidden;
    background: radial-gradient(
      120% 150% at 74% 0,
      color-mix(
        in oklab,
        var(--colour-surface-soft),
        oklch(from var(--colour-comparison) 0.56 0.18 h) 22%
      ),
      var(--colour-surface) 42%,
      var(--colour-canvas) 82%
    );
    border: 1px solid var(--colour-line);
    border-radius: 6px;
  }
  :global(:root[data-stark]) .hero {
    align-items: center;
    background: var(--colour-surface);
  }
  .answer {
    position: relative;
    z-index: 1;
    display: grid;
    gap: 14px;
    align-self: center;
    padding: 22px 0 22px 24px;
  }
  .answer p {
    margin: 0;
  }
  .age {
    display: grid;
    gap: 6px;
    margin-bottom: 16px;
  }
  .age p {
    margin: 0;
  }
  ul {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }
  .each {
    display: grid;
    gap: 8px;
    justify-items: stretch;
    padding-block: 12px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  .each > button {
    justify-self: start;
  }
  .each h3,
  .each p {
    margin: 0;
  }
  .own {
    padding-block: 6px;
    overflow-wrap: anywhere;
  }
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  .said {
    padding: 10px 14px;
    border: 1px solid var(--colour-success);
    border-radius: 4px;
  }
  .refused {
    color: var(--colour-risk);
  }
  .said.refused {
    border-color: var(--colour-risk);
  }
  .how-far {
    scroll-margin-top: 16px;
  }
  @container sessions (min-width: 62rem) {
    .two {
      display: grid;
      grid-template-columns: minmax(0, 13fr) minmax(0, 8fr);
      gap: 0 16px;
      align-items: start;
    }
  }
  @container sessions (max-width: 46rem) {
    .hero {
      grid-template-columns: minmax(0, 1fr);
    }
    .answer {
      padding: 18px 16px 0;
    }
  }
</style>
