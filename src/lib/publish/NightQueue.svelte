<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { readShot } from "../gamefiles/shots";
  import { go, openDialog } from "../navigation/navigation.svelte";
  import { place } from "../navigation/place";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import type { Failure } from "../shell/types";
  import { fillFromNight, sendToNight } from "./desktopClient";
  import {
    askable,
    inState,
    MAX_SUBJECT,
    NIGHT_WORDS,
    sameAsDeclined,
    sendable,
    subjectFits,
    tileKey,
    type PicturesReading,
  } from "./pictures";
  import { thisPage } from "../shell/thisPage.svelte";
  import {
    isObject,
    keepUnfinished,
  } from "../unfinished/keepUnfinished.svelte";

  const { here, offerKeys, keepWhile } = thisPage();

  /**
   * The Pictures tab's night queue (0.180.0, kit 1.253.0; the owner's cards of 14 Dec 2026: shipped textures first, only the rest
   * to a night run). Each grid tile with no picture, where it is in its night run, a box for what is seen in it, and two presses:
   * Send to the night queue (writes a request; the run waits for the owner's go) and Put the picks in their tiles. Presentation
   * only: the host runs the kit, and sends only tiles its last reading called gaps.
   */
  let {
    game,
    repository,
    mod,
    disabled,
    reading,
    onbusy,
    ontake,
  }: {
    game: string;
    repository: string;
    mod: string;
    disabled: boolean;
    reading: PicturesReading;
    onbusy: (value: boolean) => void;
    ontake: (next: PicturesReading, words: string) => void;
  } = $props();

  /** What the owner typed for each gap, by card and label; kept while the tab is open, so a reading again loses nothing. */
  let subjects = $state<Record<string, string>>({});
  let asking = $state(false);
  let askingFill = $state(false);
  let failure = $state<Failure | null>(null);
  /** Each try's picture, by its whole path (0.182.0; the owner's answer "Show them on the tab too"). */
  let shown = $state<Record<string, string | "failed">>({});

  function forget() {
    for (const address of Object.values(shown))
      if (address !== "failed") URL.revokeObjectURL(address);
    shown = {};
  }
  async function show(path: string) {
    const answer = await readShot(path);
    if (path in shown) return;
    shown = {
      ...shown,
      [path]:
        answer.state === "ready"
          ? URL.createObjectURL(new Blob([answer.bytes as BlobPart]))
          : "failed",
    };
  }
  /** A fresh reading may name other tries: each is read once, and those it no longer names are let go. */
  $effect(() => {
    const wanted = new Set(
      (reading.gaps?.tiles ?? []).flatMap((tile) => tile.tryWhole ?? []),
    );
    for (const [path, address] of Object.entries(shown))
      if (!wanted.has(path)) {
        if (address !== "failed") URL.revokeObjectURL(address);
        delete shown[path];
      }
    for (const path of wanted) if (!(path in shown)) void show(path);
  });
  onDestroy(forget);
  function openPick(id: string) {
    go(place("picks", here().game, { pick: `${repository}/${id}` }));
  }

  const gaps = $derived(reading.gaps ?? null);
  const ready = $derived(sendable(reading, subjects));
  const arrived = $derived(inState(reading, "arrived"));
  const canSend = $derived(!disabled && !!gaps?.settings && ready.length > 0);

  async function send() {
    const tiles = ready;
    asking = false;
    failure = null;
    onbusy(true);
    const answer = await sendToNight(game, repository, mod, tiles);
    onbusy(false);
    if (answer.state !== "ready") {
      failure = answer.failure;
      return;
    }
    const { press, reading: next, written } = answer.value;
    if (press.ok) {
      for (const tile of tiles) delete subjects[tileKey(tile)];
      subjects = { ...subjects };
    }
    ontake(
      next,
      press.ok
        ? t("publish-pictures-night-sent", {
            count: tiles.length,
            file: written.file ?? "",
          })
        : (press.refusal ?? t("publish-pictures-night-not-sent")),
    );
  }
  async function fill() {
    askingFill = false;
    failure = null;
    onbusy(true);
    const answer = await fillFromNight(game, repository, mod);
    onbusy(false);
    if (answer.state !== "ready") {
      failure = answer.failure;
      return;
    }
    const { press, reading: next } = answer.value;
    ontake(
      next,
      press.ok
        ? t("publish-pictures-night-filled", { count: arrived.length })
        : (press.refusal ?? t("publish-pictures-night-not-filled")),
    );
  }

  offerKeys({
    scope: "publish",
    inDialog: false,
    run: {
      "publish.pictures-night": () => {
        if (canSend) asking = true;
      },
    },
  });

  // Words typed for pictures not asked for yet.
  const typed = $derived(
    Object.fromEntries(
      Object.entries(subjects).filter(([, words]) => words.trim() !== ""),
    ),
  );
  keepWhile(() => Object.keys(typed).length > 0);
  keepUnfinished<Record<string, string>>({
    key: () => `night-pictures/${game}/${repository}/${mod}`,
    read: () => (Object.keys(typed).length > 0 ? typed : null),
    about: () => t("unfinished-night", { mod }),
    words: (held) => Object.values(held).join("\n"),
    bring: (held) => (subjects = held ?? {}),
    whole: (held): held is Record<string, string> =>
      isObject(held) &&
      Object.values(held).every((words) => typeof words === "string"),
  });
