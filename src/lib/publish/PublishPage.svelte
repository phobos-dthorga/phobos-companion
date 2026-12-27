<script lang="ts">
  import { keptPublishing } from "./desktopClient";
  import KeptNote from "../shell/KeptNote.svelte";
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import { onMount, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import AskSession from "../notes/AskSession.svelte";
  import { openModLink } from "../modlinks/desktopClient";
  import ModLinks from "../modlinks/ModLinks.svelte";
  import GuideLink from "../guide/GuideLink.svelte";
  import type { GameHome } from "../home/types";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import ToolLines from "../shell/ToolLines.svelte";
  import { heard, started, type ProgressState } from "../shell/progress";
  import Tabs from "../shell/Tabs.svelte";
  import { tabsOf } from "../shell/tabs";
  import type { Failure } from "../shell/types";
  import {
    checkOnSteam,
    prepareMod,
    pullFromSteam,
    readCard,
    readPublishing,
    sendPageAlone,
    startOver,
    uploadMod,
  } from "./desktopClient";
  import BatchPanel from "./BatchPanel.svelte";
  import PageEditor from "./PageEditor.svelte";
  import GalleryPanel from "./GalleryPanel.svelte";
  import PicturesPanel from "./PicturesPanel.svelte";
  import {
    cardsOf,
    goneOf,
    onlyStaleNotes,
    onSteamWords,
    pageChange,
    pageToSend,
    STEP_WORDS,
    stepped,
    VISIBILITY_WORDS,
    waitingCount,
    type ModCard,
  } from "./presentation";
  import type {
    Card,
    PageCard,
    PressResult,
    PublishReading,
    Sender,
  } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const {
    here,
    setFocus,
    offerKeys,
    keepWhile,
    readsAgain,
    locked,
    lockWhile,
  } = thisPage();
  /**
   * Publish (0.69.0; the owner, 23 Nov 2026: Ostranauts' publishing scripts "in a visual way for the user to modify and upload their
   * mods easily", "genericized as far as is possible"; `docs/publishing.md`). Every repository of the game that keeps a Workshop
   * catalogue, a card per mod in publication order with its one next step, and the chosen mod's page, change note, Steam settings
   * and uploads. **Nothing reaches Steam except on the owner's press and yes**: Upload, Make public (a second, stronger yes), Send the
   * page alone (0.227.0, when only the page or its pictures changed) and Several at once (0.156.0, `BatchPanel.svelte`), while the Workshop uploads setting is on; Read Steam back reads Steam's public
   * pages only. **Check Steam as you** (0.159.0) asks the running Steam client as the owner whether each item is still there, on a
   * press and yes, and **Start over** forgets an item it named gone, on a press and yes, so the next upload makes a new item.
   */
  let { game }: { game: GameHome } = $props();

  type Asking = {
    kind: "create" | "update" | "public" | "public-sure" | "page";
    card: ModCard;
    title: string;
    /** The page as shown when a yes for it alone was asked for: what the yes is for (0.227.0). */
    page?: { fingerprint: string; hold: string | null };
  };

  let reading = $state<
    | { state: "reading" }
    | { state: "browser" }
    | { state: "ready"; data: PublishReading }
    | { state: "failed"; failure: Failure }
  >({ state: "reading" });
  let card = $state<
    | { state: "none" }
    | { state: "reading"; key: string }
    | { state: "ready"; key: string; card: Card }
    | { state: "failed"; key: string; failure: Failure }
  >({ state: "none" });
  let via = $state<Sender>("steam");
  let build = $state(true);
  let busy = $state(false);
  let working = $state<ProgressState | null>(null);
  /** When what is on screen was read, while it is the last answer kept and a fresh one is read (0.213.0). */
  let keptAt = $state<KeptMark | null>(null);
  lockWhile(() => keptAt !== null);
  /** No press while one is in hand, or while the page is not sure of what it shows. */
  const held = $derived(busy || locked());
  let asking = $state<Asking | null>(null);
  /** The question before asking Steam as the owner, or before starting mods over (0.159.0). */
  let askingSteam = $state<
    | { kind: "check" }
    | { kind: "start-over"; mods: string[]; items: string[] }
    | null
  >(null);
  let several = $state(false);
  let said = $state<{ ok: boolean; words: string; lines: string[] } | null>(
    null,
  );

  const repositories = $derived(
    reading.state === "ready" ? reading.data.repositories : [],
  );
  const chosenRepository = $derived(
    repositories.find((r) => r.repository === here().focus.repository) ??
      repositories[0] ??
      null,
  );
  const cards = $derived(chosenRepository ? cardsOf(chosenRepository) : []);
  const chosen = $derived(
    cards.find((c) => c.mod === here().focus.mod) ?? cards[0] ?? null,
  );
  const uploads = $derived(reading.state === "ready" && reading.data.uploads);
  const steamBack = $derived(
    reading.state === "ready" && reading.data.steamBack,
  );
  const waiting = $derived(
    chosenRepository ? waitingCount(chosenRepository) : 0,
  );
  const gone = $derived(goneOf(cards));
  const shown = $derived(card.state === "ready" ? card.card : null);
  /** The page of the mod in view when it can go up on its own (0.227.0): its card must be the one on screen. */
  const pageAlone = $derived(
    shown && chosen && shown.mod === chosen.mod && !chosen.due
      ? pageToSend(shown)
      : null,
  );
  const tabs = $derived(
    tabsOf("publish", {
      page: null,
      note:
        shown?.changeNoteVersions && shown.changeNoteVersions.length > 1
          ? t("publish-tab-versions", {
              count: shown.changeNoteVersions.length,
            })
          : null,
    }),
  );
  const senderWords = $derived(
    via === "steam" ? t("publish-via-steam") : t("publish-via-steamcmd"),
  );

  async function load() {
    const old =
      reading.state === "reading"
        ? await toShowAtOnce(keptPublishing(game.id))
        : null;
    if (old) {
      reading = { state: "ready", data: old.reading.value };
      keptAt = old;
    }
    const answer = await readPublishing(game.id);
    if (answer.state === "browser") reading = { state: "browser" };
    else if (answer.state === "ready")
      reading = { state: "ready", data: answer.value };
    else if (reading.state === "ready" && keptAt === null)
      // The cards stay, with what is typed in them (0.217.0), and the failure is said above them.
      said = {
        ok: false,
        words: t("publish-list-kept", { reason: answer.failure.detail }),
        lines: [],
      };
    else reading = { state: "failed", failure: answer.failure };
    keptAt = null;
  }

  /** The mod chosen, in one word: null while none is. */
  const cardKey = $derived(
    chosenRepository && chosen
      ? `${chosenRepository.repository}/${chosen.mod}`
      : null,
  );
  let cardsAsked = 0;

  /**
   * The chosen mod's card. The same mod read again keeps its card on screen until the answer is in (0.217.0): drawing it anew would
   * lose what is typed in its page, its cards and its gallery.
   */
  async function loadCard() {
    const mine = ++cardsAsked;
    const key = cardKey;
    if (key === null || !chosenRepository || !chosen) {
      card = { state: "none" };
      return;
    }
    if (card.state !== "ready" || card.key !== key)
      card = { state: "reading", key };
    const answer = await readCard(
      game.id,
      chosenRepository.repository,
      chosen.mod,
    );
    if (mine !== cardsAsked) return;
    if (answer.state === "ready")
      card = { state: "ready", key, card: answer.value };
    else if (card.state === "ready")
      // Its page may hold what is typed, so a card that can't be read again stays, and the failure is said above it.
      said = {
        ok: false,
        words: t("publish-card-kept", { reason: answer.failure.detail }),
        lines: [],
      };
    else card = { state: "failed", key, failure: answer.failure };
  }

  $effect(() => {
    void cardKey;
    untrack(() => void loadCard());
  });

  // A mod being prepared or sent reads the page again itself once it is done.
  readsAgain(["repositories"], () =>
    busy ? undefined : Promise.all([load(), loadCard()]),
  );

  function choose(next: ModCard | undefined) {
    if (next) setFocus({ mod: next.mod });
  }

  function stepMod(step: 1 | -1) {
    choose(stepped(cards, chosen ? cards.indexOf(chosen) : -1, step));
  }

  /** What a press said: its lines, and the kit's word or the host's refusal. */
  function told(
    answer:
      | { state: "ready"; value: PressResult }
      | { state: "failed"; failure: Failure },
    done: string,
  ) {
    if (answer.state !== "ready") {
      said = {
        ok: false,
        words: t("publish-failed", { reason: answer.failure.detail }),
        lines: [],
      };
      return;
    }
    const data = answer.value.data ?? {};
    said = answer.value.ok
      ? { ok: true, words: done, lines: data.lines ?? [] }
      : {
          ok: false,
          words: t("publish-failed", { reason: answer.value.refusal ?? "" }),
          lines: data.lines ?? [],
        };
  }

  /** Goes up when a press here is done, so the part of the card on screen reads again. */
  let round = $state(0);

  async function after() {
    working = started(t("publish-reading-again"));
    await load();
    await loadCard();
    working = null;
    busy = false;
    round += 1;
  }

  function hear() {
    return (message: Parameters<typeof heard>[1]) => {
      if (working) working = heard(working, message);
    };
  }

  async function prepare() {
    if (!chosenRepository || !chosen || busy) return;
    busy = true;
    said = null;
    working = started(t("publish-preparing", { mod: chosen.mod }));
    told(
      await prepareMod(
        game.id,
        chosenRepository.repository,
        chosen.mod,
        build,
        hear(),
      ),
      t("publish-prepared", { mod: chosen.mod }),
    );
    await after();
  }

  /** The upload a card's press would ask for, if any: a new item, an update, or making it public. */
  function uploadKind(c: ModCard | null): "create" | "update" | null {
    if (!c || c.step === "fix") return null;
    if (!c.itemId) return "create";
    return c.due ? "update" : null;
  }

  /** Asks before the page goes up on its own, for the page just shown (0.227.0). */
  function askPage() {
    if (!uploads || !chosen || !pageAlone?.fingerprint || busy) return;
    asking = {
      kind: "page",
      card: chosen,
      title: shown?.title ?? chosen.mod,
      page: {
        fingerprint: pageAlone.fingerprint,
        hold: shown?.hold ?? null,
      },
    };
  }

  function askUpload() {
    const kind = uploadKind(chosen);
    if (!kind) {
      askPage();
      return;
    }
    if (!uploads || !chosen || busy) return;
    asking = { kind, card: chosen, title: shown?.title ?? chosen.mod };
  }

  function askPublic() {
    if (!uploads || !chosen || busy || !chosen.itemId || chosen.due) return;
    if (chosen.visibility === "public") return;
    asking = {
      kind: "public",
      card: chosen,
      title: shown?.title ?? chosen.mod,
    };
  }

  function toggleSeveral() {
    if (!busy) several = !several;
  }

  /** What holds back the mod a yes would send: shown with the question, so the yes is for going past it too (0.144.1). */
  function holding(now: Asking): string[] {
    if (now.page) return now.page.hold ? [now.page.hold] : [];
    return [...new Set(now.card.blockers)];
  }

  async function confirm() {
    if (!asking || !chosenRepository) return;
    const now = asking;
    if (now.kind === "public") {
      asking = { ...now, kind: "public-sure" };
      return;
    }
    asking = null;
    busy = true;
    said = null;
    const pastHold = holding(now).length > 0;
    if (now.kind === "page") {
      working = started(t("publish-page-sending", { mod: now.card.mod }));
      told(
        await sendPageAlone(
          game.id,
          chosenRepository.repository,
          now.card.mod,
          via,
          now.page?.fingerprint ?? "",
          pastHold,
          hear(),
        ),
        t("publish-page-sent", { mod: now.card.mod }),
      );
      await after();
      return;
    }
    const kind = now.kind === "public-sure" ? "public" : now.kind;
    working = started(t("publish-uploading", { mod: now.card.mod }));
    told(
      await uploadMod(
        game.id,
        chosenRepository.repository,
        now.card.mod,
        kind,
        via,
        pastHold && kind !== "public",
        hear(),
      ),
      kind === "public"
        ? t("publish-made-public", { mod: now.card.mod })
        : t("publish-uploaded", { mod: now.card.mod }),
    );
    await after();
  }

  async function readBack() {
    if (!chosenRepository || busy || !steamBack) return;
    busy = true;
    said = null;
    working = started(t("publish-reading-steam"));
    told(
      await pullFromSteam(game.id, chosenRepository.repository, hear()),
      t("publish-read-steam"),
    );
    await after();
  }

  function askCheck() {
    if (!chosenRepository || busy) return;
    askingSteam = { kind: "check" };
  }

  function askStartOver(which: ModCard[]) {
    if (!chosenRepository || busy || which.length === 0) return;
    askingSteam = {
      kind: "start-over",
      mods: which.map((c) => c.mod),
      items: which.map((c) => c.itemId ?? ""),
    };
  }

  /** Checks on Steam's public pages, which cannot tell a deleted item from a private one. */
  async function checkPublic() {
    if (!chosenRepository || busy || !steamBack) return;
    busy = true;
    said = null;
    working = started(t("publish-checking-public"));
    told(
      await checkOnSteam(game.id, chosenRepository.repository, false, hear()),
      t("publish-checked-public"),
    );
    await after();
  }

  async function confirmSteam() {
    if (!askingSteam || !chosenRepository) return;
    const now = askingSteam;
    askingSteam = null;
    busy = true;
    said = null;
    if (now.kind === "check") {
      working = started(t("publish-checking-client"));
      const answer = await checkOnSteam(
        game.id,
        chosenRepository.repository,
        true,
        hear(),
      );
      const why =
        answer.state === "ready"
          ? (answer.value.data as { why?: string | null })?.why
          : null;
      told(
        answer,
        why ? t("publish-checked-fallback") : t("publish-checked-client"),
      );
    } else {
      working = started(t("publish-starting-over"));
      told(
        await startOver(game.id, chosenRepository.repository, now.mods),
        t("publish-started-over", { count: now.mods.length }),
      );
    }
    await after();
  }

  async function openInSteam() {
    if (!shown?.itemId) return;
    const answer = await openModLink("steam", shown.itemId);
    if (answer.state === "failed")
      said = {
        ok: false,
        words: t("publish-failed", { reason: answer.failure.detail }),
        lines: [],
      };
  }

  /** Puts the keyboard on the confirmation when it opens, so it is read out and answered first. */
  function takeFocus(node: HTMLElement) {
    node.focus();
  }

  onMount(() => {
    void load();
  });
  offerKeys({
    scope: "publish",
    inDialog: false,
    run: {
      "publish.next-mod": () => stepMod(1),
      "publish.previous-mod": () => stepMod(-1),
      "publish.prepare": () => void prepare(),
      "publish.upload": askUpload,
      "publish.public": askPublic,
      "publish.read-back": () => void readBack(),
      "publish.several": toggleSeveral,
      "publish.open-steam": () => void openInSteam(),
      "publish.check-steam": askCheck,
      "publish.start-over": () =>
        askStartOver(chosen?.step === "gone" ? [chosen] : []),
    },
  });

  // A mod being prepared or sent.
  keepWhile(() => busy || working !== null);
</script>

<div class="eyebrow accent">{t("publish-kicker")}</div>
<h1>{t("publish-title")}</h1>
<p class="lead">{t("publish-lead")}</p>

{#if keptAt}
  <KeptNote kept={keptAt} fallback={t("publish-reading")} />
{/if}
{#if reading.state === "reading"}
  <p class="muted">{t("publish-reading")}</p>
  <Placeholder shape="rows" />
{:else if reading.state === "browser"}
  <p class="muted">{t("publish-browser")}</p>
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else if repositories.length === 0}
  <p class="lead">{t("publish-none", { game: game.name })}</p>
  <GuideLink entry="page-publish" words={t("publish-guide-link")} />
{:else}
  {#if repositories.length > 1}
    <div
      class="toggles"
      role="group"
      aria-label={t("publish-repository-label")}
    >
      {#each repositories as found (found.repository)}
        <button
          type="button"
          class="toggle"
          aria-pressed={chosenRepository?.repository === found.repository}
          onclick={() => setFocus({ repository: found.repository, mod: "" })}
          >{found.repository}</button
        >
      {/each}
    </div>
  {/if}

  <section class="panel" aria-labelledby="publish-sending">
    <h2 id="publish-sending">{t("publish-sending-title")}</h2>
    <!-- One band, two groups side by side (0.173.0): how mods are sent, and what Steam holds. Why a button is off stays in view;
         how each works is folded. -->
    <div class="groups">
      <div class="group">
        <h3 class="small-heading">{t("publish-sending-through")}</h3>
        <div class="toggles" role="group" aria-label={t("publish-via-label")}>
          <button
            type="button"
            class="toggle"
            aria-pressed={via === "steam"}
            onclick={() => (via = "steam")}>{t("publish-via-steam")}</button
          >
          <button
            type="button"
            class="toggle"
            aria-pressed={via === "steamcmd"}
            onclick={() => (via = "steamcmd")}
            >{t("publish-via-steamcmd")}</button
          >
        </div>
        <div class="buttons">
          <button
            type="button"
            class="toggle"
            aria-pressed={several}
            disabled={held}
            onclick={toggleSeveral}
            >{t("publish-several", { count: waiting })}</button
          >
        </div>
        {#if !uploads}
          <p class="small off">{t("publish-uploads-off")}</p>
        {/if}
      </div>
      <div class="group">
        <h3 class="small-heading">{t("publish-on-steam-title")}</h3>
        <div class="buttons">
          <button
            type="button"
            class="action"
            disabled={held || !steamBack}
            onclick={readBack}>{t("publish-read-back")}</button
          >
          <button
            type="button"
            class="action"
            disabled={held}
            onclick={askCheck}>{t("publish-check-client")}</button
          >
          <button
            type="button"
            class="action"
            disabled={held || !steamBack}
            onclick={checkPublic}>{t("publish-check-public")}</button
          >
          <button
            type="button"
            class="action"
            disabled={held || gone.length === 0}
            onclick={() => askStartOver(gone)}
            >{t("publish-start-over-all", { count: gone.length })}</button
          >
        </div>
        {#if gone.length === 0}
          <p class="small muted">{t("publish-start-over-none")}</p>
        {/if}
        {#if !steamBack}
          <p class="small muted">{t("publish-steam-back-off")}</p>
        {/if}
      </div>
    </div>
    <details class="how-these">
      <summary class="small">{t("publish-how-these")}</summary>
      <p class="small muted">
        {via === "steam"
          ? t("publish-via-steam-how")
          : t("publish-via-steamcmd-how")}
      </p>
      <p class="small muted">{t("publish-on-steam-how")}</p>
    </details>
  </section>

  {#if chosenRepository?.failure !== undefined}
    <p class="refused" role="status">
      {t("publish-repository-failed", {
        repository: chosenRepository.repository,
        reason: chosenRepository.failure,
      })}
    </p>
  {/if}

  <div aria-live="polite">
    {#if working}
      <ProgressBar progress={working} fallback={t("publish-working")} />
    {/if}
    {#if said}
      <div class={said.ok ? "said" : "said refused"} role="status">
        <p>{said.words}</p>
        {#if said.lines.length > 0}
          <ToolLines
            lines={said.lines}
            summary={t("publish-lines", { count: said.lines.length })}
          />
        {/if}
      </div>
    {/if}
  </div>

  {#if askingSteam}
    {@const now = askingSteam}
    <div class="confirm" role="group" aria-label={t("publish-confirm-label")}>
      <p class="confirm-question" tabindex="-1" use:takeFocus>
        {now.kind === "check"
          ? t("publish-confirm-check-client", { game: game.name })
          : t("publish-confirm-start-over", {
              count: now.mods.length,
              mods: now.mods.join(", "),
              items: now.items.join(", "),
            })}
      </p>
      {#if now.kind === "start-over"}
        <p class="confirm-warning">{t("publish-confirm-start-over-keeps")}</p>
      {/if}
      <div class="buttons">
        <button type="button" class="action strong" onclick={confirmSteam}>
          {now.kind === "check"
            ? t("publish-yes-check-client")
            : t("publish-yes-start-over", { count: now.mods.length })}
        </button>
        <button
          type="button"
          class="action"
          onclick={() => (askingSteam = null)}>{t("publish-cancel")}</button
        >
      </div>
    </div>
  {/if}

  {#if asking}
    {@const now = asking}
    <div class="confirm" role="group" aria-label={t("publish-confirm-label")}>
      <p class="confirm-question" tabindex="-1" use:takeFocus>
        {#if now.kind === "create"}
          {t("publish-confirm-create", {
            title: now.title,
            version: now.card.version ?? "",
            via: senderWords,
          })}
        {:else if now.kind === "update"}
          {t("publish-confirm-update", {
            title: now.title,
            version: now.card.version ?? "",
            item: now.card.itemId ?? "",
            visibility: t(VISIBILITY_WORDS[now.card.visibility ?? "private"]),
            via: senderWords,
          })}
        {:else if now.kind === "page"}
          {t("publish-confirm-page", {
            title: now.title,
            version: now.card.version ?? "",
            item: now.card.itemId ?? "",
            visibility: t(VISIBILITY_WORDS[now.card.visibility ?? "private"]),
            via: senderWords,
          })}
        {:else if now.kind === "public"}
          {t("publish-confirm-public", { title: now.title })}
        {:else}
          {t("publish-confirm-public-sure", {
            title: now.title,
            version: now.card.version ?? "",
            item: now.card.itemId ?? "",
          })}
        {/if}
      </p>
      {#if holding(now).length > 0}
        <p class="confirm-warning">
          {t(
            now.kind === "public" || now.kind === "public-sure"
              ? "publish-confirm-blockers"
              : "publish-confirm-past-hold",
            { blockers: holding(now).join("; ") },
          )}
        </p>
      {/if}
      <div class="buttons">
        <button type="button" class="action strong" onclick={confirm}>
          {now.kind === "page"
            ? t("publish-send-page")
            : now.kind === "create"
              ? t("publish-yes-create")
              : now.kind === "update"
                ? t("publish-yes-update")
                : now.kind === "public"
                  ? t("publish-yes-public-first")
                  : t("publish-yes-public")}
        </button>
        <button type="button" class="action" onclick={() => (asking = null)}
          >{t("publish-cancel")}</button
        >
      </div>
    </div>
  {/if}

  <!-- Send several at once takes the place of the one-mod view (0.173.0; the owner's screen note of 7 Dec 2026), so the mods
       are never listed twice; pressing it again comes back. -->
  {#if several && chosenRepository && chosenRepository.failure === undefined}
    {#key chosenRepository.repository}
      <BatchPanel
        game={game.id}
        repository={chosenRepository.repository}
        {uploads}
        {via}
        {senderWords}
        {busy}
        onbusy={(now) => (busy = now)}
        onfinished={() => void load()}
      />
    {/key}
  {:else}
    <div class="layout">
      <nav class="list" aria-label={t("publish-list-label")}>
        <ul>
          {#each cards as entry (entry.mod)}
            <li>
              <button
                type="button"
                class="entry"
                aria-pressed={chosen?.mod === entry.mod}
                onclick={() => choose(entry)}
              >
                <!-- Three lines a card (0.173.0): the mod and its step, the versions, then the item and what Steam was seen holding. -->
                <span class="top">
                  <span class="title">{entry.mod}</span>
                  <span class={`step step-${entry.step}`}
                    >{t(STEP_WORDS[entry.step])}</span
                  >
                </span>
                <span class="small">
                  {t("publish-card-versions", {
                    here: entry.version ?? "?",
                    steam: entry.uploadedVersion ?? t("publish-card-none"),
                  })}
                </span>
                <span class="small muted">
                  {entry.itemId
                    ? t("publish-card-item", {
                        item: entry.itemId,
                        visibility: t(
                          VISIBILITY_WORDS[entry.visibility ?? "private"],
                        ),
                      })
                    : t("publish-card-not-on-steam")}{#if onSteamWords(entry)}
                    ·
                    <span
                      class={`on-steam on-steam-${entry.onSteam?.state ?? ""}`}
                      >{t(onSteamWords(entry) ?? "", {
                        via: t(
                          entry.onSteam?.via === "client"
                            ? "publish-on-steam-via-client"
                            : "publish-on-steam-via-public",
                        ),
                      })}</span
                    >{/if}
                </span>
              </button>
            </li>
          {/each}
        </ul>
      </nav>

      {#if chosen}
        <section class="view" aria-labelledby="publish-mod-title" data-ask>
          <h2 id="publish-mod-title">{shown?.title ?? chosen.mod}</h2>
          <p class="small muted">
            {t("publish-view-line", {
              mod: chosen.mod,
              version: chosen.version ?? "?",
              step: t(STEP_WORDS[chosen.step]),
            })}
          </p>
          {#if onlyStaleNotes(chosen.error)}
            <p class="small">{t("publish-notes-to-write")}</p>
          {:else if chosen.error}
            <p class="refused">
              {t("publish-not-ready", { reason: chosen.error })}
            </p>
          {/if}
          {#if chosen.step === "gone"}
            <p class="refused">
              {t("publish-gone-body", { item: chosen.itemId ?? "" })}
            </p>
            <div class="buttons">
              <button
                type="button"
                class="action"
                disabled={held}
                onclick={() => askStartOver([chosen])}
                >{t("publish-start-over-one")}</button
              >
            </div>
          {/if}
          {#if chosen.blockers.length > 0}
            <p class="blockers-title">{t("publish-blockers")}</p>
            <ul class="blockers">
              {#each chosen.blockers as blocker (blocker)}<li>
                  {blocker}
                </li>{/each}
            </ul>
          {/if}
          {#if shown?.page && shown.mod === chosen.mod}
            {@render pagePart(shown.page)}
          {/if}
          <div class="buttons">
            <button
              type="button"
              class="toggle"
              aria-pressed={build}
              onclick={() => (build = !build)}
              >{t("publish-build-first")}</button
            >
            <button
              type="button"
              class="action"
              disabled={held}
              onclick={prepare}>{t("publish-prepare")}</button
            >
            {#if uploads && uploadKind(chosen)}
              <button
                type="button"
                class="action strong"
                disabled={held}
                onclick={askUpload}
                >{uploadKind(chosen) === "create"
                  ? t("publish-upload-private")
                  : t("publish-send-update")}</button
              >
            {/if}
            {#if uploads && pageAlone}
              <button
                type="button"
                class="action strong"
                disabled={held}
                onclick={askPage}>{t("publish-send-page")}</button
              >
            {/if}
            {#if uploads && chosen.itemId && !chosen.due && chosen.visibility !== "public"}
              <button
                type="button"
                class="action strong"
                disabled={held}
                onclick={askPublic}>{t("publish-make-public")}</button
              >
            {/if}
            {#if shown?.itemId}
              <ModLinks
                name={shown.title ?? chosen.mod}
                number={shown.itemId}
              />
            {/if}
            <AskSession
              about={t("publish-ask", { mod: shown?.title ?? chosen.mod })}
              question={t("publish-ask-question")}
            />
          </div>

          {#if card.state === "reading"}
            <Placeholder shape="rows" rows={4} />
          {:else if card.state === "failed"}
            <FailurePanel failure={card.failure} onretry={loadCard} />
          {:else if shown && chosenRepository}
            <Tabs {tabs} id="publish" label={t("publish-tabs-label")}>
              {#snippet children(tab)}
                {#if tab === "note"}
                  {@render notePart(shown)}
                {:else if tab === "steam"}
                  {@render steamPart(shown)}
                {:else if tab === "history"}
                  {@render historyPart(shown)}
                {:else if tab === "gallery"}
                  {#key `${chosenRepository.repository}/${chosen.mod}`}
                    <GalleryPanel
                      game={game.id}
                      repository={chosenRepository.repository}
                      mod={chosen.mod}
                      {uploads}
                      again={round}
                      atWork={busy}
                      disabled={held}
                      onbusy={(value) => (busy = value)}
                    />
                  {/key}
                {:else if tab === "pictures"}
                  {#key `${chosenRepository.repository}/${chosen.mod}`}
                    <PicturesPanel
                      again={round}
                      atWork={busy}
                      game={game.id}
                      repository={chosenRepository.repository}
                      mod={chosen.mod}
                      disabled={held}
                      onbusy={(value) => (busy = value)}
                    />
                  {/key}
                {:else}
                  <PageEditor
                    again={round}
                    game={game.id}
                    repository={chosenRepository.repository}
                    mod={chosen.mod}
                    onsaved={() => void loadCard()}
                  />
                {/if}
              {/snippet}
            </Tabs>
          {/if}
        </section>
      {/if}
    </div>
  {/if}
{/if}
<p class="muted how">{t("publish-how")}</p>

{#snippet pagePart(page: PageCard)}
  {#if page.waiting}
    {@const change = pageChange(page)}
    {#if page.problem}
      <p class="refused">
        {t("publish-page-problem", { reason: page.problem })}
      </p>
    {:else}
      <p class="small">
        {t("publish-page-waits", {
          changed: t(change.key, { count: change.count }),
        })}
        {#if page.modFiles}{t("publish-page-mod-files")}{/if}
      </p>
    {/if}
  {:else if pageAlone}
    <p class="small muted">{t("publish-page-unknown")}</p>
  {/if}
{/snippet}

{#snippet notePart(c: Card)}
  {#if onlyStaleNotes(c.error)}
    <p class="small">{t("publish-notes-to-write")}</p>
  {:else if c.error}
    <p class="refused">{t("publish-not-ready", { reason: c.error })}</p>
  {:else}
    <p class="small">
      {t("publish-note-covers", {
        versions: (c.changeNoteVersions ?? []).join(", "),
      })}
    </p>
    {#if (c.changeNoteOmitted ?? []).length > 0}
      <p class="small muted">
        {t("publish-note-omitted", {
          versions: (c.changeNoteOmitted ?? []).join(", "),
        })}
      </p>
    {/if}
    <pre class="note">{c.changeNote}</pre>
  {/if}
{/snippet}

{#snippet steamPart(c: Card)}
  <dl class="facts">
    <dt>{t("publish-fact-item")}</dt>
    <dd>{c.itemId ?? t("publish-card-not-on-steam")}</dd>
    <dt>{t("publish-fact-visibility")}</dt>
    <dd>
      {c.uploadedVisibility
        ? t(VISIBILITY_WORDS[c.uploadedVisibility])
        : t("publish-card-none")}
    </dd>
    <dt>{t("publish-fact-sent")}</dt>
    <dd>{c.uploadedVersion ?? t("publish-card-none")}</dd>
    <dt>{t("publish-fact-tags")}</dt>
    <dd>{(c.tags ?? []).join(", ") || t("publish-card-none")}</dd>
    <dt>{t("publish-fact-required")}</dt>
    <dd>
      {(c.requiredItems ?? [])
        .map((r) =>
          r.itemId
            ? `${r.name} (${r.itemId})`
            : t("publish-required-not-yet", { name: r.name }),
        )
        .join("; ") || t("publish-card-none")}
    </dd>
    <dt>{t("publish-fact-cover")}</dt>
    <dd>{c.preview ?? t("publish-card-none")}</dd>
    <dt>{t("publish-fact-hold")}</dt>
    <dd>{c.hold ?? t("publish-card-none")}</dd>
  </dl>
  {#if c.reminders.length > 0}
    <p class="blockers-title">{t("publish-reminders")}</p>
    <ul class="blockers">
      {#each c.reminders as reminder (reminder)}<li>{reminder}</li>{/each}
    </ul>
  {/if}
{/snippet}

{#snippet historyPart(c: Card)}
  {#if c.receipts.length === 0}
    <p class="muted">{t("publish-history-none")}</p>
  {:else}
    <table class="history">
      <thead>
        <tr>
          <th scope="col">{t("publish-history-when")}</th>
          <th scope="col">{t("publish-history-version")}</th>
          <th scope="col">{t("publish-history-how")}</th>
          <th scope="col">{t("publish-history-visibility")}</th>
          <th scope="col">{t("publish-history-status")}</th>
        </tr>
      </thead>
      <tbody>
        {#each c.receipts as receipt (receipt.folder)}
          <tr>
            <td>{receipt.startedAt ?? receipt.folder}</td>
            <td>
              {receipt.operation === "page"
                ? t("publish-history-page", { version: receipt.version ?? "" })
                : (receipt.version ?? "")}
            </td>
            <td>
              {receipt.via === "steam"
                ? t("publish-via-steam")
                : t("publish-via-steamcmd")}
            </td>
            <td>
              {receipt.visibility
                ? t(VISIBILITY_WORDS[receipt.visibility])
                : ""}
            </td>
            <td>{receipt.status ?? ""}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
{/snippet}

<style>
  h2 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
  }

  .action.strong {
    border-width: 2px;
  }

  .off,
  .refused,
  .said.refused {
    color: var(--colour-risk);
  }

  .said {
    margin-block: 8px;
    color: var(--colour-success);
  }

  .said p {
    font-weight: 600;
  }

  .confirm {
    margin-block: 10px;
    padding: 10px 14px;
    background: var(--colour-surface-soft);
    border: 2px solid var(--colour-accent);
    border-radius: 4px;
  }

  .confirm-question {
    margin: 0 0 6px;
    font-weight: 600;
    max-width: 80ch;
  }

  .confirm-warning {
    margin-block: 4px;
    font-size: var(--type-small);
  }

  /* The band's two groups sit side by side where there is room, one above the other where there is not (0.173.0). */
  .groups {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
    gap: 8px 24px;
  }

  .group .buttons {
    margin-top: 6px;
  }

  .how-these summary {
    min-height: var(--control-min);
    display: flex;
    align-items: center;
    gap: 6px;
    width: fit-content;
    color: var(--colour-accent);
    cursor: pointer;
  }

  .how-these summary::before {
    content: "▸";
  }

  .how-these[open] summary::before {
    content: "▾";
  }

  .entry .top {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 2px 8px;
    width: 100%;
  }

  .layout {
    display: grid;
    grid-template-columns: minmax(200px, 280px) minmax(0, 1fr);
    gap: 18px;
    align-items: start;
    margin-top: 12px;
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

  .step {
    font-size: var(--type-caption);
    color: var(--colour-accent);
  }

  .step-done {
    color: var(--colour-success);
  }

  .step-fix,
  .step-blocked,
  .step-gone,
  .on-steam-gone {
    color: var(--colour-risk);
  }

  .on-steam-hidden,
  .on-steam-unknown {
    color: var(--colour-text-muted);
  }

  .small-heading {
    margin: 10px 0 2px;
    font-size: var(--type-body);
  }

  .blockers-title {
    margin-top: 6px;
    font-weight: 600;
  }

  .blockers {
    margin: 2px 0 0;
    padding-inline-start: 20px;
    font-size: var(--type-small);
  }

  .note {
    max-height: 60vh;
    overflow: auto;
    padding: 10px 12px;
    font-size: var(--type-small);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .facts {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 4px 14px;
  }

  .facts dt {
    font-weight: 600;
  }

  .facts dd {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .history {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--type-small);
  }

  .history th,
  .history td {
    padding: 4px 8px;
    text-align: start;
    border-bottom: 1px solid var(--colour-line);
  }

  @container window (max-width: 56.25rem) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
