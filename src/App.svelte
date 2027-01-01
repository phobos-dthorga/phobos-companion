<script lang="ts">
  import { startFollowing } from "./lib/editors/follow.svelte";
  import { focusPageFilter } from "./lib/shell/filter";
  import ActivityMeters from "./lib/activity/ActivityMeters.svelte";
  import QuietMark from "./lib/shell/QuietMark.svelte";
  import ThemeToday from "./lib/theme/ThemeToday.svelte";
  import { playsNow, QUIET_TIMES } from "./lib/shell/quiet.svelte";
  import { onMount, untrack } from "svelte";
  import CodeViewer from "./lib/code/CodeViewer.svelte";
  import AsItStood from "./lib/timeline/AsItStood.svelte";
  import PictureViewer from "./lib/gamefiles/PictureViewer.svelte";
  import {
    addressOf,
    place as placeAt,
    type PageName,
  } from "./lib/navigation/place";
  import {
    back,
    canGoBack,
    canGoForward,
    askWhichAreKept,
    closeDialog,
    copyAddress,
    forward,
    go,
    goGame,
    goPage,
    here,
    settleGame,
  } from "./lib/navigation/navigation.svelte";
  import ShortcutsDialog from "./lib/shortcuts/ShortcutsDialog.svelte";
  import GoTo from "./lib/navigation/GoTo.svelte";
  import { register, dispatch } from "./lib/shortcuts/registry";
  import {
    keyFor,
    loadShortcuts,
    shortcuts,
  } from "./lib/shortcuts/state.svelte";
  import GamePicker from "./lib/home/GamePicker.svelte";
  import PageRail from "./lib/shell/PageRail.svelte";
  import { readWaiting, waiting } from "./lib/shell/waiting.svelte";
  import { untoldThings } from "./lib/plugins/jobs";
  import { plus, scanIsStale } from "./lib/shell/waiting";
  import WherePage from "./lib/home/WherePage.svelte";
  import NotForTools from "./lib/home/NotForTools.svelte";
  import { holdsNoGame, pageServes } from "./lib/home/kinds";
  import { VERSION } from "./lib/about/version";
  import { readHome, readSurfaces } from "./lib/home/desktopClient";
  import { formatTime } from "./lib/home/presentation";
  import type { GameHome, HomeReading } from "./lib/home/types";
  import { t } from "./lib/i18n/runtime";
  import PageNeeds from "./lib/setup/PageNeeds.svelte";
  import AtlasPage from "./lib/atlas/AtlasPage.svelte";
  import ReportsPage from "./lib/reports/ReportsPage.svelte";
  import TestsPage from "./lib/tests/TestsPage.svelte";
  import ModsPage from "./lib/mods/ModsPage.svelte";
  import ChangesPage from "./lib/code/ChangesPage.svelte";
  import TimelinePage from "./lib/timeline/TimelinePage.svelte";
  import SettingsPage from "./lib/settings/SettingsPage.svelte";
  import CodeMapPage from "./lib/connections/CodeMapPage.svelte";
  import LogsPage from "./lib/logs/LogsPage.svelte";
  import ActivityStrip from "./lib/shell/ActivityStrip.svelte";
  import PictureButton from "./lib/pictures/PictureButton.svelte";
  import ScreenNoteButton from "./lib/notes/ScreenNoteButton.svelte";
  import ReportButton from "./lib/notes/ReportButton.svelte";
  import MakeupPage from "./lib/makeup/MakeupPage.svelte";
  import CodeHealthPage from "./lib/codehealth/CodeHealthPage.svelte";
  import TextsPage from "./lib/texts/TextsPage.svelte";
  import DecisionsPage from "./lib/decisions/DecisionsPage.svelte";
  import PicksPage from "./lib/picks/PicksPage.svelte";
  import DesignsPage from "./lib/designs/DesignsPage.svelte";
  import SessionsPage from "./lib/sessions/SessionsPage.svelte";
  import StoryPage from "./lib/story/StoryPage.svelte";
  import PublishPage from "./lib/publish/PublishPage.svelte";
  import { agents } from "./lib/agents/state.svelte";
  import { hiddenPages } from "./lib/navigation/hidden.svelte";
  import PluginOff from "./lib/plugins/PluginOff.svelte";
  import PluginPage from "./lib/plugins/PluginPage.svelte";
  import PlanDialog from "./lib/plugins/PlanDialog.svelte";
  import LeftOff from "./lib/unfinished/LeftOff.svelte";
  import { placeIs, settled } from "./lib/unfinished/unfinished.svelte";
  import FirstClose from "./lib/closing/FirstClose.svelte";
  import { jobs } from "./lib/plugins/jobs.svelte";
  import { pluginPages } from "./lib/plugins/added.svelte";
  import ToolsOfGame from "./lib/plugins/ToolsOfGame.svelte";
  import {
    bringGameTools,
    gameTools,
    toolsMissing,
  } from "./lib/plugins/gameTools.svelte";
  import { offForGame, offForPage, plugins } from "./lib/plugins/state.svelte";
  import ChatPage from "./lib/chat/ChatPage.svelte";
  import AboutPage from "./lib/about/AboutPage.svelte";
  import GameFilesPage from "./lib/gamefiles/GameFilesPage.svelte";
  import ModListPage from "./lib/modlist/ModListPage.svelte";
  import MemoryPage from "./lib/memory/MemoryPage.svelte";
  import PerformancePage from "./lib/performance/PerformancePage.svelte";
  import SearchPage from "./lib/search/SearchPage.svelte";
  import SaveExplorerPage from "./lib/saves/SaveExplorerPage.svelte";
  import PlansPage from "./lib/plans/PlansPage.svelte";
  import WorksPage from "./lib/works/WorksPage.svelte";
  import {
    releaseRecordKey,
    takeRecordKey,
  } from "./lib/performance/desktopClient";
  import { heardFromGame, recording } from "./lib/performance/recording.svelte";
  import DriveSpacePage from "./lib/drivespace/DriveSpacePage.svelte";
  import SafeCopiesPage from "./lib/safecopies/SafeCopiesPage.svelte";
  import ExplorerPage from "./lib/explorer/ExplorerPage.svelte";
  import GuidePage from "./lib/guide/GuidePage.svelte";
  import FirstSteps from "./lib/home/FirstSteps.svelte";
  import NoGameYet from "./lib/home/NoGameYet.svelte";
  import Crest from "./lib/shell/Crest.svelte";
  import PageFrame from "./lib/shell/PageFrame.svelte";
  import {
    isKept,
    keepsPages,
    letPagesGo,
    pageFails,
    pageHolds,
    pagesFor,
    remake,
    settlePages,
    startKeeping,
  } from "./lib/shell/keeping.svelte";
  import { FOR_ANY_GAME, keyOf } from "./lib/shell/keep";
  import {
    pageHue,
    shownSides,
    sideShown,
    unserved,
  } from "./lib/shell/pageGroups";
  import { sideAfter, sideAsked, turnTo } from "./lib/shell/pageList.svelte";
  import FailurePanel from "./lib/shell/FailurePanel.svelte";
  import DetailsBox from "./lib/shell/DetailsBox.svelte";
  import FollowAlong from "./lib/editors/FollowAlong.svelte";
  import AboutThis from "./lib/known/AboutThis.svelte";
  import { toAbout } from "./lib/known/known.svelte";
  import ProgressBar from "./lib/shell/ProgressBar.svelte";
  import { started } from "./lib/shell/progress";
  import { readKit, tellOpenings } from "./lib/shell/desktopClient";
  import { openings } from "./lib/shell/openings";
  import type { KitReading } from "./lib/shell/types";

  let kit = $state<KitReading>({ state: "reading" });
  let home = $state<HomeReading>({ state: "reading" });
  let looking = $state(true);
  /** Where the owner is: the trail's place (docs/cross-links.md, N1). */
  const place = $derived(here());
  const page = $derived(place.page);

  // How long each page takes to open is timed from here (0.208.0): before anything of the page is drawn or asked for.
  tellOpenings();
  $effect.pre(() => {
    const { page: next, game } = place;
    // One kept in memory is there already (0.210.0), so nothing is opened.
    untrack(() => openings.choose(next, game, isKept(next, game)));
  });

  // Where the person is, for the next window to open at (0.248.0).
  $effect(() => placeIs(place));

  // The open page's colour (0.126.0, the colour round): its group's, on the root so dialogs and the page list draw with it too.
  $effect(() => {
    document.documentElement.style.setProperty("--page-hue", pageHue(page));
  });

  // The first place names no game until the list of games is read; then it is the game shown.
  $effect(() => {
    if (place.game === null && selected) settleGame(selected.id);
  });
  let copied = $state<"yes" | "no" | null>(null);

  async function copyHere() {
    copied = (await copyAddress()) ? "yes" : "no";
  }
  let now = $state(new Date());

  const games = $derived(home.state === "ready" ? home.home.games : []);
  const selected = $derived(
    games.find((game) => game.id === place.game) ?? games[0] ?? null,
  );

  /** The pages drawn (0.210.0): the one in front, and those kept in memory after they were left, hidden and asleep. */
  const frontGame = $derived(selected?.id ?? null);
  const drawn = $derived(pagesFor(page, frontGame));
  $effect.pre(() => {
    const now = drawn;
    untrack(() => settlePages(now));
  });
  askWhichAreKept(isKept);

  /** The frame of each page drawn, by its key and round, so Look again can tell the one in front to read. */
  let frames = $state<Record<string, ReturnType<typeof PageFrame> | null>>({});
  /** Look again was pressed, and what it reads is not all in yet. */
  let pressed = $state(false);

  /**
   * **Look again**, by its button or its key (0.217.0; phobos-rimworld's slice cg-s1): the page in front is read again, and beside it
   * the games, their repositories and the counts. The program's own readings of those (`refresh`) leave the page as it is.
   */
  async function lookAgain() {
    if (pressed) return;
    pressed = true;
    const front = drawn.find((one) => one.key === keyOf(page, frontGame));
    const frame = front && frames[`${front.key} ${front.round}`];
    // The games first: what they ask is not the page's, so its time does not count them.
    const games = refresh();
    await Promise.allSettled([games, frame?.lookAgain()]);
    pressed = false;
  }

  /** Keeps what is on screen until the new reading arrives, so looking again doesn't blank the page. */
  async function refresh() {
    looking = true;
    const [nextKit, nextHome] = await Promise.all([readKit(), readHome()]);
    kit = nextKit;
    home = nextHome;
    now = new Date();
    // The games were read again, so a page kept from before would show what they were (0.210.0).
    letPagesGo();
    looking = false;
    lookedAgain += 1;
  }

  /**
   * What waits on you, beside each page (0.66.0): scanned for each game, on each Look again, when agent features change, and
   * (0.67.0) on coming back to the window once the last scan is five minutes old, which is when an update may have arrived.
   */
  let lookedAgain = $state(0);
  $effect(() => {
    void lookedAgain;
    void agents.shown;
    const game = selected;
    // The scan writes what it finds as it goes: untracked, so its own writes never start it again.
    if (game) untrack(() => readWaiting(game));
  });
  /**
   * The key that records the chosen game from inside it (0.118.0; the owner's choice by card, 28 Nov 2026, `docs/performance.md`
   * P6): held for the system while the program runs, for the game chosen, and let go for a tools entry or when the key is cleared.
   * A press records at once; the Performance page shows it, wherever the owner is.
   */
  const recordKey = $derived(keyFor("performance.record-in-game"));
  let recordKeyTaken: string | null = null;
  $effect(() => {
    const game = selected && selected.kind !== "tools" ? selected.id : null;
    const want = game && recordKey ? `${game} ${recordKey}` : null;
    if (want === recordKeyTaken) return;
    recordKeyTaken = want;
    untrack(() => {
      if (game && recordKey)
        void takeRecordKey(game, recordKey, (press) =>
          heardFromGame(game, t("performance-bar-recording"), press),
        ).then((answer) => {
          // 0.122.1: a key another program holds is said on the Performance page, never silently lost.
          recording.keyRefused =
            answer.state === "failed"
              ? { game, why: answer.failure.detail }
              : null;
        });
      else {
        recording.keyRefused = null;
        void releaseRecordKey();
      }
    });
  });

  const counts = $derived(
    plus(
      selected && waiting.game === selected.id ? waiting.counts : {},
      "picks",
      agents.shown ? untoldThings(jobs.list) : 0,
    ),
  );
  const marks = $derived(
    selected && waiting.game === selected.id ? waiting.marks : {},
  );
  async function scanIfStale() {
    if (!selected || !scanIsStale(waiting.at, Date.now())) return;
    const times = (await playsNow()) ? QUIET_TIMES : 1;
    if (selected && scanIsStale(waiting.at, Date.now(), times))
      readWaiting(selected);
  }

  /** The window has drawn its first page and still answers after this long. */
  const SETTLED_MS = 10_000;

  let helpOpen = $state(false);
  let goToOpen = $state(false);

  type Page = PageName;
  const PAGES: [string, Page][] = [
    ["page.home", "home"],
    ["page.reports", "reports"],
    ["page.atlas", "atlas"],
    ["page.tests", "tests"],
    ["page.mods", "mods"],
    ["page.modlist", "modlist"],
    ["page.changes", "changes"],
    ["page.timeline", "timeline"],
    ["page.codemap", "codemap"],
    ["page.settings", "settings"],
    ["page.logs", "logs"],
    ["page.makeup", "makeup"],
    ["page.codehealth", "codehealth"],
    ["page.texts", "texts"],
    ["page.decisions", "decisions"],
    ["page.picks", "picks"],
    ["page.designs", "designs"],
    ["page.sessions", "sessions"],
    ["page.story", "story"],
    ["page.chat", "chat"],
    ["page.publish", "publish"],
    ["page.about", "about"],
    ["page.gamefiles", "gamefiles"],
    ["page.memory", "memory"],
    ["page.performance", "performance"],
    ["page.saves", "saves"],
    ["page.plans", "plans"],
    ["page.works", "works"],
    ["page.safecopies", "safecopies"],
    ["page.drivespace", "drivespace"],
    ["page.explorer", "explorer"],
    ["page.guide", "guide"],
  ];

  /** The plugin the game shown waits on while it is off (0.133.0): said in words, never a blank. */
  const gameWithout = $derived(selected ? offForGame(selected.id) : null);
  /**
   * A game's own tools where the installer left them out (0.137.0): asked for at the start, and when the list of games or the plugins
   * that are on change, since either may be what wants them. Once they come in, the game's pages are read again from the start.
   */
  const mayWant = $derived(
    [...games.map((game) => game.id), ...plugins.off].join(),
  );
  $effect(() => {
    void mayWant;
    untrack(() => void bringGameTools());
  });
  $effect(() => {
    if (gameTools.changes > 0) untrack(() => void refresh());
  });
  const toolsWanted = $derived(toolsMissing(selected?.id ?? null));
  /**
   * What the chosen game's tools have (0.253.0), so the page list leaves out pages they have nothing for. Not known, and nothing left out,
   * until the host answers, for a set of tools, and while the game's tools are off or missing: those pages say how to bring them.
   */
  let surfaces = $state<{ game: string; has: string[] } | null>(null);
  const surfacesFor = $derived(
    selected && selected.kind !== "tools" && !gameWithout && !toolsWanted
      ? selected.id
      : null,
  );
  const surfacesKnown = $derived(
    surfaces && surfaces.game === surfacesFor ? surfaces.has : null,
  );
  $effect(() => {
    void gameTools.changes;
    void plugins.off;
    const game = surfacesFor;
    if (game)
      untrack(() => void readSurfaces(game).then((has) => (surfaces = has)));
  });

  /** Turns the page list to its next side (0.253.0). */
  function nextSide() {
    const sides = shownSides([...hiddenPages(), ...unserved(surfacesKnown)]);
    const noGame = home.state === "ready" && holdsNoGame(games);
    const next = sideAfter(
      sideShown(sides, sideAsked(), noGame),
      sides.map((side) => side.id),
    );
    if (next) turnTo(next);
  }
  /** A game's page is read again from the start for another game, and once its tools come in. */
  const shownFor = (game: GameHome) => `${game.id} ${gameTools.changes}`;

  /** Moves to the game before or after the one shown, in the list's order. */
  function stepGame(step: 1 | -1) {
    if (games.length === 0) return;
    const index = Math.max(
      0,
      games.findIndex((game) => game.id === selected?.id),
    );
    goGame(games[(index + step + games.length) % games.length].id);
  }

  onMount(() => {
    void refresh();
    void loadShortcuts();
    const stopKeeping = startKeeping();
    // A page that stops the window never lets this run, so the next start doesn't open it again by itself (0.248.0).
    const settles = setTimeout(() => void settled(), SETTLED_MS);
    // Follow along (0.147.0): where the person's editor is, and places it asks to open, for as long as the window is open.
    void startFollowing();
    const unregister = register({
      scope: "everywhere",
      inDialog: false,
      run: {
        ...Object.fromEntries(
          PAGES.map(([id, next]) => [
            id,
            // A page of a plugin that is off, or the Chat page, has no key while it is hidden (0.37.0, 0.74.0, 0.133.0).
            () => {
              if (!hiddenPages().includes(next)) goPage(next);
            },
          ]),
        ),
        // Search (0.160.0; the owner's key, Shift + S): starts in the part of the program the person was on.
        "page.search": () => {
          const shown = here();
          if (shown.page !== "search") goPage("search", { from: shown.page });
        },
        "page-list.next-side": nextSide,
        "about.this": toAbout,
        "game.previous": () => stepGame(-1),
        "game.next": () => stepGame(1),
        "look-again": () => void lookAgain(),
        search: () => (goToOpen = true),
        filter: () => {
          if (!focusPageFilter()) goToOpen = true;
        },
        help: () => (helpOpen = true),
        // F1 (0.34.0): the Guide, at the entry for the page shown; on the Guide itself it stays where it is.
        "guide.here": () => {
          const shown = here();
          if (shown.page !== "guide")
            go(placeAt("guide", shown.game, { entry: `page-${shown.page}` }));
        },
        "nav.back": back,
        "nav.forward": forward,
      },
    });
    // Back and Forward work over a dialog too: closing it is a step back.
    const unregisterInDialog = register({
      scope: "everywhere",
      inDialog: true,
      run: { "nav.back": back, "nav.forward": forward },
    });
    // The mouse's side buttons, as in a browser.
    const sideButtons = (event: MouseEvent) => {
      if (event.button === 3 || event.button === 4) {
        event.preventDefault();
        if (event.button === 3) back();
        else forward();
      }
    };
    window.addEventListener("mouseup", sideButtons);
    window.addEventListener("focus", scanIfStale);
    const listen = (event: KeyboardEvent) =>
      dispatch(
        event,
        shortcuts.saved,
        document.querySelector("dialog[open]") !== null,
      );
    window.addEventListener("keydown", listen);
    // A hidden window draws nothing, so a page that was opening meanwhile is not timed.
    const seen = () => {
      if (document.hidden) openings.hidden();
    };
    document.addEventListener("visibilitychange", seen);
    return () => {
      stopKeeping();
      clearTimeout(settles);
      document.removeEventListener("visibilitychange", seen);
      unregister();
      unregisterInDialog();
      window.removeEventListener("mouseup", sideButtons);
      window.removeEventListener("focus", scanIfStale);
      window.removeEventListener("keydown", listen);
    };
  });