</script>

{#if gaps && gaps.tiles.length}
  <section class="night" aria-label={t("publish-pictures-night-title")}>
    <h4>{t("publish-pictures-night-title")}</h4>
    <p>
      {t("publish-pictures-night-summary", {
        gap: gaps.counts.gap,
        waiting: gaps.counts.waiting,
        tried: gaps.counts.tried,
        declined: gaps.counts.declined,
        arrived: gaps.counts.arrived,
      })}
    </p>
    <p class="muted">{t("publish-pictures-night-how")}</p>
    {#if !gaps.settings}
      <p>{t("publish-pictures-night-no-settings")}</p>
    {/if}
    {#if failure}<FailurePanel
        {failure}
        onretry={() => (failure = null)}
      />{/if}
    <ul class="tiles">
      {#each gaps.tiles as tile (tileKey(tile))}
        {@const key = tileKey(tile)}
        <li>
          <p class="tile-head">
            <strong>{tile.label}</strong>
            <span class="muted">({tile.card})</span>
            <span class={askable(tile) ? "chip" : "chip waiting"}
              >{t(NIGHT_WORDS[tile.state])}</span
            >
          </p>
          {#if tile.line}<p class="muted">{tile.line}</p>{/if}
          {#if tile.state === "declined"}
            <p class="muted">
              {t("publish-pictures-night-asked", {
                request: tile.request ?? "",
                subject: tile.subject ?? "",
              })}
            </p>
            <p>
              {tile.declinedWords
                ? t("publish-pictures-night-declined-words", {
                    words: tile.declinedWords,
                  })
                : t("publish-pictures-night-declined-how")}
            </p>
          {/if}
          {#if askable(tile) && gaps.settings}
            <label class="subject">
              <span
                >{t("publish-pictures-night-subject", {
                  name: tile.label,
                })}</span
              >
              <textarea
                rows="2"
                maxlength={MAX_SUBJECT}
                {disabled}
                placeholder={t("publish-pictures-night-subject-hint")}
                value={subjects[key] ?? ""}
                oninput={(event) =>
                  (subjects = {
                    ...subjects,
                    [key]: (event.currentTarget as HTMLTextAreaElement).value,
                  })}></textarea>
            </label>
            {#if (subjects[key] ?? "").trim() && !subjectFits(subjects[key] ?? "", tile.label)}
              <p class="muted">{t("publish-pictures-night-subject-short")}</p>
            {:else if sameAsDeclined(subjects[key] ?? "", tile)}
              <p class="muted">{t("publish-pictures-night-subject-same")}</p>
            {/if}
            {#if tile.references.length}
              <p class="muted">
                {t("publish-pictures-night-references", {
                  pictures: tile.references.join(", "),
                })}
              </p>
            {/if}
          {:else if !askable(tile)}
            <p class="muted">
              {t("publish-pictures-night-asked", {
                request: tile.request ?? "",
                subject: tile.subject ?? "",
              })}
            </p>
            {#if tile.state === "tried"}
              <p>{t("publish-pictures-night-tries", { count: tile.tries })}</p>
              {#if tile.tryWhole?.length}
                <ul class="tries">
                  {#each tile.tryWhole as path, index (path)}
                    {@const name = t("publish-pictures-night-try", {
                      name: tile.label,
                      number: index + 1,
                    })}
                    <li>
                      {#if shown[path] && shown[path] !== "failed"}
                        <button
                          type="button"
                          class="try"
                          aria-label={t("publish-pictures-open", { name })}
                          onclick={() =>
                            openDialog({
                              kind: "picture",
                              path,
                              name,
                              taken: 0,
                            })}><img src={shown[path]} alt="" /></button
                        >
                      {:else if shown[path] === "failed"}
                        <p class="muted">{t("publish-pictures-unreadable")}</p>
                      {:else}
                        <p class="muted">{t("publish-pictures-loading")}</p>
                      {/if}
                    </li>
                  {/each}
                </ul>
              {/if}
              {#if tile.pick}
                <div class="buttons">
                  <button
                    class="action"
                    type="button"
                    aria-label={t("publish-pictures-night-pick-label", {
                      name: tile.label,
                    })}
                    onclick={() => openPick(tile.pick as string)}
                    >{t("publish-pictures-night-pick")}</button
                  >
                </div>
              {:else}
                <p class="muted">{t("publish-pictures-night-not-offered")}</p>
              {/if}
            {:else if tile.state === "arrived"}
              <p>
                {t("publish-pictures-night-in", { file: tile.shipsAs ?? "" })}
              </p>
            {/if}
          {/if}
        </li>
      {/each}
    </ul>
    <div class="buttons">
      <button
        class="action"
        type="button"
        disabled={!canSend}
        onclick={() => (asking = true)}
        >{t("publish-pictures-night-send", { count: ready.length })}</button
      >
      {#if arrived.length}
        <button
          class="action strong"
          type="button"
          {disabled}
          onclick={() => (askingFill = true)}
          >{t("publish-pictures-night-fill", { count: arrived.length })}</button
        >
      {/if}
    </div>
  </section>
{/if}

{#if asking}
  <WindowDialog
    kicker={t("publish-pictures-title")}
    title={t("publish-pictures-night-question")}
    closeLabel={t("publish-cancel")}
    onclose={() => (asking = false)}
    width={680}
    height="fit-content"
  >
    <p>
      {t("publish-pictures-night-body", {
        count: ready.length,
        file: gaps?.nextFile ?? "",
      })}
    </p>
    <ul>
      {#each ready as tile (tileKey(tile))}
        <li><strong>{tile.label}:</strong> {tile.subject}</li>
      {/each}
    </ul>
    <p><strong>{t("publish-pictures-night-waits")}</strong></p>
    <div class="buttons">
      <button class="action strong" type="button" onclick={send}
        >{t("publish-pictures-night-confirm")}</button
      ><button class="action" type="button" onclick={() => (asking = false)}
        >{t("publish-cancel")}</button
      >
    </div>
  </WindowDialog>
{/if}

{#if askingFill}
  <WindowDialog
    kicker={t("publish-pictures-title")}
    title={t("publish-pictures-night-fill-question")}
    closeLabel={t("publish-cancel")}
    onclose={() => (askingFill = false)}
    width={640}
    height="fit-content"
  >
    <p>
      {t("publish-pictures-night-fill-body", {
        count: arrived.length,
        list: reading.list ?? "",
      })}
    </p>
    <ul>
      {#each arrived as tile (tileKey(tile))}
        <li><strong>{tile.label}:</strong> {tile.shipsAs}</li>
      {/each}
    </ul>
    <div class="buttons">
      <button class="action strong" type="button" onclick={fill}
        >{t("publish-pictures-night-fill-confirm")}</button
      ><button class="action" type="button" onclick={() => (askingFill = false)}
        >{t("publish-cancel")}</button
      >
    </div>
  </WindowDialog>
{/if}

<style>
  .night {
    margin: 16px 0;
    padding: 12px 16px;
    border: 1px solid var(--colour-line);
  }
  .night h4 {
    margin: 0 0 8px;
  }
  .tiles {
    padding-inline-start: 0;
    list-style: none;
  }
  .tiles > li {
    padding: 8px 0;
    border-bottom: 1px solid var(--colour-line);
  }
  .tile-head {
    margin: 0;
  }
  .subject {
    display: grid;
    gap: 4px;
    margin: 6px 0;
  }
  .subject textarea {
    width: 100%;
    font: inherit;
  }
  .chip {
    font-size: 0.8em;
    font-weight: 600;
    padding: 2px 8px;
    border: 1px solid var(--colour-line);
    border-radius: 999px;
    margin-inline-start: 8px;
  }
  .chip.waiting {
    border-color: var(--colour-accent);
  }
  .tries {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding-inline-start: 0;
    list-style: none;
  }
  .try {
    display: block;
    width: 96px;
    height: 96px;
    padding: 0;
    border: 1px solid var(--colour-line);
    background: var(--colour-surface-soft);
    cursor: zoom-in;
  }
  .try img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
</style>
