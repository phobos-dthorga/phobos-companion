<script lang="ts">
  import { keptTexts } from "./desktopClient";
  import KeptNote from "../shell/KeptNote.svelte";
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import { onMount, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import type { GameHome } from "../home/types";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import FilterBox from "../shell/FilterBox.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import { judgeText, readTexts } from "./desktopClient";
  import {
    ALL_WELL,
    answered,
    beginning,
    countOf,
    findingWords,
    foldersOf,
    MOST,
    NOTHING_SAID,
    OWNER,
    PAGE,
    partFrom,
    PARTS,
    startingAnswers,
    STATE_WORDS,
    stateAfter,
    statesOf,
    stepped,
    TYPING_MS,
    type Part,
  } from "./presentation";
  import TextView from "./TextView.svelte";
  import type { Answers, Reading, Text } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";
  import { heardTexts } from "../shell/waiting.svelte";
  import { isObject, keepEach } from "../unfinished/keepUnfinished.svelte";

  const { here, setFocus, offerKeys, keepWhile, readsAgain, lockWhile } =
    thisPage();

  /**
   * Texts (0.146.0; the owner, 5 Dec 2026: "translatable strings are verified for their accuracy, notability, etc.", and by card
   * "A page in Companion"; docs/texts.md): every text one repository's players read, the ones most worth looking at first. One is
   * open at a time, with the code or data that shows whether it is true, and three questions: is it true, is it worth saying, is it
   * plain? A press keeps the answer through the kit and opens the next; a session puts the text right. Nothing here changes a mod.
   */
  let { game }: { game: GameHome } = $props();

  const repositories = $derived(game.repositories ?? []);
  const repository = $derived(
    here().focus.repository && repositories.includes(here().focus.repository)
      ? here().focus.repository
      : (repositories[0] ?? null),
  );

  let reading = $state<Reading>({ state: "reading" });
  let busy = $state(false);
  let saving = $state(false);
  let progress = $state(started());
  let told = $state<{ ok: boolean; words: string } | null>(null);

  /** Which texts, by the place (0.253.0), so Home can lead to those that want another look. */
  const part = $derived(partFrom(here().focus.show));
  /** The part last asked for. */
  let partAsked: Part | null = null;
  let finding = $state("");
  let folder = $state("");
  let find = $state("");
  let top = $state(PAGE);

  /** What is chosen and typed for each text until it is kept, so that moving to another text and back loses nothing. */
  let chosen = $state<Record<string, Answers>>({});
  let notes = $state<Record<string, string>>({});
  /** The repository they are for: another's never go by its name. */
  let answersFor = $state<string | null>(null);

  /** Each reading has a number, and only the newest one's answer is shown. */
  let asked = 0;
  /** When what is on screen was read, while it is the last answer kept and a fresh one is read (0.213.0). */
  let keptAt = $state<KeptMark | null>(null);
  lockWhile(() => keptAt !== null);

  const data = $derived(
    reading.state === "ready" ? reading.reading.data : null,
  );
  const texts = $derived(data?.texts ?? []);
  const open = $derived(
    texts.find((text) => text.id === here().focus.text) ?? texts[0] ?? null,
  );
  const answers = $derived(
    open ? (chosen[open.id] ?? startingAnswers(open)) : { ...NOTHING_SAID },
  );
  const note = $derived(
    open
      ? (notes[open.id] ??
          (answered(startingAnswers(open))
            ? (open.answers[OWNER]?.note ?? "")
            : ""))
      : "",
  );

  async function load(fresh = false) {
    if (!repository) return;
    const name = repository;
    const number = ++asked;
    const inEveryFolder = !folder;
    partAsked = part;
    busy = true;
    progress = started(t("texts-reading"));
    const opens =
      part === "look" && !finding && !folder && !find.trim() && top === PAGE;
    if (opens && reading.state === "reading") {
      const old = await toShowAtOnce(keptTexts(game.id, name));
      if (number !== asked) return;
      if (old) {
        reading = old.reading;
        keptAt = old;
      }
    }
    const answer = await readTexts(
      game.id,
      name,
      { states: statesOf(part), finding, folder, find: find.trim(), top },
      (message) => {
        if (number === asked) progress = heard(progress, message);
      },
      { opens, fresh },
    );
    if (number !== asked) return;
    busy = false;
    keptAt = null;
    reading =
      answer.state === "ready"
        ? { state: "ready", reading: answer.reading }
        : { state: "failed", failure: answer.failure };
    if (inEveryFolder && reading.state === "ready" && reading.reading.data)
      heardTexts(game.id, name, reading.reading.data);
  }

  readsAgain(["repositories"], load);

  /** Another repository starts afresh: its folders and texts are its own. */
  $effect(() => {
    if (!repository) return;
    untrack(() => {
      reading = { state: "reading" };
      keptAt = null;
      chosen = {};
      notes = {};
      answersFor = repository;
      folder = "";
      told = null;
      top = PAGE;
      void load();
    });
  });

  /** A choice narrows the list from its beginning. */
  function narrowed() {
    top = PAGE;
    told = null;
    void load();
  }

  /** Another part was chosen, here or by a link that led here. */
  $effect(() => {
    void part;
    untrack(() => {
      if (partAsked !== null && part !== partAsked) narrowed();
    });
  });

  let typing: ReturnType<typeof setTimeout> | undefined;
  let lookedFor = "";
  $effect(() => {
    const words = find.trim();
    clearTimeout(typing);
    if (words === lookedFor) return;
    typing = setTimeout(() => {
      lookedFor = words;
      narrowed();
    }, TYPING_MS);
    return () => clearTimeout(typing);
  });

  /** Opened by hand, it lets go of the line that says what the last press kept. */
  function show(text: Text | undefined, byHand = true) {
    if (!text) return;
    if (byHand) told = null;
    setFocus({ repository: repository ?? "", text: text.id });
    requestAnimationFrame(() =>
      document
        .querySelector(`main [data-text][aria-pressed="true"]`)
        ?.scrollIntoView({ block: "nearest" }),
    );
  }

  async function keep(given: Answers, words: string) {
    if (!open || !repository || saving || busy) return;
    const was = open;
    const next = stepped(texts, was.id, 1);
    saving = true;
    told = null;
    const answer = await judgeText(
      game.id,
      repository,
      was.id,
      was.hash,
      given,
      words.trim(),
    );
    saving = false;
    if (answer.state !== "done" || !answer.result.ok) {
      const reason =
        answer.state !== "done"
          ? answer.failure.detail
          : (answer.result.refusal ?? "");
      told = { ok: false, words: t("texts-failed", { reason }) };
      return;
    }
    delete chosen[was.id];
    delete notes[was.id];
    if (!answered(given)) {
      told = { ok: true, words: t("texts-taken-back", { id: was.id }) };
      await load();
      return;
    }
    settle(was, given, words.trim());
    told = {
      ok: true,
      words:
        stateAfter(given) === "wrong"
          ? t("texts-kept-wrong", { id: was.id })
          : t("texts-kept", { id: was.id }),
    };
    if (next && next.id !== was.id) show(next, false);
  }

  /** The answer just kept, shown without reading all the texts again: it leaves the list where that part no longer holds it. */
  function settle(was: Text, given: Answers, words: string) {
    if (reading.state !== "ready" || !reading.reading.data) return;
    const held = reading.reading.data;
    const state = stateAfter(given);
    held.states[was.state] = Math.max(0, (held.states[was.state] ?? 0) - 1);
    held.states[state] = (held.states[state] ?? 0) + 1;
    if (!folder && repository) heardTexts(game.id, repository, held);
    const states = statesOf(part);
    if (states.length > 0 && !states.includes(state)) {
      held.texts = held.texts.filter((text) => text.id !== was.id);
      held.total = Math.max(0, held.total - 1);
      return;
    }
    const text = held.texts.find((one) => one.id === was.id);
    if (!text) return;
    text.state = state;
    text.why = words;
    text.answers = {
      ...text.answers,
      [OWNER]: {
        by: OWNER,
        ...(given.true && { true: given.true }),
        ...(given.worth && { worth: given.worth }),
        ...(given.plain && { plain: given.plain }),
        note: words,
        text: was.hash,
        proof: "",
        time: new Date().toISOString(),
      },
    };
  }

  offerKeys({
    scope: "texts",
    inDialog: false,
    run: {
      "texts.next": () => show(stepped(texts, open?.id ?? null, 1)),
      "texts.previous": () => show(stepped(texts, open?.id ?? null, -1)),
      "texts.well": () => void keep(ALL_WELL, note),
    },
  });

  // Answers given to texts that are not kept yet.
  keepWhile(
    () =>
      saving || Object.keys(chosen).length > 0 || Object.keys(notes).length > 0,
  );
  type Begun = { answers?: Answers; note: string };
  keepEach<Begun>({
    scope: () => (answersFor === null ? null : `text/${answersFor}`),
    read: () => {
      const begun: Record<string, Begun> = {};
      for (const id of new Set([
        ...Object.keys(chosen),
        ...Object.keys(notes),
      ])) {
        const note = notes[id] ?? "";
        if (chosen[id] || note.trim())
          begun[id] = { note, ...(chosen[id] && { answers: chosen[id] }) };
      }
      return begun;
    },
    about: (id) => t("unfinished-text", { id }),
    words: ({ note }) => note,
    bring: (id, begun) => {
      delete chosen[id];
      delete notes[id];
      if (!begun) return;
      if (begun.answers) chosen[id] = begun.answers;
      if (begun.note) notes[id] = begun.note;
    },
    whole: (held): held is Begun =>
      isObject(held) &&
      typeof held.note === "string" &&
      (held.answers === undefined || isObject(held.answers)),
    focus: (text) => ({ repository: answersFor ?? "", text }),
  });
</script>

<div class="eyebrow accent">{t("texts-kicker")}</div>
<h1>{t("texts-title", { game: game.name })}</h1>
<p class="lead">{t("texts-lead")}</p>

<div aria-live="polite">
  {#if told}
    <p class={told.ok ? "told" : "told refused"} role="status">{told.words}</p>
  {/if}
</div>

{#if repositories.length === 0}
  <p class="lead">{t("codemap-no-repositories", { game: game.name })}</p>
{:else if repository}
  <div class="controls">
    {#if repositories.length > 1}
      <div
        class="toggles"
        role="group"
        aria-label={t("codehealth-repository-label")}
      >
        {#each repositories as name (name)}
          <button
            type="button"
            class="toggle"
            aria-pressed={name === repository}
            onclick={() => setFocus({ repository: name })}>{name}</button
          >
        {/each}
      </div>
    {/if}
    <button
      type="button"
      class="action"
      disabled={busy}
      onclick={() => void load(true)}
      >{busy
        ? t("codehealth-reading-again")
        : t("codehealth-read-again")}</button
    >
  </div>

  {#if reading.state === "reading"}
    <ProgressBar {progress} fallback={t("texts-reading")} />
    <Placeholder shape="rows" rows={6} />
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={load} />
  {:else if reading.reading.refusal !== null}
    <section class="panel" aria-labelledby="texts-off-title">
      <h2 id="texts-off-title">{t("texts-off-title", { repository })}</h2>
      <p class="code-text">{reading.reading.refusal}</p>
      <p class="small">{t("texts-off-how")}</p>
    </section>
  {:else if data}
    <div class="toggles parts" role="group" aria-label={t("texts-parts-label")}>
      {#each PARTS as one (one.id)}
        <button
          type="button"
          class="toggle"
          aria-pressed={part === one.id}
          onclick={() => setFocus({ show: one.id })}
          >{t(one.words, { count: countOf(data, one.id) })}</button
        >
      {/each}
    </div>
    <div class="controls">
      <label
        ><span class="small">{t("texts-finding-label")}</span>
        <select bind:value={finding} onchange={narrowed}>
          <option value="">{t("texts-finding-any")}</option>
          {#each Object.entries(data.findings) as [kind, count] (kind)}
            {@const words = findingWords(kind)}
            <option value={kind}
              >{t("texts-option", {
                name: words ? t(words) : kind,
                count,
              })}</option
            >
          {/each}
        </select></label
      >
      <label
        ><span class="small">{t("texts-folder-label")}</span>
        <select bind:value={folder} onchange={narrowed}>
          <option value="">{t("texts-folder-every")}</option>
          {#each foldersOf(data) as [name, count] (name)}
            <option value={name}>{t("texts-option", { name, count })}</option>
          {/each}
        </select></label
      >
    </div>
    <FilterBox bind:value={find} label={t("texts-find")} />
    {#if keptAt}
      <KeptNote kept={keptAt} {progress} fallback={t("texts-reading")} />
    {:else if busy}
      <ProgressBar {progress} fallback={t("texts-reading")} />
    {/if}
    {#if data.unread.length > 0}
      <p class="small muted">
        {t("texts-unread", {
          count: data.unread.length,
          files: data.unread
            .slice(0, 3)
            .map(([file]) => file)
            .join(", "),
        })}
      </p>
    {/if}

    {#if texts.length === 0}
      <p>
        {(part === "look" || part === "again") && !finding && !find.trim()
          ? t("texts-none-left")
          : t("texts-none-chosen")}
      </p>
    {:else}
      <p class="count">
        {t("texts-shown", { shown: texts.length, total: data.total })}
      </p>
      <div class="layout">
        <nav class="list" aria-label={t("texts-list-label")}>
          <ul>
            {#each texts as text (text.id)}
              <li>
                <button
                  type="button"
                  class="entry"
                  data-text
                  aria-pressed={open?.id === text.id}
                  onclick={() => show(text)}
                >
                  <span class="title">{beginning(text.text)}</span>
                  {#if text.findings.length > 0}
                    <span class="small seen"
                      >{text.findings
                        .map(({ kind }) => {
                          const words = findingWords(kind);
                          return words ? t(words) : kind;
                        })
                        .join(" · ")}</span
                    >
                  {/if}
                  {#if text.state !== "new"}
                    <span class="small state">{t(STATE_WORDS[text.state])}</span
                    >
                  {/if}
                </button>
              </li>
            {/each}
          </ul>
          {#if data.total > texts.length && top < MOST}
            <button
              type="button"
              class="action more"
              disabled={busy}
              onclick={() => {
                top = Math.min(MOST, top + PAGE);
                void load();
              }}>{t("texts-more")}</button
            >
          {/if}
        </nav>
        {#if open}
          {#key open.id}
            <TextView
              text={open}
              game={game.id}
              repository={repository ?? ""}
              {answers}
              {note}
              busy={saving || busy}
              onanswer={(question, said) => {
                if (open) chosen[open.id] = { ...answers, [question]: said };
              }}
              onnote={(words) => {
                if (open) notes[open.id] = words;
              }}
              onkeep={(given) => void keep(given, note)}
            />
          {/key}
        {/if}
      </div>
    {/if}
    <p class="muted how">{t("texts-how")}</p>
  {/if}
{/if}

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 8px 16px;
    margin-block-end: 10px;
  }

  .parts {
    margin-block-end: 10px;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  select {
    max-width: 100%;
    min-height: var(--control-min);
    padding: 6px 10px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .panel h2 {
    margin: 0 0 8px;
    font-size: 1.25rem;
  }

  .code-text {
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    overflow-wrap: anywhere;
  }

  .count {
    font-weight: 600;
  }

  .layout {
    display: grid;
    grid-template-columns: minmax(220px, 340px) minmax(0, 1fr);
    gap: 18px;
    align-items: start;
  }

  .list ul {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .entry {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    width: 100%;
    min-height: var(--control-min);
    padding: 6px 10px;
    font: inherit;
    text-align: start;
    color: var(--colour-text);
    background: transparent;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    cursor: pointer;
  }

  .entry[aria-pressed="true"] {
    background: var(--colour-surface-soft);
    border: 2px solid var(--colour-accent);
  }

  .title {
    overflow-wrap: anywhere;
  }

  .seen {
    color: var(--colour-text-muted);
  }

  .state {
    color: var(--colour-accent);
    font-weight: 600;
  }

  .more {
    margin-block-start: 8px;
  }

  .told {
    font-weight: 600;
    color: var(--colour-success);
    overflow-wrap: anywhere;
  }

  .told.refused {
    color: var(--colour-risk);
  }

  .how {
    margin-block-start: 14px;
  }

  @container window (max-width: 56.25rem) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }

    /* One under the other, the list keeps to a few rows so that the text stays near it. */
    .list ul {
      max-height: 40vh;
      overflow-y: auto;
    }
  }
</style>