</script>

<div class="shell">
  <!-- The band across the top (0.126.0; the owner's "Dragon's tail"): the theme's three band colours, thicker at Bold. -->
  <div class="band" aria-hidden="true"></div>
  <!-- One bar on top (0.66.0; the owner's choice of 23 Nov 2026): the brand, the game looked at, and the trail. The pages moved
       to the left side; the games into the picker. -->
  <header class="command-bar" aria-label={t("observation-label")}>
    <div class="brand">
      <Crest />
      <div>
        <div class="house">{t("brand-house")}</div>
        <div class="name">{t("brand-name")}</div>
      </div>
    </div>
    <GamePicker
      {games}
      {selected}
      {now}
      reading={home.state === "reading"}
      onselect={(id) => goGame(id)}
    />
    <span class="trail" role="group" aria-label={t("trail-label")}>
      <button
        type="button"
        class="action"
        disabled={!canGoBack()}
        onclick={back}>{t("trail-back")}</button
      >
      <button
        type="button"
        class="action"
        disabled={!canGoForward()}
        onclick={forward}>{t("trail-forward")}</button
      >
      <button type="button" class="action" onclick={() => (goToOpen = true)}
        >{t("goto-button")}</button
      >
      <button type="button" class="action" onclick={copyHere}
        >{t("trail-copy")}</button
      >
      {#if copied}
        <span class="muted small" role="status"
          >{copied === "yes" ? t("trail-copied") : t("trail-copy-failed")}</span
        >
      {/if}
    </span>
    {#if selected}
      <PictureButton game={selected.name} page={t(`page-${page}`)} />
    {/if}
    {#if agents.shown && home.state !== "reading"}
      <!-- With no game too (0.240.0): a question about a decision is asked through it. -->
      <ScreenNoteButton game={selected?.name ?? ""} page={t(`page-${page}`)} />
    {:else if selected}
      <ReportButton page={t(`page-${page}`)} />
      <ScreenNoteButton
        game={selected.name}
        page={t(`page-${page}`)}
        sessions={false}
      />
    {/if}
    <span class="look-again">
      {#if !looking && home.state === "ready"}
        <span class="muted" role="status"
          >{t("observation-read-at", { time: formatTime(now) })}</span
        >
      {/if}
      <button
        type="button"
        class="action"
        disabled={looking || pressed}
        onclick={lookAgain}
      >
        {looking || pressed ? t("action-looking") : t("action-look-again")}
      </button>
    </span>
    {#if looking && home.state === "ready"}
      <div class="looking-bar">
        <ProgressBar progress={started()} fallback={t("action-looking-bar")} />
      </div>
    {/if}
  </header>

  <ActivityStrip />

  <div class="workspace">
    <div class="navigator">
      <PageRail
        {page}
        kind={selected?.kind}
        noGame={home.state === "ready" && holdsNoGame(games)}
        surfaces={surfacesKnown}
        {counts}
        {marks}
        own={pluginPages(selected?.id ?? null)}
        shown={page === "plugin"
          ? { plugin: place.focus.plugin, show: place.focus.show }
          : null}
        onchoose={(next) => goPage(next)}
        onown={(plugin, show) => goPage("plugin", { plugin, show })}
      />
      {#if games.length === 0 && home.state !== "reading"}
        <p class="muted small">{t("games-empty")}</p>
      {/if}
    </div>

    <main class="canvas">
      <LeftOff {page} {games} />
      {#if home.state === "ready" && home.home.git_found === false}
        <p class="no-git" role="status">
          {t("home-no-git")}
          <button
            type="button"
            class="action"
            onclick={() => goPage("settings", { panel: "setup" })}
            >{t("home-no-git-setup")}</button
          >
        </p>
      {/if}
      <PageNeeds {page} game={selected?.id ?? null} />
      {#if gameWithout && !FOR_ANY_GAME.includes(page)}
        <PluginOff plugin={gameWithout} words="plugins-off-game" />
      {/if}
      {#if toolsWanted && !FOR_ANY_GAME.includes(page)}
        <ToolsOfGame tools={toolsWanted} />
      {/if}
      <!-- Everything a page draws, told which page it is in (the page rules, AGENTS.md); those kept in memory are hidden (0.210.0). -->
      {#each drawn as one (`${one.key} ${one.round}`)}
        <PageFrame
          bind:this={frames[`${one.key} ${one.round}`]}
          page={one.page}
          game={one.game}
          shown={one.key === keyOf(page, frontGame)}
          checks={keepsPages()}
          onholding={(now) => pageHolds(one.key, now)}
          onfailing={(now) => pageFails(one.key, now)}
          onremake={() => remake(one.key)}
        >
          {@render whole(
            one.page,
            games.find((game) => game.id === one.game) ?? selected,
          )}
        </PageFrame>
      {/each}
    </main>

    <aside class="inspector" aria-label={t("details-label")}>
      <DetailsBox>
        {#if selected}
          <!-- What is known about the thing in the address (0.253.0, docs/joined-statements.md). -->
          <AboutThis {place} game={selected.id} round={lookedAgain} />
        {/if}
        <FollowAlong />
        <h2>{t("source-title")}</h2>
        <p>
          {page === "mods"
            ? t("source-body-mods")
            : page === "changes"
              ? t("source-body-changes")
              : page === "timeline"
                ? t("source-body-timeline")
                : page === "settings"
                  ? t("source-body-settings")
                  : page === "codemap"
                    ? t("source-body-codemap")
                    : page === "chat"
                      ? t("source-body-chat")
                      : page === "logs"
                        ? t("source-body-logs")
                        : page === "makeup"
                          ? t("source-body-makeup")
                          : page === "codehealth"
                            ? t("source-body-codehealth")
                            : page === "texts"
                              ? t("source-body-texts")
                              : page === "decisions"
                                ? t("source-body-decisions")
                                : page === "picks"
                                  ? t("source-body-picks")
                                  : page === "designs"
                                    ? t("source-body-designs")
                                    : page === "sessions"
                                      ? t("source-body-sessions")
                                      : page === "story"
                                        ? t("source-body-story")
                                        : page === "about"
                                          ? t("source-body-about")
                                          : page === "gamefiles"
                                            ? t("source-body-gamefiles")
                                            : page === "modlist"
                                              ? t("source-body-modlist")
                                              : page === "publish"
                                                ? t("source-body-publish")
                                                : page === "memory"
                                                  ? t("source-body-memory")
                                                  : page === "performance"
                                                    ? t(
                                                        "source-body-performance",
                                                      )
                                                    : page === "search"
                                                      ? t("source-body-search")
                                                      : page === "saves"
                                                        ? t("source-body-saves")
                                                        : page === "plans"
                                                          ? t(
                                                              "source-body-plans",
                                                            )
                                                          : page === "works"
                                                            ? t(
                                                                "source-body-works",
                                                              )
                                                            : page ===
                                                                "safecopies"
                                                              ? t(
                                                                  "source-body-safecopies",
                                                                )
                                                              : page ===
                                                                  "explorer"
                                                                ? t(
                                                                    "source-body-explorer",
                                                                  )
                                                                : page ===
                                                                    "plugin"
                                                                  ? t(
                                                                      "source-body-plugin",
                                                                    )
                                                                  : page ===
                                                                      "drivespace"
                                                                    ? t(
                                                                        "source-body-drivespace",
                                                                      )
                                                                    : t(
                                                                        "source-body",
                                                                      )}
        </p>

        <!-- One line until it is pressed (0.257.0; the owner's card of 2 Jan 2027, "Fold it to one line"). -->
        <details class="legend-fold">
          <summary><h2>{t("legend-title")}</h2></summary>
          <ul class="legend">
            <li>
              <span class="swatch observed"></span>{t("legend-observed")}
            </li>
            <li><span class="swatch worked"></span>{t("legend-worked")}</li>
            <li>
              <span class="swatch attention"></span>{t("legend-attention")}
            </li>
            <li><span class="swatch wrong"></span>{t("legend-wrong")}</li>
          </ul>
        </details>

        <h2>{t("tools-title")}</h2>
        <div aria-live="polite">
          {#if kit.state === "reading"}
            <p class="muted">{t("tools-reading")}</p>
          {:else if kit.state === "browser"}
            <p class="muted">{t("tools-browser")}</p>
          {:else if kit.state === "ready"}
            <p class="found">{t("tools-found", { count: kit.status.tools })}</p>
            <p class="muted">
              {t("tools-kit", { version: kit.status.kit_version })}
            </p>
            <p class="muted">{t("tools-source")}</p>
          {:else}
            <FailurePanel failure={kit.failure} onretry={refresh} />
          {/if}
        </div>
      </DetailsBox>
    </aside>
  </div>

  {#if place.dialog?.kind === "code" && selected}
    {#key addressOf(place)}
      <CodeViewer
        game={selected.id}
        request={place.dialog.request}
        onclose={closeDialog}
      />
    {/key}
  {:else if place.dialog?.kind === "stood" && selected}
    {#key addressOf(place)}
      <AsItStood
        game={selected.id}
        request={place.dialog.request}
        onclose={closeDialog}
      />
    {/key}
  {:else if place.dialog?.kind === "picture" && selected}
    {#key addressOf(place)}
      <PictureViewer
        game={selected.id}
        path={place.dialog.path}
        name={place.dialog.name}
        taken={place.dialog.taken}
        onclose={closeDialog}
      />
    {/key}
  {/if}

  {#if goToOpen}
    <GoTo
      game={selected}
      from={page}
      onclose={() => (goToOpen = false)}
      onchoose={(where) => {
        goToOpen = false;
        go({ ...where, game: where.game ?? selected?.id ?? null });
      }}
    />
  {/if}

  <!-- What a plugin's job would do, whatever page asked for it (0.139.0). -->
  {#if jobs.plan}
    {#key jobs.plan.token}<PlanDialog plan={jobs.plan} />{/key}
  {/if}
  <FirstClose />

  {#if helpOpen}
    <ShortcutsDialog editable={false} onclose={() => (helpOpen = false)} />
  {/if}

  <footer class="status-bar">
    <span>{t("status-reading-only")}</span>
    <!-- The computer's activity, with the Companion's share (0.86.0). -->
    <ActivityMeters />
    <QuietMark />
    <ThemeToday />
    <span class="footer-end">
      <button
        type="button"
        class="version"
        aria-label={t("status-version-label", { version: VERSION })}
        onclick={() => goPage("about")}
        >{t("status-version", { version: VERSION })}</button
      >
      <span>{t("status-independent")}</span>
    </span>
  </footer>
</div>

<!-- What a page draws, for its own game: the page in front and those kept in memory alike. -->
{#snippet whole(page: Page, selected: GameHome | null)}
  {@const pageWithout = offForPage(page)}
  {#if pageWithout}
    <PluginOff plugin={pageWithout} page={t(`page-${page}`)} />
  {:else if selected && !pageServes(selected.kind, page)}
    <NotForTools game={selected} {page} />
  {:else if page === "settings" && home.state !== "reading"}
    <SettingsPage {games} ongameadded={() => void refresh()} />
  {:else if page === "about"}
    <AboutPage {games} {kit} />
  {:else if page === "guide"}
    <GuidePage game={selected} />
  {:else if page === "plugin"}
    {#key `${place.focus.plugin} ${place.focus.show}`}
      <PluginPage
        plugin={place.focus.plugin ?? ""}
        show={place.focus.show ?? ""}
        game={selected}
      />
    {/key}
  {:else if page === "decisions" && home.state !== "reading"}
    <DecisionsPage />
  {:else if page === "picks" && home.state !== "reading"}
    <PicksPage />
  {:else if page === "designs" && home.state !== "reading"}
    <DesignsPage />
  {:else if page === "sessions" && home.state !== "reading"}
    <SessionsPage />
  {:else if page === "story" && home.state !== "reading"}
    <StoryPage />
  {:else if page === "drivespace" && home.state !== "reading"}
    <DriveSpacePage />
  {:else if selected && page === "reports"}
    {#key shownFor(selected)}
      <ReportsPage game={selected} />
    {/key}
  {:else if selected && page === "tests"}
    {#key shownFor(selected)}
      <TestsPage game={selected} />
    {/key}
  {:else if selected && page === "changes"}
    {#key shownFor(selected)}
      <ChangesPage game={selected} />
    {/key}
  {:else if selected && page === "timeline"}
    {#key shownFor(selected)}
      <TimelinePage game={selected} />
    {/key}
  {:else if selected && page === "codemap"}
    {#key shownFor(selected)}
      <CodeMapPage game={selected} />
    {/key}
  {:else if selected && page === "makeup"}
    {#key shownFor(selected)}
      <MakeupPage game={selected} />
    {/key}
  {:else if selected && page === "codehealth"}
    {#key shownFor(selected)}
      <CodeHealthPage game={selected} />
    {/key}
  {:else if selected && page === "texts"}
    {#key shownFor(selected)}
      <TextsPage game={selected} />
    {/key}
  {:else if selected && page === "publish"}
    {#key shownFor(selected)}
      <PublishPage game={selected} />
    {/key}
  {:else if selected && page === "modlist"}
    {#key shownFor(selected)}
      <ModListPage game={selected} />
    {/key}
  {:else if selected && page === "gamefiles"}
    {#key shownFor(selected)}
      <GameFilesPage game={selected} />
    {/key}
  {:else if selected && page === "safecopies"}
    {#key shownFor(selected)}
      <SafeCopiesPage game={selected} />
    {/key}
  {:else if selected && page === "memory"}
    {#key shownFor(selected)}
      <MemoryPage game={selected} />
    {/key}
  {:else if selected && page === "performance"}
    {#key shownFor(selected)}
      <PerformancePage game={selected} />
    {/key}
  {:else if selected && page === "search"}
    {#key shownFor(selected)}
      <SearchPage game={selected} />
    {/key}
  {:else if page === "search" && home.state === "ready"}
    <!-- Your own records need no game (0.253.0). -->
    <SearchPage game={null} />
  {:else if selected && page === "saves"}
    {#key shownFor(selected)}
      <SaveExplorerPage game={selected} />
    {/key}
  {:else if selected && page === "plans"}
    {#key shownFor(selected)}
      <PlansPage game={selected} />
    {/key}
  {:else if selected && page === "works"}
    {#key shownFor(selected)}
      <WorksPage game={selected} />
    {/key}
  {:else if selected && page === "explorer"}
    {#key shownFor(selected)}
      <ExplorerPage game={selected} />
    {/key}
  {:else if selected && page === "chat"}
    {#key shownFor(selected)}
      <ChatPage game={selected} />
    {/key}
  {:else if selected && page === "logs"}
    {#key shownFor(selected)}
      <LogsPage game={selected} />
    {/key}
  {:else if selected && page === "mods"}
    {#key shownFor(selected)}
      <ModsPage game={selected} />
    {/key}
  {:else if selected && page === "atlas"}
    {#key shownFor(selected)}
      <AtlasPage game={selected} />
    {/key}
  {:else if selected}
    <WherePage game={selected} {games} {now} />
  {:else if home.state === "reading"}
    <div class="eyebrow accent">{t("home-kicker")}</div>
    <h1>{t("home-reading")}</h1>
  {:else if home.state === "browser"}
    <div class="eyebrow accent">{t("home-kicker")}</div>
    <h1>{t("home-browser-title")}</h1>
    <p class="lead">{t("home-browser-body")}</p>
  {:else if home.state === "failed"}
    <div class="eyebrow accent">{t("home-kicker")}</div>
    <h1>{t("home-failed-title")}</h1>
    <FailurePanel failure={home.failure} onretry={refresh} />
  {:else if page !== "home"}
    <NoGameYet {page} />
  {:else}
    <FirstSteps
      listFound={home.home.list_found}
      listFile={home.home.list_file ?? ""}
      onchanged={() => void refresh()}
    />
  {/if}
{/snippet}

<style>
  /* The bar on top, the activity strip, the workspace (the one row that stretches) and the status bar. The strip had no row of its
     own from 0.21.0 to 0.23.0, so it took the stretching row: a short page, such as one still loading, had an empty band above it
     as tall as the space left over. The bar was two bands until 0.66.0. */
  .shell {
    min-height: 100vh;
    /* The window's width, for the one-column layout below (0.168.0): a container's rem follows the text size, a media query's does not. */
    container: window / inline-size;
    display: grid;
    grid-template-rows: auto auto auto 1fr auto;
  }

  .band {
    height: 4px;
    background: var(--band);
  }

  :global(:root[data-colour="gentle"]) .band {
    height: 3px;
  }

  :global(:root[data-colour="bold"]) .band {
    height: 6px;
  }

  .command-bar,
  /* The version, always in sight (0.25.0: the owner could not find one anywhere); it opens About. */
  .footer-end {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
  }

  .version {
    min-height: var(--control-min);
    padding-inline: 10px;
    font: inherit;
    color: var(--colour-text);
    background: transparent;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    cursor: pointer;
  }

  .version:hover {
    border-color: var(--colour-accent);
  }

  .status-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 24px;
    padding-inline: 24px;
  }

  .command-bar {
    gap: 8px 16px;
    padding: 10px 24px;
    font-size: var(--type-small);
    background: var(--colour-surface);
    border-bottom: 1px solid var(--colour-line);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-inline-end: 8px;
  }

  .house {
    font-size: var(--type-caption);
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--colour-accent);
  }

  .name {
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.15;
  }

  .no-git {
    margin-bottom: 14px;
    padding: 8px 12px;
    border-inline-start: 3px solid var(--colour-risk);
    background: var(--colour-surface-raised);
  }

  .looking-bar {
    flex-basis: 100%;
    padding-bottom: 8px;
  }

  .trail {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 8px;
  }

  .look-again {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin-inline-start: auto;
  }

  /* The pages' list, the page, and the details beside it. The list's column is narrower than the games column it replaced
     (0.66.0), so no page lost width. In rem since 0.168.0, so they grow with the text size (at 100 %: 224 px, 240 to 320 px). */
  .workspace {
    display: grid;
    grid-template-columns: 14rem minmax(0, 1fr) minmax(15rem, 20rem);
  }

  .navigator,
  .inspector {
    padding: 24px 20px;
    background: var(--colour-canvas);
  }

  /* The details beside the page stay in view and never make it longer (0.218.0; phobos-rimworld's slice cg-s3): the column asks for
     no height of its own and is stretched to the row's, and the box in it (DetailsBox) scrolls. A picture opens it out. */
  .inspector {
    display: flex;
    flex-direction: column;
    height: 0;
    min-height: 100%;
    padding: 0;
  }

  :global([data-opened-out]) .inspector {
    height: auto;
  }

  .navigator {
    padding: 16px 10px;
    border-right: 1px solid var(--colour-line);
  }

  .inspector {
    border-left: 1px solid var(--colour-line);
  }

  .canvas {
    padding: 32px;
    background: var(--colour-surface);
    min-width: 0;
  }

  /* From Medium, the top of each page is washed with its colour, fading out; stronger and deeper at Bold (0.126.0). Words read on
     it as on the page colour's shade, which the theme checks hold to 4.5:1. */
  :global(:root[data-colour="medium"]) .canvas {
    background-image: linear-gradient(
      to bottom,
      color-mix(in srgb, var(--page-hue) 8%, transparent),
      transparent 240px
    );
  }

  :global(:root[data-colour="bold"]) .canvas {
    background-image: linear-gradient(
      to bottom,
      color-mix(in srgb, var(--page-hue) 14%, transparent),
      transparent 360px
    );
  }

  .inspector h2 {
    margin-block: 20px 8px;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
  }

  .inspector h2:first-child {
    margin-top: 0;
  }

  .inspector p,
  .legend {
    font-size: var(--type-small);
  }

  .inspector p + p {
    margin-top: 6px;
  }

  .legend-fold {
    margin-block: 20px;
  }

  .legend-fold summary {
    min-height: 24px;
    cursor: pointer;
  }

  /* On the line with its mark, which says that it opens. */
  .legend-fold h2 {
    display: inline;
  }

  .legend {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .swatch {
    flex: none;
    width: 14px;
    height: 14px;
  }

  .observed {
    background: var(--colour-observed);
  }

  .worked {
    border: 2px solid var(--colour-comparison);
  }

  .attention {
    background: var(--colour-accent);
    transform: rotate(45deg) scale(0.8);
  }

  .wrong {
    height: 4px;
    background: var(--colour-risk);
  }

  .found {
    color: var(--colour-observed);
    font-weight: 600;
  }

  .status-bar {
    justify-content: space-between;
    padding-block: 8px;
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
    background: var(--colour-surface);
    border-top: 1px solid var(--colour-line);
  }

  /* Narrower windows, or bigger words (0.168.0): in rem, so the steps come sooner as the words grow. Under 960 px at 100 % text
     (1,920 px at 200 %), the details move under the page and the list of pages stays beside it; under 704 px (1,408 px at 200 %),
     everything is one column. */
  @container window (max-width: 60rem) {
    .workspace {
      grid-template-columns: 14rem minmax(0, 1fr);
    }

    .navigator {
      grid-row: span 2;
    }

    .inspector {
      grid-column: 2;
      height: auto;
      min-height: 0;
      border-left: none;
      border-top: 1px solid var(--colour-line);
    }
  }

  @container window (max-width: 44rem) {
    .workspace {
      grid-template-columns: minmax(0, 1fr);
    }

    .navigator {
      grid-row: auto;
    }

    .inspector {
      grid-column: auto;
    }

    .navigator,
    .inspector {
      border-inline: none;
      border-bottom: 1px solid var(--colour-line);
    }
  }
</style>
