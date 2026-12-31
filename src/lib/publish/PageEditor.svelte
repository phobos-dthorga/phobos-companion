<script lang="ts">
  import { onDestroy, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import type { Failure } from "../shell/types";
  import { bytesOf } from "./bbcode";
  import BbcodePreview from "./BbcodePreview.svelte";
  import {
    checkPage,
    readPage,
    readPagePicture,
    savePage,
  } from "./desktopClient";
  import { pictureViews } from "./presentation";
  import type { PagePicture, PageText } from "./types";
  import AskSession from "../notes/AskSession.svelte";
  import { edits } from "../notes/editing";
  import ProposedText from "../notes/ProposedText.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import ChangedSince from "../unfinished/ChangedSince.svelte";
  import { isText, keepEdit } from "../unfinished/keepUnfinished.svelte";

  const { keepWhile, readsAgain, quietly } = thisPage();

  /**
   * The Workshop page editor (0.69.0; the owner's choice of 23 Nov 2026: "Edit in Companion"): the page's BBCode on the left, Steam's
   * look on the right, a byte counter against the budget, and every problem the kit finds, checked a moment after typing stops.
   * Save writes the page file in the repository, only when it has no problems; committing is the owner's.
   *
   * Since 0.225.0 the editor declares itself (`notes/editing.ts`): a question or a note carries its text, and a whole new text the AI
   * proposes shows here line by line. Use this text only puts it in the editor; the person's own is kept to go back to. A save is
   * refused when the file changed after it was read, so a session's change is never written over.
   */
  let {
    game,
    repository,
    mod,
    again = 0,
    onsaved,
  }: {
    game: string;
    repository: string;
    mod: string;
    /** Goes up when a press on the page is done. */
    again?: number;
    onsaved?: () => void;
  } = $props();

  const CHECK_AFTER_MS = 600;

  let reading = $state<
    | { state: "reading" }
    | { state: "ready"; page: PageText }
    | { state: "failed"; failure: Failure }
  >({ state: "reading" });
  let text = $state("");
  let saved = $state("");
  let problems = $state<string[]>([]);
  let checking = $state(false);
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** A whole new text the AI proposed for this page, until it is used or left, with what the kit finds in it. */
  let proposal = $state<{ text: string; why: string; from: string } | null>(
    null,
  );
  let proposalProblems = $state<string[]>([]);
  let proposalChecking = $state(false);
  /** The person's own text from before a proposed one was used, to go back to. */
  let ownText = $state<string | null>(null);
  /** The page's file as last read or saved. */
  let fingerprint: string | null = null;
  /** The page the text here is of (0.248.0): what is typed for one never goes by another's name. */
  let textFor = $state<string | null>(null);
  // The page's pictures (0.171.0): what the last reading or check named, each file read once and kept as a picture in memory.
  let pictures = $state<PagePicture[] | undefined>(undefined);
  let sources = $state<Record<string, string>>({});
  let failures = $state<Record<string, string>>({});
  let asked = new Set<string>();
  const views = $derived(pictureViews(pictures, sources, failures));

  function letPicturesGo() {
    for (const source of Object.values(sources)) URL.revokeObjectURL(source);
    pictures = undefined;
    sources = {};
    failures = {};
    asked = new Set();
  }

  function learnPictures(named: PagePicture[] | undefined) {
    pictures = named;
    const forMod = mod;
    for (const { path } of named ?? []) {
      if (path === null || asked.has(path)) continue;
      asked.add(path);
      void readPagePicture(game, repository, mod, path).then((answer) => {
        if (forMod !== mod) return;
        if (answer.state === "ready")
          sources = {
            ...sources,
            [path]: URL.createObjectURL(
              new Blob([new Uint8Array(answer.bytes)]),
            ),
          };
        else failures = { ...failures, [path]: answer.failure.detail };
      });
    }
  }

  const budget = $derived(reading.state === "ready" ? reading.page.budget : 0);
  const bytes = $derived(bytesOf(text));
  const changed = $derived(text !== saved);
  const over = $derived(budget > 0 && bytes > budget);

  let request = 0;

  async function load() {
    const mine = ++request;
    const quiet = quietly() && reading.state === "ready";
    if (!quiet) {
      proposal = null;
      ownText = null;
      textFor = null;
      reading = { state: "reading" };
      letPicturesGo();
    }
    const answer = await readPage(game, repository, mod);
    if (mine !== request) return;
    if (quiet) {
      // Typed in while it was read: what is typed stays.
      if (changed || busy) return;
      letPicturesGo();
    }
    if (answer.state !== "ready") {
      reading = { state: "failed", failure: answer.failure };
      return;
    }
    reading = { state: "ready", page: answer.value };
    text = answer.value.text;
    saved = answer.value.exists ? answer.value.text : "";
    problems = answer.value.problems;
    fingerprint = answer.value.fingerprint ?? null;
    textFor = pageKey;
    learnPictures(answer.value.pictures);
  }

  async function propose(proposed: {
    text: string;
    why: string;
    from: string;
  }) {
    proposal = proposed;
    proposalProblems = [];
    proposalChecking = true;
    const answer = await checkPage(game, repository, mod, proposed.text);
    if (proposal !== proposed) return;
    proposalChecking = false;
    if (answer.state === "ready") proposalProblems = answer.value.problems;
    else proposalProblems = [answer.failure.detail];
  }

  function useProposed() {
    if (!proposal || busy) return;
    ownText = text;
    text = proposal.text;
    proposal = null;
    edited();
    said = { ok: true, words: t("publish-page-proposed-used") };
  }

  function leaveProposed() {
    proposal = null;
  }

  function goBackToMine() {
    if (ownText === null) return;
    text = ownText;
    ownText = null;
    edited();
  }

  function edited() {
    said = null;
    clearTimeout(timer);
    timer = setTimeout(() => void check(), CHECK_AFTER_MS);
  }

  async function check() {
    checking = true;
    const asked = text;
    const answer = await checkPage(game, repository, mod, asked);
    checking = false;
    if (answer.state === "ready" && asked === text) {
      problems = answer.value.problems;
      learnPictures(answer.value.pictures);
    }
  }

  async function save() {
    clearTimeout(timer);
    busy = true;
    said = null;
    const answer = await savePage(game, repository, mod, text, fingerprint);
    busy = false;
    if (answer.state !== "ready" || !answer.value.ok) {
      const reason =
        answer.state !== "ready"
          ? answer.failure.detail
          : (answer.value.refusal ?? "");
      said = { ok: false, words: t("publish-page-not-saved", { reason }) };
      return;
    }
    saved = text;
    problems = [];
    fingerprint = answer.value.data?.fingerprint ?? null;
    said = { ok: true, words: t("publish-page-saved") };
    onsaved?.();
  }

  /** The page in one word: the mods read again bring the same names in new objects, and those must not count as another page. */
  const pageKey = $derived(`${game}/${repository}/${mod}`);
  $effect(() => {
    void pageKey;
    // Only a change of mod reads again: what load reads first (the pictures it lets go) must not.
    untrack(() => void load());
  });
  onDestroy(() => {
    clearTimeout(timer);
    letPicturesGo();
  });

  // Read again (0.217.0), but never while it holds words that are not saved: then it says so.
  function readAgain() {
    if (busy) return;
    if (!changed) return load();
    said = { ok: false, words: t("publish-page-not-read-again") };
  }
  readsAgain(["repositories"], readAgain);
  // A press on the page that is done says so by a new number: the same reading again.
  let last = untrack(() => again);
  $effect(() => {
    if (again === last) return;
    last = again;
    untrack(() => void readAgain());
  });

  // A page changed and not saved.
  keepWhile(() => changed || busy || proposal !== null);
  /** The page as its file has it, or the starting text where it has none. */
  const stored = () =>
    saved || (reading.state === "ready" ? reading.page.text : "");
  const edit = keepEdit<string>({
    key: () => (textFor === null ? null : `workshop-page/${textFor}`),
    base: () => saved,
    read: () => (text === stored() ? null : text),
    about: () => t("unfinished-page", { mod }),
    words: (held) => held,
    put: (held) => {
      text = held ?? stored();
      edited();
    },
    whole: isText,
    stored: (held) => held === stored(),
    focus: () => ({ tab: "page" }),
  });
</script>

{#if reading.state === "reading"}
  <Placeholder shape="rows" rows={6} />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else}
  {@const page = reading.page}
  <div
    data-ask
    {@attach edits(() => ({
      name: t("publish-page-named", { mod: page.title || mod }),
      text,
      unsaved: changed,
      repository,
      files: page.files ?? [],
      propose: (proposed) => void propose(proposed),
    }))}
  >
    {#if edit.earlier}
      <ChangedSince
        what={t("unfinished-page", { mod })}
        now={text}
        kept={edit.earlier.held}
        disabled={busy}
        onuse={edit.use}
        onleave={edit.leave}
      />
    {/if}
    {#if proposal}
      <ProposedText
        now={text}
        text={proposal.text}
        why={proposal.why}
        changed={proposal.from !== text}
        problems={proposalProblems}
        checking={proposalChecking}
        disabled={busy}
        onuse={useProposed}
        onleave={leaveProposed}
      />
    {/if}
    <p class="small muted">
      {page.exists
        ? t("publish-page-file", { path: page.path })
        : t("publish-page-starter", { path: page.path })}
    </p>
    <div class="editor">
      <label class="side">
        <span class="side-title">{t("publish-page-source")}</span>
        <textarea
          bind:value={text}
          oninput={edited}
          spellcheck="true"
          rows="22"
          aria-describedby="publish-page-size publish-page-problems"></textarea>
      </label>
      <div class="side">
        <span class="side-title">{t("publish-page-preview")}</span>
        <BbcodePreview
          {text}
          label={t("publish-page-preview")}
          pictures={views}
        />
      </div>
    </div>
    <p id="publish-page-size" class={over ? "size over" : "size"}>
      {t("publish-page-bytes", { bytes, budget })}
      {#if over}{t("publish-page-over")}{/if}
    </p>
    <div id="publish-page-problems" aria-live="polite">
      {#if checking}
        <p class="small muted">{t("publish-page-checking")}</p>
      {:else if problems.length > 0}
        <p class="problems-title">
          {t("publish-page-problems", { count: problems.length })}
        </p>
        <ul class="problems">
          {#each problems as problem (problem)}<li>{problem}</li>{/each}
        </ul>
      {:else}
        <p class="small ok">{t("publish-page-no-problems")}</p>
      {/if}
    </div>
    <div class="buttons">
      <button
        type="button"
        class="action"
        disabled={busy || !changed || problems.length > 0 || checking}
        onclick={save}
        >{busy ? t("publish-page-saving") : t("publish-page-save")}</button
      >
      <button
        type="button"
        class="action"
        disabled={busy || !changed}
        onclick={() => {
          text = saved || page.text;
          edited();
        }}>{t("publish-page-undo")}</button
      >
      {#if ownText !== null}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={goBackToMine}>{t("publish-page-mine")}</button
        >
      {/if}
      <AskSession
        about={t("publish-page-named", { mod: page.title || mod })}
        question={t("publish-page-ask-question")}
      />
    </div>
    <div aria-live="polite">
      {#if said}
        <p class={said.ok ? "said" : "said refused"} role="status">
          {said.words}
        </p>
      {/if}
    </div>
  </div>
{/if}

<style>
  .editor {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 14px;
    margin-top: 8px;
  }

  .side {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .side-title {
    font-weight: 600;
  }

  textarea {
    min-height: 320px;
    padding: 10px 12px;
    font-family: var(--font-mono, monospace);
    font-size: var(--type-small);
    color: var(--colour-text);
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    resize: vertical;
  }

  .size {
    margin-top: 6px;
    font-size: var(--type-small);
  }

  .size.over,
  .problems-title,
  .said.refused {
    color: var(--colour-risk);
  }

  .problems-title {
    margin-top: 6px;
    font-weight: 600;
  }

  .problems {
    margin: 2px 0 0;
    padding-inline-start: 20px;
    font-size: var(--type-small);
  }

  .ok,
  .said {
    color: var(--colour-success);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 10px;
  }

  @container window (max-width: 56.25rem) {
    .editor {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
