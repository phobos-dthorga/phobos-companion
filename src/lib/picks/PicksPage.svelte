<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { forgetAddresses } from "../media/addresses";
  import AskSession from "../notes/AskSession.svelte";
  import Unoffered from "../plugins/Unoffered.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import type { Failure } from "../shell/types";
  import { keyWords } from "../shortcuts/keys";
  import { keyFor } from "../shortcuts/state.svelte";
  import { answerPick, readPicks } from "./desktopClient";
  import PickView from "./PickView.svelte";
  import {
    allPicks,
    keyOf,
    nextWaiting,
    refusedFiles,
    stepped,
    wordsShown,
    answeredChoices,
    rankedAnswerFor,
    toggledChoice,
    NONE_REASONS,
    type Placed,
  } from "./presentation";
  import {
    ALL,
    NONE,
    TOP,
    type PicksList,
    type PickTry,
    type Use,
  } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";
  import { isObject, keepEach } from "../unfinished/keepUnfinished.svelte";

  const { here, setFocus, offerKeys, keepWhile, readsAgain, locked } =
    thisPage();

  /**
   * Picks (0.55.0; the owner, 23 Nov 2026: "Go ahead and build the picks page"): every picture and sound a repository's art tools
   * offered for the owner to choose from, waiting ones first. One is open at a time, its tries stepped through with J and K, the
   * try in focus against the one in use with the code viewer's views; a press keeps the pick through the kit, and the next waiting
   * pick opens. A session applies the pick; the page changes nothing else.
   */
  type Reading =
    | { state: "reading" }
    | { state: "ready"; list: PicksList }
    | { state: "failed"; failure: Failure };

  let reading = $state<Reading>({ state: "reading" });
  let busy = $state(false);
  let told = $state<{ ok: boolean; words: string } | null>(null);
  /** The try in focus for each pick, by its key. */
  let tryOf = $state<Record<string, string>>({});
  /**
   * What the owner has typed for each pick, by its key, until it is kept (0.76.1; the owner, 24 Nov 2026: one of three comments
   * was lost). Held here rather than in the pick's view, so moving to another pick and back keeps it, and the keyboard's "pick"
   * and "none of these" send it as the buttons do; they used to send nothing.
   */
  let wordsOf = $state<Record<string, string>>({});
  /**
   * The tries the owner has chosen for each pick, best first, and what they mean, by its key, until kept (0.203.0; the owner, 22
   * Dec 2026: "the ability to choose multiple things", "the ability to rank those multiple choices, too"). Until touched, a pick
   * shows the choices its answer holds.
   */
  let choicesOf = $state<Record<string, string[]>>({});
  let useOf = $state<Record<string, Use>>({});

  /** The words typed for the pick open now. */
  function typed(): string {
    return chosen ? (wordsOf[keyOf(chosen)] ?? "") : "";
  }

  const placed = $derived(
    reading.state === "ready" ? allPicks(reading.list) : [],
  );
  const chosen = $derived(
    placed.find((p) => keyOf(p) === here().focus.pick) ?? placed[0] ?? null,
  );
  const focus = $derived.by((): PickTry | null => {
    if (!chosen) return null;
    const tries = chosen.pick.tries;
    return (
      tries.find((found) => found.id === tryOf[keyOf(chosen)]) ??
      tries[0] ??
      null
    );
  });

  const choices = $derived(
    chosen ? (choicesOf[keyOf(chosen)] ?? answeredChoices(chosen.pick)) : [],
  );
  const used = $derived(
    chosen ? (useOf[keyOf(chosen)] ?? chosen.pick.answer?.use ?? TOP) : TOP,
  );

  /** The try in focus put into the choices, or taken out (the key A, and the button under the tries). */
  function toggleFocus() {
    if (!chosen || !focus || !focus.there) return;
    choicesOf[keyOf(chosen)] = toggledChoice(choices, focus.id);
  }

  /** What the main press sends: the choices when there are any, else the try in focus. */
  function pressed(): string[] {
    return choices.length > 0 ? choices : focus?.there ? [focus.id] : [];
  }

  async function load() {
    const answer = await readPicks();
    // A try exported again keeps its name: what was kept by name is let go, so every picture is read afresh (0.174.2).
    forgetAddresses();
    reading =
      answer.state === "ready"
        ? { state: "ready", list: answer.list }
        : { state: "failed", failure: answer.failure };
  }

  /**
   * Opens a pick. Opened by hand, it lets go of the last "Kept" line (0.69.2; the owner's screen note of 23 Nov 2026: a line
   * naming the pick before, shown over another, read as the wrong name tied to the sound). The move to the next waiting pick
   * after a press keeps it, as it says what the press did.
   */
  function open(next: Placed | undefined, byHand = true) {
    if (!next) return;
    if (byHand) told = null;
    setFocus({ pick: keyOf(next) });
  }

  function stepPick(step: 1 | -1) {
    open(stepped(placed, chosen ? placed.indexOf(chosen) : -1, step));
  }

  function stepTry(step: 1 | -1) {
    if (!chosen || !focus) return;
    const tries = chosen.pick.tries;
    const next = stepped(tries, tries.indexOf(focus), step);
    if (next) tryOf[keyOf(chosen)] = next.id;
  }

  /** "None of these" with no words yet asks what was wrong first, with quick reasons and a way to skip (0.96.0). */
  let askingWhy = $state(false);

  function choose(picks: string[], words: string) {
    if (picks[0] === NONE && !words.trim() && !askingWhy) {
      askingWhy = true;
      return;
    }
    askingWhy = false;
    void keep(picks, words);
  }

  async function keep(picks: string[], words: string) {
    if (!chosen || busy || picks.length === 0) return;
    const was = chosen;
    const sent = rankedAnswerFor(was.pick, picks);
    if (!sent) {
      told = { ok: false, words: t("picks-one-card-only") };
      return;
    }
    const meant = picks.length > 1 ? used : TOP;
    busy = true;
    told = null;
    askingWhy = false;
    const answer = await answerPick(
      was.repository,
      sent.id,
      sent.picks,
      meant,
      words,
    );
    busy = false;
    if (answer.state !== "done" || !answer.result.ok) {
      const reason =
        answer.state !== "done"
          ? answer.failure.detail
          : (answer.result.refusal ?? "");
      told = { ok: false, words: t("picks-failed", { reason }) };
      return;
    }
    const labelOf = (pick: string) =>
      was.pick.tries.find((found) => found.id === pick)?.label ?? pick;
    // Say what was kept, the words with it (0.76.1); the list below is read back from the kept file, so it shows they were saved.
    const kept = wordsShown(words);
    told = {
      ok: true,
      words:
        (picks[0] === NONE
          ? t("picks-done-none", { title: was.pick.title })
          : picks.length > 1
            ? t("picks-done-ranked", {
                title: was.pick.title,
                labels: picks.map(labelOf).join(", "),
                use: meant,
              })
            : t("picks-done", {
                title: was.pick.title,
                label: labelOf(picks[0]),
              })) + (kept ? " " + t("picks-done-words", { words: kept }) : ""),
    };
    delete wordsOf[keyOf(was)];
    delete choicesOf[keyOf(was)];
    delete useOf[keyOf(was)];
    await load();
    open(nextWaiting(placed, keyOf(was)), false);
  }

  onMount(() => {
    void load();
  });
  readsAgain(["everywhere", "own"], load);
  offerKeys({
    scope: "picks",
    inDialog: false,
    run: {
      "picks.next-try": () => stepTry(1),
      "picks.previous-try": () => stepTry(-1),
      "picks.next-pick": () => stepPick(1),
      "picks.previous-pick": () => stepPick(-1),
      "picks.choose": () => void keep(pressed(), typed()),
      "picks.none": () => choose([NONE], typed()),
      "picks.add-choice": () => toggleFocus(),
    },
  });

  /** The key that picks the try in focus, as the lead names it (0.148.0: Ctrl + Enter, or Alt + C with easier keys). */
  const chooseKey = $derived(keyFor("picks.choose"));

  // Choices made and words typed that are not kept yet.
  keepWhile(
    () =>
      busy ||
      Object.keys(choicesOf).length > 0 ||
      Object.values(wordsOf).some((words) => words.trim() !== ""),
  );
  type Begun = { words: string; choices?: string[]; use?: Use };
  const isBegun = (held: unknown): held is Begun =>
    isObject(held) &&
    typeof held.words === "string" &&
    (held.use === undefined || held.use === TOP || held.use === ALL) &&
    (held.choices === undefined ||
      (Array.isArray(held.choices) &&
        held.choices.every((one) => typeof one === "string")));
  keepEach<Begun>({
    scope: () => "pick",
    read: () => {
      const begun: Record<string, Begun> = {};
      for (const key of new Set([
        ...Object.keys(wordsOf),
        ...Object.keys(choicesOf),
        ...Object.keys(useOf),
      ])) {
        const words = wordsOf[key] ?? "";
        const choices = choicesOf[key];
        const use = useOf[key];
        if (words.trim() || choices || use)
          begun[key] = {
            words,
            ...(choices && { choices }),
            ...(use && { use }),
          };
      }
      return begun;
    },
    about: (key) =>
      t("unfinished-pick", {
        title: placed.find((one) => keyOf(one) === key)?.pick.title ?? key,
      }),
    words: ({ words }) => words,
    bring: (key, begun) => {
      delete wordsOf[key];
      delete choicesOf[key];
      delete useOf[key];
      if (!begun) return;
      wordsOf[key] = begun.words;
      if (begun.choices) choicesOf[key] = begun.choices;
      if (begun.use) useOf[key] = begun.use;
    },
    whole: isBegun,
    focus: (pick) => ({ pick }),
  });
