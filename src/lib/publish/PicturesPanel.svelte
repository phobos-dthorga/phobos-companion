<script lang="ts">
  import { onDestroy, onMount, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { openDialog } from "../navigation/navigation.svelte";
  import { readShot } from "../gamefiles/shots";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import { heard, started, type ProgressState } from "../shell/progress";
  import type { Failure } from "../shell/types";
  import CardsForm from "./CardsForm.svelte";
  import NightQueue from "./NightQueue.svelte";
  import {
    acceptPictures,
    drawPictures,
    readPictures,
    writePictureText,
  } from "./desktopClient";
  import {
    cardsOf,
    findingWords,
    previewed,
    readable,
    split,
    textToWrite,
    type PictureCard,
    type PicturesReading,
  } from "./pictures";
  import { thisPage } from "../shell/thisPage.svelte";
  import { keptUnder } from "../unfinished/unfinished.svelte";
  import { cardsKey } from "./cardsForm";

  const { offerKeys, keepWhile, readsAgain } = thisPage();

  /**
   * The Pictures tab (0.177.0; the owner's cards of 14 Dec 2026, "the full tab"): each card of the mod's card list with its picture
   * as it is now and, once drawn, the new one beside it. Draw writes only into the tools' own preview folder; Use the new pictures
   * puts them in the repository, on a yes. Presentation only: the host runs the kit.
   */
  let {
    game,
    repository,
    mod,
    disabled,
    again = 0,
    atWork = false,
    onbusy,
  }: {
    game: string;
    repository: string;
    mod: string;
    disabled: boolean;
    /** Goes up when a press on the page is done. */
    again?: number;
    /** The page is at work, so nothing is read beside it. */
    atWork?: boolean;
    onbusy: (value: boolean) => void;
  } = $props();

  let reading = $state<PicturesReading | null>(null);
  let working = $state<ProgressState | null>(null);
  let failure = $state<Failure | null>(null);
  let message = $state("");
  let asking = $state<string[] | null>(null);
  /** The cards whose words Write the text would write, while its question is open (0.179.0); empty means every one. */
  let askingText = $state<string[] | null>(null);
  /** Whether the card form shows in place of the pictures (0.178.0): at once where changes to it wait to be saved (0.248.0). */
  // svelte-ignore state_referenced_locally
  let editing = $state(keptUnder(cardsKey(game, repository, mod)).length > 0);
  /** Each shown picture's address, by its path and the reading it came with, so a redrawn picture is read again. */
  let shown = $state<Record<string, string | "failed">>({});
  let generation = $state(0);

  const cards = $derived(cardsOf(reading));
  const ready = $derived(previewed(reading));
  const unwritten = $derived(textToWrite(reading));
  const totals = $derived(reading?.check?.totals ?? null);

  function start(words: string) {
    onbusy(true);
    failure = null;
    message = "";
    working = started(words);
  }
  function finish() {
    working = null;
    onbusy(false);
  }
  function hear(progress: Parameters<typeof heard>[1]) {
    if (working) working = heard(working, progress);
  }
  function forget() {
    for (const address of Object.values(shown))
      if (address !== "failed") URL.revokeObjectURL(address);
    shown = {};
  }
  function take(next: PicturesReading) {
    forget();
    generation += 1;
    reading = next;
    for (const card of cardsOf(next)) {
      if (card.current) void show(card.current);
      if (card.preview) void show(card.preview);
    }
  }
  function key(path: string): string {
    return `${generation}|${path}`;
  }
  async function show(path: string) {
    const at = generation;
    const answer = await readShot(path);
    if (at !== generation) return;
    shown = {
      ...shown,
      [key(path)]:
        answer.state === "ready"
          ? URL.createObjectURL(new Blob([answer.bytes as BlobPart]))
          : "failed",
    };
  }
  async function load() {
    start(t("publish-pictures-reading"));
    const answer = await readPictures(game, repository, mod, hear);
    if (answer.state === "ready") take(answer.value);
    else failure = answer.failure;
    finish();
  }
  async function draw() {
    start(t("publish-pictures-drawing"));
    const answer = await drawPictures(game, repository, mod, hear);
    if (answer.state === "ready") {
      take(answer.value.reading);
      message = answer.value.press.ok
        ? t("publish-pictures-drawn", {
            count: previewed(answer.value.reading).length,
          })
        : (answer.value.press.refusal ?? t("publish-pictures-not-drawn"));
    } else failure = answer.failure;
    finish();
  }
  async function accept(chosen: string[]) {
    asking = null;
    start(t("publish-pictures-accepting"));
    const answer = await acceptPictures(game, repository, mod, chosen);
    if (answer.state === "ready") {
      take(answer.value.reading);
      message = answer.value.press.ok
        ? t("publish-pictures-accepted", {
            count: chosen.length || ready.length,
          })
        : (answer.value.press.refusal ?? t("publish-pictures-not-accepted"));
    } else failure = answer.failure;
    finish();
  }
  async function writeText(chosen: string[]) {
    askingText = null;
    start(t("publish-pictures-text-writing"));
    const answer = await writePictureText(game, repository, mod, chosen);
    if (answer.state === "ready") {
      take(answer.value.reading);
      message = answer.value.press.ok
        ? t("publish-pictures-text-written", {
            count: chosen.length || unwritten.length,
          })
        : (answer.value.press.refusal ??
          t("publish-pictures-text-not-written"));
    } else failure = answer.failure;
    finish();
  }
  const TEXT_STATE: Record<string, string> = {
    same: "publish-pictures-text-same",
    differs: "publish-pictures-text-differs",
    missing: "publish-pictures-text-missing",
    "no-picture": "publish-pictures-text-no-picture",
    "no-page": "publish-pictures-text-no-page",
  };
  function open(path: string, name: string) {
    openDialog({ kind: "picture", path, name, taken: 0 });
  }
  function heading(card: PictureCard): string {
    return card.title ?? card.card ?? card.file;
  }

  onMount(() => {
    void load();
  });
  // Read again (0.217.0): the card form and the words typed for the night queue are kept apart from it, so they stay.
  function readAgain() {
    return working !== null || atWork ? undefined : load();
  }
  readsAgain(["repositories"], readAgain);
  // A press on the page that is done says so by a new number: the same reading again.
  let last = untrack(() => again);
  $effect(() => {
    if (again === last) return;
    last = again;
    untrack(() => void readAgain());
  });
  onDestroy(forget);
  offerKeys({
    scope: "publish",
    inDialog: false,
    run: {
      "publish.pictures-draw": () => {
        if (!disabled && reading?.list) void draw();
      },
      "publish.pictures-accept": () => {
        if (!disabled && ready.length) asking = [];
      },
      "publish.pictures-write-text": () => {
        if (!disabled && unwritten.length) askingText = [];
      },
    },
  });

  // Pictures being drawn or put in place.
  keepWhile(() => working !== null);
</script>

{#snippet picture(path: string | null, label: string, empty: string)}
  <figure>
    <figcaption>{label}</figcaption>
    {#if path && shown[key(path)] && shown[key(path)] !== "failed"}
      <button
        type="button"
        class="picture"
        aria-label={t("publish-pictures-open", { name: label })}
        onclick={() => open(path, label)}
        ><img src={shown[key(path)]} alt="" /></button
      >
    {:else if path && shown[key(path)] === "failed"}
      <p class="muted">{t("publish-pictures-unreadable")}</p>
    {:else if path}
      <p class="muted">{t("publish-pictures-loading")}</p>
    {:else}
      <p class="muted">{empty}</p>
    {/if}
  </figure>
{/snippet}

{#snippet words(lines: string[])}
  <div class="words">
    {#each readable(lines) as line}
      {#if line.kind === "heading"}
        <p class="words-heading">{line.words}</p>
      {:else if line.kind === "bullet"}
        <p class="words-line"><strong>{line.lead}</strong> {line.rest}</p>
      {:else}
        <p class="words-line">{line.words}</p>
      {/if}
    {/each}
  </div>
{/snippet}

<section aria-label={t("publish-pictures-title")}>
  <h3>{t("publish-pictures-title")}</h3>
  <p>{t("publish-pictures-how")}</p>
  {#if failure}<FailurePanel {failure} onretry={load} />{/if}
  {#if working}<ProgressBar
      progress={working}
      fallback={t("publish-pictures-reading")}
    />{/if}
  {#if message}<p role="status">{message}</p>{/if}
  {#if reading && !reading.list}
    <p>{t("publish-pictures-no-list")}</p>
  {:else if editing}
    <CardsForm
      {game}
      {repository}
      {mod}
      {disabled}
      {onbusy}
      onsaved={(next, words) => {
        take(next);
        message = words;
        editing = false;
      }}
      onclose={() => (editing = false)}
    />
  {:else if reading?.check && totals}
    <p>
      {t("publish-pictures-summary", {
        list: reading.list ?? "",
        stale: totals.stale,
        pictures: totals.pictures,
        tiles: totals.emptyTiles,
      })}
    </p>
    {#if unwritten.length}
      <p>{t("publish-pictures-text-summary", { count: unwritten.length })}</p>
    {/if}
    <p class="muted">{t("publish-pictures-commit")}</p>
    <p class="muted">{t("publish-pictures-text-how")}</p>
    <div class="buttons">
      <button class="action" type="button" {disabled} onclick={draw}
        >{t("publish-pictures-draw")}</button
      >
      <button
        class="action strong"
        type="button"
        disabled={disabled || ready.length === 0}
        onclick={() => (asking = [])}>{t("publish-pictures-accept-all")}</button
      >
      <button
        class="action"
        type="button"
        disabled={disabled || unwritten.length === 0}
        onclick={() => (askingText = [])}
        >{t("publish-pictures-text-all")}</button
      >
      <button
        class="action"
        type="button"
        {disabled}
        onclick={() => {
          message = "";
          editing = true;
        }}>{t("publish-pictures-edit")}</button
      >
      <button class="action" type="button" {disabled} onclick={load}
        >{t("publish-pictures-read-again")}</button
      >
    </div>
    <NightQueue
      {game}
      {repository}
      {mod}
      {disabled}
      {reading}
      onbusy={(value) => {
        if (value) start(t("publish-pictures-night-sending"));
        else finish();
      }}
      ontake={(next, words) => {
        take(next);
        message = words;
      }}
    />
    <ol class="cards">
      {#each cards as card (card.file)}
        {@const parts = split(card)}
        <li>
          <h4>
            {heading(card)}
            <span class={card.stale ? "chip stale" : "chip"}
              >{card.stale
                ? t("publish-pictures-out-of-date")
                : t("publish-pictures-matches")}</span
            >
          </h4>
          <p class="muted">
            {card.drawn
              ? t("publish-pictures-drawn-on", {
                  date: card.drawn,
                  file: card.file,
                })
              : card.file}
          </p>
          {#if parts.stale.length || parts.hints.length}
            <ul class="findings">
              {#each parts.stale as finding}
                {@const words = findingWords(finding.kind)}
                <li>
                  <strong>{words ? t(words) : finding.kind}:</strong>
                  {finding.detail}
                </li>
              {/each}
              {#each parts.hints as finding}
                {@const words = findingWords(finding.kind)}
                <li class="muted">
                  {words ? t(words) : finding.kind}: {finding.detail}
                </li>
              {/each}
            </ul>
          {/if}
          <div class="pair">
            {@render picture(
              card.current,
              t("publish-pictures-now"),
              t("publish-pictures-none-now"),
            )}
            {@render picture(
              card.preview,
              t("publish-pictures-new"),
              t("publish-pictures-none-new"),
            )}
          </div>
          {#if card.text}
            {@const text = card.text}
            <div class="text">
              <h5>
                {t("publish-pictures-text-heading")}
                <span class={text.state === "same" ? "chip" : "chip stale"}
                  >{t(TEXT_STATE[text.state])}</span
                >
              </h5>
              {#if text.state !== "no-picture" && text.state !== "no-page"}
                {@render words(text.wanted)}
              {/if}
              {#if text.state === "differs" && text.onPage}
                <details>
                  <summary>{t("publish-pictures-text-now")}</summary>
                  {@render words(text.onPage)}
                </details>
              {/if}
              {#if card.card && (text.state === "differs" || text.state === "missing")}
                <div class="buttons">
                  <button
                    class="action"
                    type="button"
                    {disabled}
                    aria-label={t("publish-pictures-text-one-label", {
                      name: heading(card),
                    })}
                    onclick={() => (askingText = [card.card as string])}
                    >{t("publish-pictures-text-one")}</button
                  >
                </div>
              {/if}
            </div>
          {/if}
          {#if card.card && card.preview}
            <div class="buttons">
              <button
                class="action"
                type="button"
                {disabled}
                aria-label={t("publish-pictures-accept-one-label", {
                  name: heading(card),
                })}
                onclick={() => (asking = [card.card as string])}
                >{t("publish-pictures-accept-one")}</button
              >
            </div>
          {/if}
        </li>
      {/each}
    </ol>
  {/if}
</section>
{#if asking}
  <WindowDialog
    kicker={t("publish-pictures-title")}
    title={t("publish-pictures-accept-question")}
    closeLabel={t("publish-cancel")}
    onclose={() => (asking = null)}
    width={640}
    height="fit-content"
  >
    <p>
      {t("publish-pictures-accept-body", {
        count: asking.length || ready.length,
        list: reading?.list ?? "",
      })}
    </p>
    <div class="buttons">
      <button
        class="action strong"
        type="button"
        onclick={() => accept(asking ?? [])}
        >{t("publish-pictures-confirm")}</button
      ><button class="action" type="button" onclick={() => (asking = null)}
        >{t("publish-cancel")}</button
      >
    </div>
  </WindowDialog>
{/if}

{#if askingText}
  <WindowDialog
    kicker={t("publish-pictures-title")}
    title={t("publish-pictures-text-question")}
    closeLabel={t("publish-cancel")}
    onclose={() => (askingText = null)}
    width={640}
    height="fit-content"
  >
    <p>
      {t("publish-pictures-text-body", {
        count: askingText.length || unwritten.length,
        list: reading?.list ?? "",
      })}
    </p>
    <div class="buttons">
      <button
        class="action strong"
        type="button"
        onclick={() => writeText(askingText ?? [])}
        >{t("publish-pictures-text-confirm")}</button
      ><button class="action" type="button" onclick={() => (askingText = null)}
        >{t("publish-cancel")}</button
      >
    </div>
  </WindowDialog>
{/if}

<style>
  .text {
    margin: 12px 0;
  }
  .text h5 {
    margin: 0 0 4px;
    font-size: 1em;
  }
  .words {
    padding: 8px 12px;
    border-inline-start: 3px solid var(--colour-line);
  }
  .words p {
    margin: 2px 0;
  }
  .words-heading {
    font-weight: 600;
  }
  .cards {
    padding-inline-start: 0;
    list-style: none;
  }
  .cards > li {
    padding: 16px 0;
    border-bottom: 1px solid var(--colour-line);
  }
  .findings {
    margin: 8px 0;
  }
  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 16px;
  }
  figure {
    margin: 0;
  }
  figcaption {
    font-weight: 600;
    margin-bottom: 4px;
  }
  .picture {
    display: block;
    width: 100%;
    min-height: 44px;
    padding: 0;
    border: 1px solid var(--colour-line);
    background: none;
    cursor: zoom-in;
  }
  .picture img {
    display: block;
    width: 100%;
    height: auto;
  }
  .chip {
    font-size: 0.8em;
    font-weight: 600;
    padding: 2px 8px;
    border: 1px solid var(--colour-line);
    border-radius: 999px;
    margin-inline-start: 8px;
  }
  .chip.stale {
    border-color: var(--colour-risk);
  }
</style>
