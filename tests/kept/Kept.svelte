<script lang="ts">
  import type { Component } from "svelte";
  import { onMount } from "svelte";
  import {
    back,
    go,
    here,
    setFocus,
  } from "../../src/lib/navigation/navigation.svelte";
  import { place, type PageName } from "../../src/lib/navigation/place";
  import PageFrame from "../../src/lib/shell/PageFrame.svelte";
  import { dispatch, offeredNow } from "../../src/lib/shortcuts/registry";
  import { shortcuts } from "../../src/lib/shortcuts/state.svelte";
  import { readHome } from "../../src/lib/home/desktopClient";
  import type { GameHome } from "../../src/lib/home/types";

  /**
   * Every page of the Companion, kept alive after it is left, for the check of the page rules (AGENTS.md, "The page rules";
   * tests/accessibility/page-rules.spec.ts). The program itself keeps only the last few (tests/accessibility/kept-pages.spec.ts). `home` stands empty here: the page in front while
   * another is hidden.
   */
  const files = import.meta.glob<{ default: Component<never> }>(
    "../../src/lib/*/*Page.svelte",
  );
  const FILE_OF: Record<string, string> = {
    chat: "chat/ChatPage",
    changes: "code/ChangesPage",
    codehealth: "codehealth/CodeHealthPage",
    codemap: "connections/CodeMapPage",
    saves: "saves/SaveExplorerPage",
  };
  const byName = new Map(
    Object.entries(files).map(([path, load]) => {
      const short = path.replace(/^.*src\/lib\//, "").replace(".svelte", "");
      const named = Object.entries(FILE_OF).find(([, file]) => file === short);
      return [
        named?.[0] ?? short.split("/")[1].replace("Page", "").toLowerCase(),
        load,
      ];
    }),
  );

  type One = {
    page: PageName;
    Draws: Component<Record<string, unknown>> | null;
  };
  let kept = $state.raw<One[]>([]);
  let holding = $state<Record<string, boolean>>({});
  let game = $state.raw<GameHome | null>(null);
  let games = $state.raw<GameHome[]>([]);

  async function open(page: PageName, focus: Record<string, string> = {}) {
    if (!kept.some((one) => one.page === page)) {
      const load = byName.get(page);
      const Draws = load
        ? ((await load()).default as unknown as One["Draws"])
        : null;
      kept = [...kept, { page, Draws }];
    }
    go(place(page, "first", focus));
  }

  onMount(async () => {
    const home = await readHome();
    if (home.state === "ready") {
      games = home.home.games;
      game = games[0];
    }
    await open("home");
    window.addEventListener("keydown", (event) =>
      dispatch(
        event,
        shortcuts.saved,
        document.querySelector("dialog[open]") !== null,
      ),
    );
    Object.assign(window, {
      kept: {
        open,
        back,
        setFocus,
        here: () => $state.snapshot(here()),
        offered: offeredNow,
        holding: (page: string) => holding[page] ?? false,
        pages: () => [...byName.keys()],
      },
    });
    document.body.dataset.ready = "";
  });
</script>

<main class="canvas">
  {#each kept as one (one.page)}
    <PageFrame
      page={one.page}
      game="first"
      shown={here().page === one.page}
      onholding={(now) => (holding[one.page] = now)}
    >
      {#if one.Draws}
        <one.Draws
          {game}
          {games}
          kit={{ state: "browser" }}
          ongameadded={() => undefined}
        />
      {/if}
    </PageFrame>
  {/each}
</main>
