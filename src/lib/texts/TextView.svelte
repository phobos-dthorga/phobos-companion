<script lang="ts">
  import OpenInEditor from "../editors/OpenInEditor.svelte";
  import { t } from "../i18n/runtime";
  import { nameOf } from "../notes/notes";
  import AskSession from "../notes/AskSession.svelte";
  import { formatWhen } from "../shell/dates";
  import {
    ALL_WELL,
    answered,
    NOTHING_SAID,
    OWNER,
    QUESTIONS,
    said,
    SAID_WORDS,
    STATE_WORDS,
  } from "./presentation";
  import type { Answers, Kept, Question, Said, Text } from "./types";

  /**
   * One text: what a player reads, what was seen in it, the code or data that shows whether it is true, the three questions with a
   * note, and everything that was said of it before.
   */
  let {
    text,
    game,
    repository,
    answers,
    note,
    busy,
    onanswer,
    onnote,
    onkeep,
  }: {
    text: Text;
    /** The game and repository the text is in, for Open in your editor (0.147.0). */
    game: string;
    repository: string;
    answers: Answers;
    note: string;
    busy: boolean;
    onanswer: (question: Question, said: Said) => void;
    onnote: (words: string) => void;
    onkeep: (given: Answers) => void;
  } = $props();

  const CHOICES: Said[] = ["yes", "no", "unsure"];
  const earlier = $derived(said(text));

  function answersOf(kept: Kept): string {
    return QUESTIONS.filter(({ id }) => kept[id])
      .map(({ id, words }) =>
        t("texts-said-one", {
          question: t(words),
          answer: t(SAID_WORDS[kept[id] as Said]),
        }),
      )
      .join(" · ");
  }
</script>

<article class="text" data-ask aria-labelledby="texts-open-title">
  <h2 id="texts-open-title">{text.id}</h2>
  <p class="small muted where">
    {text.file}:{text.line} · {t(STATE_WORDS[text.state])}{text.why
      ? ` · ${text.why}`
      : ""}
  </p>
  <OpenInEditor
    place={repository
      ? { game, repository, file: text.file, line: text.line }
      : null}
    keyed
  />
  <blockquote>{text.text}</blockquote>

  {#if text.findings.length > 0}
    <h3>{t("texts-seen-title")}</h3>
    <ul class="seen">
      {#each text.findings as found (found.kind + found.words)}
        <li>{found.words}</li>
      {/each}
    </ul>
  {/if}

  <section class="answer" aria-labelledby="texts-answer-title">
    <h3 id="texts-answer-title">{t("texts-answer-title")}</h3>
    {#each QUESTIONS as question (question.id)}
      <fieldset>
        <legend
          ><span class="asked">{t(question.words)}</span>
          <span class="small muted">{t(question.how)}</span></legend
        >
        <div class="choices">
          {#each CHOICES as choice (choice)}
            <label class="choice">
              <input
                type="radio"
                name={`texts-${question.id}`}
                value={choice}
                checked={answers[question.id] === choice}
                onchange={() => onanswer(question.id, choice)}
              />
              <span>{t(SAID_WORDS[choice])}</span>
            </label>
          {/each}
        </div>
      </fieldset>
    {/each}
    <label class="small" for="texts-note">{t("texts-note")}</label>
    <textarea
      id="texts-note"
      rows="2"
      maxlength="2000"
      value={note}
      oninput={(event) => onnote(event.currentTarget.value)}></textarea>
    <div class="foot">
      <button
        type="button"
        class="action"
        disabled={busy || !answered(answers)}
        onclick={() => onkeep(answers)}
        >{busy ? t("texts-saving") : t("texts-keep")}</button
      >
      <button
        type="button"
        class="action"
        disabled={busy}
        onclick={() => onkeep(ALL_WELL)}>{t("texts-well")}</button
      >
      {#if text.answers[OWNER]}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={() => onkeep(NOTHING_SAID)}>{t("texts-take-back")}</button
        >
      {/if}
      <AskSession
        about={t("texts-ask", { id: nameOf(text.id) })}
        question={t("texts-ask-question")}
      />
    </div>
  </section>

  <h3>{t("texts-proof-title")}</h3>
  {#if text.proof.length === 0}
    <p>{t("texts-proof-none")}</p>
  {:else}
    {#if text.fromPieces}
      <p class="small muted">{t("texts-proof-pieces")}</p>
    {/if}
    {#each text.proof as place (`${place.file}:${place.line}`)}
      <div class="place">
        <div class="where">
          {place.file}:{place.line}
          <OpenInEditor
            place={repository
              ? { game, repository, file: place.file, line: place.line }
              : null}
          />
        </div>
        <pre><code>{place.lines.join("\n")}</code></pre>
      </div>
    {/each}
    {#if text.asks > text.proof.length}
      <p class="small muted">
        {t("texts-proof-more", { count: text.asks - text.proof.length })}
      </p>
    {/if}
  {/if}

  {#if earlier.length > 0}
    <h3>{t("texts-said-title")}</h3>
    <ul class="said">
      {#each earlier as kept (kept.by)}
        <li>
          <strong
            >{kept.by === OWNER
              ? t("texts-said-you")
              : kept.by.replace(/^agent:/, "")}</strong
          >
          <span class="small muted">{formatWhen(kept.time)}</span>
          <div>{answersOf(kept)}</div>
          {#if kept.note}<div>{kept.note}</div>{/if}
          {#if kept.against}
            <div class="small where">
              {t("texts-said-against", { place: kept.against })}
            </div>
          {/if}
          {#if kept.old}
            <div class="small muted">{t("texts-said-old")}</div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</article>

<style>
  .text {
    min-width: 0;
    padding: 16px 20px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  h2 {
    margin: 0 0 4px;
    font-size: 1.125rem;
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 16px 0 6px;
    font-size: 1rem;
    font-weight: 600;
  }

  blockquote {
    max-width: 80ch;
    margin: 10px 0;
    padding: 10px 14px;
    font-size: 1.125rem;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--colour-surface-soft);
    border-inline-start: 3px solid var(--colour-accent);
  }

  .where,
  pre {
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    overflow-wrap: anywhere;
  }

  .answer {
    margin-block-start: 16px;
    padding: 4px 14px 14px;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  fieldset {
    margin: 0 0 8px;
    padding: 0;
    border: none;
    min-width: 0;
  }

  .asked {
    font-weight: 600;
    margin-inline-end: 6px;
  }

  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 8px;
  }

  .choice {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 96px;
    min-height: var(--control-min);
    padding: 4px 12px;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    cursor: pointer;
  }

  .choice:has(input:checked) {
    background: var(--colour-surface-soft);
    border-color: var(--colour-accent);
  }

  .choice input {
    flex: none;
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: var(--colour-accent);
  }

  textarea {
    display: block;
    width: 100%;
    margin-top: 4px;
    padding: 8px 10px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    resize: vertical;
  }

  .foot {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    margin-top: 10px;
  }

  .place {
    margin-block-end: 10px;
  }

  pre {
    margin: 4px 0 0;
    padding: 8px 12px;
    font-size: var(--type-small);
    white-space: pre-wrap;
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .seen,
  .said {
    margin: 0;
    padding-inline-start: 20px;
  }

  .said li {
    margin-block-end: 8px;
  }
</style>