</script>

<div class="eyebrow accent">{t("picks-kicker")}</div>
<h1>{t("picks-title")}</h1>
<p class="lead">
  {chooseKey
    ? t("picks-lead-key", { key: keyWords(chooseKey) })
    : t("picks-lead-plain")}
</p>

<div aria-live="polite">
  {#if told}
    <p class={told.ok ? "told" : "told refused"} role="status">{told.words}</p>
  {/if}
  {#if reading.state === "ready" && (reading.list.settledByItself?.length ?? 0) > 0}
    <p class="told" role="status">
      {t("picks-settled-by-itself", {
        count: reading.list.settledByItself?.length ?? 0,
        names: (reading.list.settledByItself ?? []).join(", "),
      })}
    </p>
  {/if}
</div>

<!-- 0.233.0: what was made to pick from and could not be offered here. -->
<Unoffered />

{#if askingWhy && chosen}
  <section class="why" aria-labelledby="picks-why-title">
    <h2 id="picks-why-title">{t("picks-why-title")}</h2>
    <p class="small">{t("picks-why-body")}</p>
    <div class="reasons">
      {#each NONE_REASONS as reason (reason)}
        <button
          type="button"
          class="action"
          disabled={busy || locked()}
          onclick={() => void keep([NONE], t(reason))}>{t(reason)}</button
        >
      {/each}
      <button
        type="button"
        class="action"
        disabled={busy || locked()}
        onclick={() => void keep([NONE], "")}>{t("picks-why-skip")}</button
      >
      <button type="button" class="action" onclick={() => (askingWhy = false)}
        >{t("picks-why-back")}</button
      >
    </div>
  </section>
{/if}

{#if reading.state === "ready"}
  <!-- 0.196.2: a repository whose picks file the kit refused says so on its own line; every other repository's picks show. -->
  {#each refusedFiles(reading.list) as found (found.repository)}
    <section
      class="panel-part refused-file"
      data-ask
      aria-labelledby={`picks-refused-${found.repository}`}
    >
      <h2 id={`picks-refused-${found.repository}`}>{found.repository}</h2>
      <p class="problem">
        {t("picks-refused", { repository: found.repository })}
      </p>
      <p>{t("picks-refused-safe")}</p>
      <p>{t("picks-refused-next", { repository: found.repository })}</p>
      <div class="buttons">
        <AskSession
          about={t("picks-refused-ask", { repository: found.repository })}
          question={t("picks-refused-ask-question")}
        />
      </div>
      <details>
        <summary>{t("failure-details")}</summary>
        <pre>{found.refusal}</pre>
      </details>
    </section>
  {/each}
{/if}

{#if reading.state === "reading"}
  <p class="muted">{t("picks-reading")}</p>
  <Placeholder shape="rows" />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else if placed.length === 0}
  {#if refusedFiles(reading.list).length === 0}
    <p class="muted">{t("picks-none-waiting")}</p>
  {/if}
{:else}
  <p class="count">
    {reading.list.waiting > 0
      ? t("picks-waiting", { count: reading.list.waiting })
      : t("picks-all-answered")}
  </p>
  <div class="layout">
    <nav class="list" aria-label={t("picks-list-label")}>
      <ul>
        {#each placed as entry (keyOf(entry))}
          <li>
            <button
              type="button"
              class="entry"
              aria-pressed={chosen !== null && keyOf(chosen) === keyOf(entry)}
              onclick={() => open(entry)}
            >
              <span class="title">{entry.pick.title}</span>
              {#if (entry.pick.cards ?? 0) > 1}
                <span class="muted small"
                  >{t("picks-one-file", { count: entry.pick.cards ?? 0 })}</span
                >
              {/if}
              <span class="muted small"
                >{entry.repository} · {entry.pick.kind === "picture"
                  ? t("picks-kind-picture")
                  : t("picks-kind-sound")}</span
              >
              <span class={entry.pick.answer ? "state done" : "state"}
                >{entry.pick.answer
                  ? t("picks-state-answered")
                  : t("picks-state-waiting")}</span
              >
              {#if wordsShown(entry.pick.answer?.words)}
                <span class="said small"
                  >“{wordsShown(entry.pick.answer?.words)}”</span
                >
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    </nav>
    {#if chosen && focus}
      <PickView
        placed={chosen}
        {focus}
        busy={busy || locked()}
        bind:words={
          typed,
          (value) => {
            if (chosen) wordsOf[keyOf(chosen)] = value;
          }
        }
        {choices}
        {used}
        onfocus={(found) => {
          if (chosen) tryOf[keyOf(chosen)] = found.id;
        }}
        onchoices={(next) => {
          if (chosen) choicesOf[keyOf(chosen)] = next;
        }}
        onuse={(next) => {
          if (chosen) useOf[keyOf(chosen)] = next;
        }}
        onpick={(picks, words) => choose(picks, words)}
      />
    {/if}
  </div>
{/if}
<p class="muted how">{t("picks-how")}</p>

<style>
  .why {
    max-width: 80ch;
    margin-bottom: 14px;
    padding: 10px 14px;
    background: var(--colour-surface-raised);
    border-inline-start: 3px solid var(--colour-accent);
  }

  .why h2 {
    margin: 0 0 4px;
    font-size: var(--type-body);
  }

  .reasons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .count {
    font-weight: 600;
  }

  .refused-file {
    max-width: 80ch;
    margin-bottom: 14px;
    border-color: var(--colour-risk);
  }

  .refused-file h2 {
    margin: 0 0 4px;
    font-size: var(--type-body);
  }

  .refused-file .problem {
    color: var(--colour-risk);
    font-weight: 600;
  }

  .refused-file p + p {
    margin-top: 6px;
  }

  .refused-file .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }

  .refused-file details {
    margin-top: 8px;
    font-size: var(--type-small);
  }

  .refused-file summary {
    min-height: var(--control-min);
    display: flex;
    align-items: center;
    cursor: pointer;
  }

  .refused-file pre {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
  }

  .layout {
    display: grid;
    grid-template-columns: minmax(200px, 280px) minmax(0, 1fr);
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
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .small {
    font-size: var(--type-small);
  }

  .state {
    font-size: var(--type-caption);
    color: var(--colour-accent);
  }

  .state.done {
    color: var(--colour-success);
  }

  /* The owner's words with an answered pick (0.76.1): read back from the kept answers, so they show they were saved. */
  .said {
    color: var(--colour-text-muted);
    font-style: italic;
    overflow-wrap: anywhere;
  }

  .told {
    font-weight: 600;
    color: var(--colour-success);
  }

  .told.refused {
    color: var(--colour-risk);
  }

  @container window (max-width: 56.25rem) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
