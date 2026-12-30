<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { askChanged, askNames } from "../connections/desktopClient";
  import type { Names, Thing } from "../connections/types";
  import { openTheirCode } from "../othercode/navigation";
  import { theirName } from "../othercode/presentation";
  import NameCard from "./NameCard.svelte";
  import OpenInEditor from "../editors/OpenInEditor.svelte";
  import { changedLine } from "../editors/presentation";
  import type { EditorPlace } from "../editors/types";
  import {
    asAlso,
    asCandidate,
    inside,
    namesByLine,
    nodeIdOf,
    sameDeclaration,
    step as stepName,
    wrapNames,
  } from "./names";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import RichText from "../shell/RichText.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import CommitConnections from "../connections/CommitConnections.svelte";
  import { plainText } from "../shell/inline";
  import { heard, started } from "../shell/progress";
  import { readEntryCode } from "./desktopClient";
  import { changeModel } from "./change";
  import ChangedFile from "./ChangedFile.svelte";
  import ChangePicture from "./ChangePicture.svelte";
  import ChangeStory from "./ChangeStory.svelte";
  import FileList from "./FileList.svelte";
  import MarkdownRead from "./MarkdownRead.svelte";
  import {
    keepPicture,
    keptPicture,
    PICTURES,
    type PictureName,
  } from "./pictures/kept";
  import { isMarkdownPath } from "../markdown/document";
  import { onCodeColours } from "./codeColours";
  import { highlightLines } from "./highlightCore";
  import {
    byKind,
    entryParts,
    firstFile,
    hunkHtml,
    LINE_MARKS,
    linesOf,
    onePerPath,
    showsLine,
    sides,
    type ViewMode,
  } from "./presentation";
  import type {
    DiffLine,
    EntryCodeData,
    EntryCodeReading,
    EntryRequest,
    FileChange,
  } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";

  const { offerKeys } = thisPage();

  /**
   * The code behind one changelog entry, over the whole window: the commit that wrote the entry, the files it changed with code
   * first, and one file's changes at a time, coloured by what the code is. Works for any game's repository.
   * It opens on a picture of the whole change with what it says beneath (0.239.0; the owner's card of 30 Dec 2026, "Picture first,
   * then it folds"): choosing a file folds the picture to a slim strip, and the code gets the room.
   */
  let {
    game,
    request,
    onclose,
  }: { game: string; request: EntryRequest; onclose: () => void } = $props();

  /** The four ways to read it, each with its words. */
  const MODES: [ViewMode, string][] = [
    ["changes", "code-mode-changes"],
    ["new", "code-mode-new"],
    ["old", "code-mode-old"],
    ["connections", "code-mode-connections"],
  ];
  /** The most changed lines the tools keep for one file (phobos-modkit `changes`). */
  const FILE_LINE_LIMIT = 600;
  /**
   * The languages whose names the kit reads: C# exactly (0.79.0), Lua, Python and XML by name (0.81.0; TypeScript, Svelte and
   * Rust since 0.99.0), and a data file by the
   * rules of the game's table, where it has one (0.83.0); a data file no rule reads comes back with no names.
   */
  const NAMED_LANGUAGES = [
    "csharp",
    "lua",
    "python",
    "xml",
    "json",
    "typescript",
    "svelte",
    "rust",
  ];

  let reading = $state<EntryCodeReading>({ state: "reading" });
  let progress = $state(started());
  let chosen = $state<string | null>(null);
  let mode = $state<ViewMode>("changes");
  /** Whether the picture of the change has the room, or is folded to a strip over the code. */
  let pictured = $state(true);
  /** The file pointed at, in the picture or in the list: each answers for the other. */
  let over = $state<string | null>(null);
  /** A Markdown file read as a page (0.154.0) instead of its changes; kept as the person moves between files. */
  let readAsPage = $state(false);
  /** Each opened file's hunks as HTML, one piece a line; plain until the colours arrive. */
  let painted = $state<Record<string, string[][]>>({});

  const parts = $derived(entryParts(request.entry));
  /** What the entry says past the title; nothing where the title is already the whole of it. */
  const rest = $derived(parts.lead ? parts.rest : "");
  const code = $derived(
    reading.state === "ready" && reading.found.found
      ? reading.found.code
      : null,
  );
  const file = $derived(
    code?.files.find((candidate) => candidate.path === chosen) ?? null,
  );
  const readable = $derived(
    file !== null && !file.binary && isMarkdownPath(file.path),
  );
  const readsAsPage = $derived(readable && readAsPage);

  /** What the commit changed (0.78.0; docs/code-reading.md step 3), each with where it stood: shared with How it connects. */
  let things = $state<Thing[]>([]);
  /** The thing chosen: its lines are lit, and How it connects is centred on it, so the lines and the picture follow each other. */
  let thing = $state<string | null>(null);

  const chosenThing = $derived(things.find((t) => t.id === thing) ?? null);
  const fileThings = $derived(
    file ? things.filter((t) => t.at?.file === file.path) : [],
  );
  /** For each hunk of the file shown, the places of the chosen thing's lines. */
  const lit = $derived(
    file
      ? file.hunks.map((hunk) =>
          chosenThing?.at?.file === file.path
            ? linesOf(hunk, chosenThing.at)
            : new Set<number>(),
        )
      : [],
  );
  /** The file the chosen thing is in, for its lines beneath the connections picture. */
  const thingFile = $derived(
    chosenThing?.at
      ? (code?.files.find((f) => f.path === chosenThing.at!.file) ?? null)
      : null,
  );
  /** The file whose lines are shown, lit in the list and the strip: in How it connects, the lit thing's, or none. */
  const shownFile = $derived(
    pictured
      ? null
      : mode === "connections"
        ? (thingFile?.path ?? null)
        : chosen,
  );

  /**
   * Where Open in your editor opens the file shown (0.147.0): the name pressed, else the thing lit, else the first line the change
   * added; the file as it now stands. None for binary files and files the change removed.
   */
  const editorPlace = $derived.by((): EditorPlace | null => {
    if (!file || file.binary) return null;
    const line =
      chosenName?.line ??
      (chosenThing?.at?.file === file.path ? chosenThing.at.line : null) ??
      changedLine(file);
    if (line == null) return null;
    return {
      game,
      repository: request.repository,
      file: file.path,
      line,
      column: chosenName ? chosenName.column + 1 : 1,
    };
  });

  async function load() {
    reading = { state: "reading" };
    progress = started();
    const next = await readEntryCode(game, request, (message) => {
      progress = heard(progress, message);
    });
    if (next.state === "ready" && next.found.found)
      next.found.code.files = onePerPath(next.found.code.files);
    reading = next;
    if (next.state === "ready" && next.found.found) {
      const first = firstFile(next.found.code.files);
      if (first) open(first);
      const commit = next.found.code.commit?.hash;
      if (commit) void loadThings(commit);
    }
  }

  /** Reads what the commit changed, quietly: the lines show without it, and the buttons that light a thing come when it does. */
  async function loadThings(commit: string) {
    const asked = await askChanged(game, request.repository, commit);
    if (asked.state === "ready" && asked.answer.ok)
      things = asked.answer.data.things;
  }

  const model = $derived(changeModel(code?.files ?? []));

  /** Opens a file from the list or the picture: the picture folds, so its lines have the room. */
  function read(next: FileChange) {
    if (mode === "connections") mode = "changes";
    unfold(false);
    open(next);
  }

  /** Opens the picture, or folds it. What was pointed at is let go: a piece that goes from under the pointer never says it left. */
  function unfold(open: boolean) {
    pictured = open;
    over = null;
  }

  /** The room beside the files: the ways to read, the picture and what is under it. */
  let right = $state<HTMLElement | null>(null);

  // Folding or opening the picture takes away what stood under it. When that held the keyboard (or a press on the picture let it go),
  // the keyboard goes to what came instead, so scrolling and Tab carry on from there and not from the top of the window. Another
  // file pressed in the folded strip does the same.
  $effect(() => {
    void [pictured, mode, chosen];
    const room = right;
    const held = document.activeElement;
    if (!room) return;
    // The dialog itself, or the picture (kept from reading aloud), holds it only after a press on something with no focus of its own.
    if (held && !held.matches("body, dialog, [aria-hidden='true'] *")) return;
    const next =
      room.querySelector<HTMLElement>(".pane, .connections-pane") ??
      room.querySelector<HTMLElement>('.ways [aria-pressed="true"]');
    next?.focus({ preventScroll: true });
  });

  // Another file starts at its top, and in a small window its lines come into view.
  $effect(() => {
    if (chosen === null || !pane) return;
    pane.scrollTo(0, 0);
    pane.scrollIntoView({ block: "nearest" });
  });

  /** Which of the pictures it is drawn as, kept for next time. */
  let picture = $state(keptPicture());

  function drawAs(name: PictureName) {
    picture = name;
    keepPicture(name);
  }

  /** One way to read the change, from its button or key: the picture folds for it. */
  function look(next: ViewMode) {
    mode = next;
    unfold(false);
  }

  /** Lights a thing's lines, or puts them out when it is lit already, and brings its first line into view. */
  async function light(candidate: Thing) {
    thing = thing === candidate.id ? null : candidate.id;
    await tick();
    document
      .querySelector(".code-viewer-pane .line.lit")
      ?.scrollIntoView({ block: "center" });
  }

  // The chosen thing's file is coloured too, for its lines beneath the picture.
  $effect(() => {
    const shown = thingFile;
    if (mode === "connections" && shown) untrack(() => paint(shown));
  });

  /** Each C# file's names (0.79.0; docs/code-reading.md step 4): read by the kit's names reader in the background. */
  let names = $state<
    Record<
      string,
      | { state: "reading" }
      | { state: "ready"; names: Names }
      | { state: "failed"; reason: string }
    >
  >({});
  /** The name pressed, by its place in the file's reading, and whether its declaration's lines are open on its card. */
  let nameChosen = $state<number | null>(null);
  let snippetOpen = $state(false);
  /** Whether the lines of what a name also stands for in the game's data are open on its card (0.83.0). */
  let alsoOpen = $state(false);
  let pane = $state<HTMLElement | null>(null);
  /** For a name read by name (0.81.0): which of the things it may stand for the card shows. */
  let candidateChosen = $state(0);

  const fileNames = $derived(file ? names[file.path] : undefined);
  const ready = $derived(fileNames?.state === "ready" ? fileNames.names : null);
  const byLine = $derived(ready ? namesByLine(ready) : new Map());
  const chosenName = $derived(
    ready && nameChosen !== null ? (ready.names[nameChosen] ?? null) : null,
  );
  /** The names on the lines the mode shows, in reading order, for the arrow keys. */
  const shownNames = $derived.by(() => {
    const found: { index: number; row: number; column: number }[] = [];
    if (!file || !ready) return found;
    let row = 0;
    for (const hunk of file.hunks)
      for (const line of hunk.lines) {
        if (!showsLine(mode, line.kind)) continue;
        row++;
        if (line.kind === "-" || line.new == null) continue;
        for (const range of byLine.get(line.new) ?? [])
          found.push({ index: range.index, row, column: range.start });
      }
    return found;
  });
  const uses = $derived(
    ready && chosenName
      ? shownNames.filter((s) =>
          sameDeclaration(ready.names[s.index], chosenName),
        ).length
      : 0,
  );
  /** The name pressed, as the thing chosen from those it may stand for when it was read by name. */
  const taken = $derived(
    chosenName ? asCandidate(chosenName, candidateChosen) : null,
  );
  const snippet = $derived(
    ready && taken?.declared.file
      ? (ready.snippets[`${taken.declared.file}:${taken.declared.line}`] ??
          null)
      : null,
  );
  const connectable = $derived(
    taken && taken.declared.file && !inside(taken) ? nodeIdOf(taken) : null,
  );
  /** What a C# name also stands for in the game's data (0.83.0): a DefOf field's Def, with its lines when they were kept. */
  const also = $derived(chosenName ? asAlso(chosenName) : null);
  const alsoSnippet = $derived(
    ready && also?.declared.file
      ? (ready.snippets[`${also.declared.file}:${also.declared.line}`] ?? null)
      : null,
  );
  /**
   * Another author's name for it, for Read their code: only for a game's or another mod's code, never .NET's own. A class a data
   * file names that is not this repository's (0.83.0) is looked for by the name as written.
   */
  const theirs = $derived.by(() => {
    if (chosenName?.their) return chosenName.their;
    const assembly = chosenName?.declared.assembly ?? "";
    if (!chosenName || !assembly) return null;
    if (/^(System|mscorlib|netstandard|Microsoft\.)/.test(assembly))
      return null;
    const id = nodeIdOf(chosenName);
    return id ? theirName(id) : null;
  });

  /**
   * Reads a file's names, quietly and once: C# exactly, Lua, Python and XML by name (0.81.0). The code shows without them, and its
   * names become buttons when they come.
   */
  function readNames(next: FileChange) {
    if (
      !NAMED_LANGUAGES.includes(next.language) ||
      next.binary ||
      next.change === "removed" ||
      names[next.path]
    )
      return;
    names[next.path] = { state: "reading" };
    void askNames(
      game,
      request.repository,
      next.path,
      code?.commit?.hash ?? null,
    ).then((asked) => {
      names[next.path] =
        asked.state === "failed"
          ? { state: "failed", reason: asked.failure.detail }
          : asked.answer.ok
            ? { state: "ready", names: asked.answer.data }
            : { state: "failed", reason: asked.answer.refusal ?? "" };
    });
  }

  /** A line of the file shown, coloured, with its names marked when they have been read. */
  function lineHtml(
    shown: FileChange,
    hunkIndex: number,
    lineIndex: number,
    line: DiffLine,
  ): string {
    const html = painted[shown.path]?.[hunkIndex]?.[lineIndex] ?? "";
    if (!ready || line.kind === "-" || line.new == null) return html;
    return wrapNames(html, byLine.get(line.new) ?? [], (index) =>
      index === nameChosen
        ? "nm-chosen"
        : chosenName && sameDeclaration(ready.names[index], chosenName)
          ? "nm-same"
          : "",
    );
  }

  async function chooseName(index: number | null) {
    nameChosen = index;
    snippetOpen = false;
    alsoOpen = false;
    candidateChosen = 0;
    await tick();
    pane
      ?.querySelector(".nm-chosen")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function pressName(event: MouseEvent) {
    const mark = (event.target as Element | null)?.closest?.(".nm");
    if (mark instanceof HTMLElement && mark.dataset.name)
      void chooseName(Number(mark.dataset.name));
  }

  /** With a name chosen, the arrow keys move between names, Enter goes to its declaration and Escape lets it go. */
  function nameKeys(event: KeyboardEvent) {
    if (nameChosen === null) return;
    const moves: Record<string, "next" | "previous" | "up" | "down"> = {
      ArrowRight: "next",
      ArrowLeft: "previous",
      ArrowDown: "down",
      ArrowUp: "up",
    };
    if (moves[event.key]) {
      const next = stepName(shownNames, nameChosen, moves[event.key]);
      if (next !== null) void chooseName(next);
    } else if (event.key === "Enter" || event.key === "F12") goThere();
    else if (event.key === "Escape") void chooseName(null);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  /** Goes to where the chosen name is declared: its line, when the lines shown hold it; otherwise its lines open on its card. */
  function goThere() {
    if (!ready || !taken?.declared.file) return;
    const declaration = shownNames.find((s) => {
      const candidate = ready.names[s.index];
      return candidate.here && sameDeclaration(candidate, taken);
    });
    if (declaration && declaration.index !== nameChosen)
      void chooseName(declaration.index);
    else snippetOpen = !snippetOpen;
  }

  /** Starts on the first name shown, from a button, so the names can be reached from the keyboard alone. */
  function stepThrough() {
    const first = shownNames[0]?.index ?? null;
    void chooseName(first);
    pane?.focus();
  }

  /** Shows a file at once as plain text, then colours it when its grammar has loaded, and reads its names. */
  function open(next: FileChange) {
    if (chosen !== next.path) {
      nameChosen = null;
      snippetOpen = false;
      alsoOpen = false;
    }
    chosen = next.path;
    paint(next);
    readNames(next);
  }

  function paint(next: FileChange) {
    if (painted[next.path]) return;
    painted[next.path] = next.hunks.map((hunk) => hunkHtml(hunk, null, null));
    void Promise.all(
      next.hunks.map(async (hunk) => {
        const text = sides(hunk);
        const [oldLines, newLines] = await Promise.all([
          highlightLines(next.language, text.old),
          highlightLines(next.language, text.new),
        ]);
        return hunkHtml(hunk, oldLines, newLines);
      }),
    ).then((html) => {
      painted[next.path] = html;
    });
  }

  /** Opens the file before or after the one shown, in the list's order. */
  function stepFile(step: 1 | -1) {
    if (!code) return;
    const files = byKind(code.files).flatMap((group) => group.files);
    if (files.length === 0) return;
    const index = Math.max(
      0,
      files.findIndex((f) => f.path === chosen),
    );
    // With the picture still open, the first press shows the file it would have opened on.
    read(
      pictured
        ? files[index]
        : files[(index + step + files.length) % files.length],
    );
  }

  onMount(() => {
    void load();
    // New code colours (0.77.0): every file is coloured again, the one shown at once.
    const stopColours = onCodeColours(() => {
      painted = {};
      if (file) open(file);
    });
    return stopColours;
  });
  offerKeys({
    scope: "code",
    inDialog: true,
    run: {
      "code.changes": () => look("changes"),
      "code.new": () => look("new"),
      "code.old": () => look("old"),
      "code.connections": () => look("connections"),
      "code.next-file": () => stepFile(1),
      "code.previous-file": () => stepFile(-1),
      "code.read": () => {
        if (readable && !pictured) readAsPage = !readAsPage;
      },
      "code.picture": () => unfold(!pictured),
    },
  });
</script>

<WindowDialog
  copyable
  width={2400}
  height="94vh"
  kicker={t("code-kicker", {
    product: request.product,
    version: request.entry.version,
  })}
  title={plainText(parts.lead || parts.rest)}
  closeLabel={t("code-close")}
  {onclose}
>
  <!-- Until the code is found, or where it never is, the entry's own words stand under the title; after that the story says them. -->
  {#snippet below()}
    {#if rest && !code}
      <p class="entry-rest"><RichText text={rest} /></p>
    {/if}
  {/snippet}
  {#if reading.state === "reading"}
    <ProgressBar {progress} fallback={t("code-reading")} />
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={load} />
  {:else if !reading.found.found}
    <p class="refused">
      {t("code-refused", { reason: reading.found.refusal ?? "" })}
    </p>
  {:else if code}
    {#if code.files.length === 0}
      <p class="lead">{t("code-no-files")}</p>
      <ChangeStory {code} {model} {rest} repository={request.repository} />
    {:else}
      <div class="change" class:folded={!pictured}>
        <FileList
          files={code.files}
          chosen={shownFile}
          {over}
          onopen={read}
          onover={(path) => (over = path)}
        />
        <div class="right" bind:this={right}>
          {@render ways(code)}
          <ChangePicture
            {model}
            {picture}
            additions={code.additions}
            deletions={code.deletions}
            folded={!pictured}
            chosen={shownFile}
            {over}
            onopen={(index) => read(code.files[index])}
            onover={(path) => (over = path)}
          />
          {#if pictured}
            <ChangeStory
              {code}
              {model}
              {rest}
              repository={request.repository}
            />
          {:else}
            {@render readingIt(code)}
          {/if}
        </div>
      </div>
    {/if}
  {/if}
</WindowDialog>

{#snippet ways(code: EntryCodeData)}
  <div class="ways">
    <div class="toggles" role="group" aria-label={t("code-mode-label")}>
      <button
        type="button"
        class="toggle"
        aria-pressed={pictured}
        onclick={() => unfold(true)}>{t("code-mode-picture")}</button
      >
      {#each MODES as [name, words] (name)}
        <button
          type="button"
          class="toggle"
          aria-pressed={!pictured && mode === name}
          onclick={() => look(name)}>{t(words)}</button
        >
      {/each}
    </div>
    {#if pictured}
      <div
        class="toggles drawn-as"
        role="group"
        aria-label={t("code-picture-as")}
      >
        {#each PICTURES as [name, words] (name)}
          <button
            type="button"
            class="toggle"
            aria-pressed={picture === name}
            onclick={() => drawAs(name)}>{t(words)}</button
          >
        {/each}
      </div>
    {:else}
      <span class="muted small"
        >{t("code-totals", {
          files: code.files.length,
          additions: code.additions,
          deletions: code.deletions,
        })}</span
      >
      <!-- What bears on every line read here is said here too, not only under the picture. -->
      {#if !code.commit}
        <p class="attention small">
          <span aria-hidden="true">◆</span>
          {t("code-uncommitted")}
        </p>
      {/if}
      {#if code.filesLeftOut > 0}
        <p class="attention small">
          <span aria-hidden="true">◆</span>
          {t("code-left-out", { count: code.filesLeftOut })}
        </p>
      {/if}
    {/if}
  </div>
{/snippet}

{#snippet readingIt(code: EntryCodeData)}
  {#if mode === "connections"}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <section
      class="connections-pane"
      tabindex="0"
      aria-label={t("code-mode-connections")}
    >
      <CommitConnections
        {game}
        repository={request.repository}
        commit={code.commit?.hash ?? null}
        bind:chosen={thing}
      />
      <!-- The chosen thing's lines in this commit, beneath its picture (0.78.0): the picture first, then the code it is. -->
      {#if thing && !chosenThing && things.length > 0}
        <p class="muted note">{t("code-thing-unchanged")}</p>
      {:else if chosenThing?.at && thingFile}
        {@const at = chosenThing.at}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <section
          class="thing-lines"
          tabindex="0"
          aria-label={t("code-thing-lines-title", {
            name: chosenThing.name,
            file: at.file,
            from: at.line,
            to: at.end,
          })}
        >
          <h3 class="path">
            {t("code-thing-lines-title", {
              name: chosenThing.name,
              file: at.file,
              from: at.line,
              to: at.end,
            })}
          </h3>
          {#each thingFile.hunks as hunk, hunkIndex (hunkIndex)}
            {@const places = linesOf(hunk, at)}
            {#if places.size > 0}
              <div class="lines code-colours">
                {#each hunk.lines as line, lineIndex (lineIndex)}
                  {#if places.has(lineIndex)}
                    <div
                      class="line"
                      class:diff-added={line.kind === "+"}
                      class:diff-removed={line.kind === "-"}
                    >
                      <span class="number">{line.old ?? ""}</span>
                      <span class="number">{line.new ?? ""}</span>
                      <span class="mark diff-sign">{LINE_MARKS[line.kind]}</span
                      >
                      <!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by the highlighter, or by hunkHtml -->
                      <code
                        >{@html painted[thingFile.path]?.[hunkIndex]?.[
                          lineIndex
                        ] ?? ""}</code
                      >
                    </div>
                  {/if}
                {/each}
              </div>
            {/if}
          {/each}
        </section>
      {/if}
    </section>
  {:else}
    {#if file}
      <!-- The pane takes a press on a name, and the keys that move between names once one is chosen (0.79.0). -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
      <section
        class="pane code-viewer-pane"
        tabindex="0"
        aria-label={t("code-pane-label", { path: file.path })}
        bind:this={pane}
        onclick={pressName}
        onkeydown={nameKeys}
      >
        <div class="pane-head">
          <h3 class="path">{file.path}</h3>
          <OpenInEditor place={editorPlace} keyed inDialog />
        </div>
        {#if readable}
          <!-- A Markdown file read as a page, with its tables and diagrams (0.154.0), or its changes. -->
          <div class="toggles" role="group" aria-label={t("code-read-choice")}>
            <button
              type="button"
              class="toggle"
              aria-pressed={!readAsPage}
              onclick={() => (readAsPage = false)}
              >{t("code-read-changes")}</button
            >
            <button
              type="button"
              class="toggle"
              aria-pressed={readAsPage}
              onclick={() => (readAsPage = true)}>{t("code-read-page")}</button
            >
          </div>
        {/if}
        {#if fileThings.length > 0}
          <!-- What the commit changed in this file (0.78.0): press one to light its lines, then see how it connects. -->
          <div class="things">
            <div
              class="toggles"
              role="group"
              aria-label={t("code-things-label")}
            >
              {#each fileThings as candidate (candidate.id)}
                <button
                  type="button"
                  class="toggle"
                  aria-pressed={thing === candidate.id}
                  onclick={() => light(candidate)}
                  >{candidate.name}
                  <span class="muted small"
                    >{t("connections-lines-changed", {
                      count: candidate.linesChanged ?? 0,
                    })}</span
                  ></button
                >
              {/each}
            </div>
            {#if chosenThing && fileThings.includes(chosenThing) && chosenThing.inGraph !== false}
              <button
                type="button"
                class="action"
                onclick={() => (mode = "connections")}
                >{t("code-thing-connections", {
                  name: chosenThing.name,
                })}</button
              >
            {/if}
          </div>
        {/if}
        <!-- Names to follow (0.79.0): how far their reading is, or the card of the one pressed. -->
        {#if fileNames?.state === "reading"}
          <p class="muted note" role="status">
            {t("code-names-reading")}
          </p>
        {:else if fileNames?.state === "failed"}
          <p class="muted note">
            {t("code-names-failed", { reason: fileNames.reason })}
          </p>
        {:else if ready && chosenName && taken}
          <NameCard
            name={taken}
            pressed={chosenName}
            chosenCandidate={candidateChosen}
            onchoose={(index) => {
              candidateChosen = index;
              snippetOpen = false;
            }}
            {uses}
            {snippet}
            {snippetOpen}
            canConnect={connectable !== null}
            their={theirs}
            {also}
            {alsoSnippet}
            {alsoOpen}
            declaredAt={taken.declared.file
              ? {
                  game,
                  repository: request.repository,
                  file: taken.declared.file,
                  line: taken.declared.line ?? 1,
                }
              : null}
            onalso={() => (alsoOpen = !alsoOpen)}
            onalsoconnect={() => {
              if (!also?.node) return;
              thing = also.node;
              mode = "connections";
            }}
            ongo={goThere}
            onconnect={() => {
              thing = connectable;
              mode = "connections";
            }}
            ontheir={() => {
              if (theirs) openTheirCode(game, request.repository, theirs);
            }}
            onletgo={() => {
              void chooseName(null);
              pane?.focus();
            }}
          />
        {:else if ready && shownNames.length > 0}
          <div class="names-help">
            <p class="muted small">{t("code-names-help")}</p>
            <button type="button" class="action" onclick={stepThrough}
              >{t("code-names-start")}</button
            >
          </div>
        {/if}
        {#if file.oldPath && file.oldPath !== file.path}
          <p class="muted note">
            {t("code-renamed-from", { path: file.oldPath })}
          </p>
        {/if}
        {#if readsAsPage}
          <MarkdownRead
            {game}
            repository={request.repository}
            commit={code.commit?.hash ?? null}
            {file}
          />
        {:else if file.binary}
          {#if file.media === undefined}
            <p class="note">{t("code-binary")}</p>
          {:else}
            <ChangedFile
              {game}
              repository={request.repository}
              commit={code.commit?.hash ?? null}
              {file}
            />
          {/if}
        {:else if file.hunks.length === 0}
          <p class="note">{t("code-no-lines")}</p>
        {/if}
        {#each readsAsPage ? [] : file.hunks as hunk, hunkIndex (hunkIndex)}
          {@const first = hunk.lines[0]}
          <p class="hunk-head">
            {t("code-hunk", {
              line: first?.new ?? first?.old ?? 1,
            })}
            {#if hunk.header}
              <span class="hunk-where">{hunk.header}</span>
            {/if}
          </p>
          <div class="lines code-colours">
            {#each hunk.lines as line, lineIndex (lineIndex)}
              {#if showsLine(mode, line.kind)}
                <div
                  class="line"
                  class:diff-added={line.kind === "+"}
                  class:diff-removed={line.kind === "-"}
                  class:lit={lit[hunkIndex]?.has(lineIndex)}
                >
                  {#if mode !== "new"}
                    <span class="number">{line.old ?? ""}</span>
                  {/if}
                  {#if mode !== "old"}
                    <span class="number">{line.new ?? ""}</span>
                  {/if}
                  <span class="mark diff-sign">{LINE_MARKS[line.kind]}</span>
                  <!-- eslint-disable-next-line svelte/no-at-html-tags -- escaped by the highlighter or hunkHtml; names marked by wrapNames -->
                  <code>{@html lineHtml(file, hunkIndex, lineIndex, line)}</code
                  >
                </div>
              {/if}
            {/each}
          </div>
        {/each}
        {#if file.truncated && !readsAsPage}
          <p class="note">
            {t("code-truncated", { lines: FILE_LINE_LIMIT })}
          </p>
        {/if}
      </section>
    {/if}
  {/if}
{/snippet}

<style>
  .entry-rest {
    max-width: 110ch;
    margin: 0;
    font-size: var(--type-small);
  }
  .connections-pane {
    flex: 1 0 240px;
    padding: 0 16px 16px;
    overflow-y: auto;
  }

  /* What the commit changed in the file shown (0.78.0), and the lines of the one chosen: an accent bar at the line's end and its
     numbers in the accent, so a lit line never rests on colour alone over the added and removed tints. */
  .things {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 0 12px 8px;
  }

  .things .toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .line.lit {
    box-shadow: inset -4px 0 0 var(--colour-accent);
  }

  /* Names to follow (0.79.0), marked inside the coloured HTML, so styled through :global. Outlines only, never a background, so
     the code keeps its contrast: a pressed name ringed in the accent, its other uses ringed dotted in the read-from-files colour. */
  .lines :global(.nm) {
    cursor: pointer;
    border-radius: 2px;
  }

  .lines :global(.nm:hover) {
    text-decoration: underline dotted;
  }

  .lines :global(.nm-same) {
    outline: 1px dotted var(--colour-observed);
    outline-offset: 1px;
  }

  .lines :global(.nm-chosen) {
    outline: 2px solid var(--colour-accent);
    outline-offset: 1px;
  }

  .names-help {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 0 12px 8px;
  }

  .names-help p {
    margin: 0;
    max-width: 80ch;
  }

  .line.lit .number {
    color: var(--colour-accent);
    font-weight: 700;
  }

  .thing-lines {
    margin-top: 12px;
    padding: 10px 0;
    overflow-x: auto;
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .refused {
    font-weight: 600;
    color: var(--colour-risk);
  }

  /* The files down the left; the picture, with its story or the code beneath, on the right. */
  .change {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(240px, 340px) minmax(0, 1fr);
    min-height: 0;
    margin: 0 -24px -20px;
    border-top: 1px solid var(--colour-line);
  }

  /* In a low window it scrolls, so neither the picture, its story nor the code is squeezed to a strip. */
  .right {
    display: grid;
    grid-template-rows: auto minmax(260px, 62fr) minmax(180px, 38fr);
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
    border-inline-start: 1px solid var(--colour-line);
  }

  .folded .right {
    display: flex;
    flex-direction: column;
  }

  /* The ways to read it stay in one place, whichever is chosen; how the picture is drawn, or the totals, at the end of the row. */
  .ways {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 16px;
    padding: 10px 16px;
  }

  .ways .toggles {
    margin: 0;
  }

  .ways .drawn-as {
    margin-inline-start: auto;
  }

  /* A stark theme draws none of the three, so it offers no choice between them. */
  :global(:root[data-stark]) .ways .drawn-as {
    display: none;
  }

  .ways .attention {
    flex-basis: 100%;
    margin: 0;
    color: var(--colour-accent);
  }

  /* A size container, so the card of a name pressed can keep to a share of the pane's own height (0.83.0). Its size comes
     from the column it sits in, never from its content. */
  .pane {
    container-type: size;
    flex: 1 0 240px;
    overflow: auto;
    min-width: 0;
    padding: 10px 0;
    background: var(--colour-canvas);
    border-top: 1px solid var(--colour-line);
  }

  .pane-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 16px;
    margin: 0 12px 8px;
  }

  .pane-head .path {
    margin: 0;
  }

  .path {
    margin: 0 12px 6px;
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-size: var(--type-small);
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .note {
    margin: 6px 12px;
    font-size: var(--type-small);
  }

  .hunk-head {
    position: sticky;
    inset-inline-start: 0;
    margin: 10px 0 2px;
    padding: 4px 12px;
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
    background: var(--colour-surface-raised);
  }

  .hunk-where {
    margin-inline-start: 10px;
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    color: var(--colour-text);
  }

  .lines {
    width: max-content;
    min-width: 100%;
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-size: var(--type-caption);
    line-height: 1.55;
  }

  .line {
    display: flex;
  }

  /* Unchanged lines keep the changed lines' indent; a changed line's bar comes from app.css, which this must not outrank. */
  .line:not(.diff-removed):not(.diff-added) {
    border-inline-start: 6px solid transparent;
  }

  .number {
    flex: none;
    width: 6ch;
    padding-inline-end: 1ch;
    text-align: end;
    color: var(--colour-text-muted);
    user-select: none;
  }

  .mark {
    flex: none;
    width: 2ch;
    text-align: center;
    user-select: none;
  }

  code {
    padding-inline-end: 16px;
    font: inherit;
    white-space: pre;
    tab-size: 4;
  }

  @container window (max-width: 56.25rem) {
    .change {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(120px, 30%) minmax(0, 1fr);
      min-height: 480px;
    }

    .pane,
    .connections-pane {
      flex-basis: 320px;
    }

    /* The picture and what the change says scroll as one, so neither is squeezed. */
    .change:not(.folded) .right {
      grid-template-rows: auto 340px auto;
    }

    .right {
      border-block-start: 1px solid var(--colour-line);
      border-inline-start: 0;
    }
  }
</style>
