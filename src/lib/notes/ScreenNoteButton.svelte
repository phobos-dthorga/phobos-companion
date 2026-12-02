<script lang="ts">
  import { onDestroy, onMount, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { register } from "../shortcuts/registry";
  import { capture } from "../pictures/capture";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import { addressOf } from "../navigation/place";
  import { here } from "../navigation/navigation.svelte";
  import { noteStamp, textOf, type NoteKind } from "./notes";
  import {
    askedAbout,
    noteSaves,
    taken,
    type AskedAbout,
  } from "./saves.svelte";
  import { saveScreenNote } from "./desktopClient";

  /**
   * Something's off (0.22.0; docs/later.md, item 1): one key or this button draws the page as it is, then asks for a few words (or
   * none), and saves both, with the page's address, where agent sessions read them at the start. The picture is taken before the
   * dialog opens, so it shows the page, not the dialog.
   *
   * A note may also be a question (0.130.0): chosen in the dialog on any page, or begun by a part's own Ask a session button, when
   * the picture is of that part and its text goes too. Saving either kind puts a line on the clipboard naming the note's folder, to
   * paste to a session already open.
   */
  let { game, page }: { game: string; page: string } = $props();

  type State =
    | { state: "idle" }
    | { state: "drawing" }
    | {
        state: "writing" | "sending";
        bytes: Uint8Array;
        preview: string;
        address: string;
        when: Date;
        about: string;
        shown: string;
        question: string;
      }
    | {
        state: "saved";
        id: string;
        kind: NoteKind;
        line: string;
        copied: boolean;
      }
    | { state: "failed"; reason: string };

  let note = $state<State>({ state: "idle" });
  let words = $state("");
  let kind = $state<NoteKind>("off");
  let box = $state<HTMLTextAreaElement | null>(null);

  const KINDS: { kind: NoteKind; key: string }[] = [
    { kind: "off", key: "note-kind-off" },
    { kind: "question", key: "note-kind-question" },
  ];

  /** The words a question starts with, there to be sent as they are or typed over; kept while the person has not changed them. */
  function choose(next: NoteKind) {
    if (note.state !== "writing") return;
    const starting = note.question;
    if (next === "question" && words.trim() === "") words = starting;
    if (next === "off" && words === starting) words = "";
    kind = next;
    box?.focus();
  }

  function letGo() {
    if (note.state === "writing" || note.state === "sending")
      URL.revokeObjectURL(note.preview);
  }

  async function begin(asking: AskedAbout | null = null) {
    if (note.state === "drawing" || note.state === "writing") return;
    if (note.state === "sending") return;
    const drawn = asking?.part ?? document.querySelector("main");
    if (!(drawn instanceof HTMLElement)) return;
    const about = asking?.name ?? page;
    const shown = asking ? textOf(asking.part) : "";
    const question = asking?.question ?? t("note-question-start");
    const address = addressOf(here());
    const when = new Date();
    note = { state: "drawing" };
    try {
      const bytes = await capture(drawn);
      const preview = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: "image/png" }),
      );
      kind = asking ? "question" : "off";
      words = asking ? question : "";
      note = {
        state: "writing",
        bytes,
        preview,
        address,
        when,
        about,
        shown,
        question,
      };
    } catch (problem) {
      note = { state: "failed", reason: String(problem) };
    }
  }

  async function send() {
    if (note.state !== "writing") return;
    const drawn = note;
    note = { ...drawn, state: "sending" };
    const sent = { kind, words: words.trim() };
    const answer = await saveScreenNote(drawn.bytes, {
      stamp: noteStamp(drawn.when),
      game,
      page,
      address: drawn.address,
      words: sent.words,
      width: window.innerWidth,
      height: window.innerHeight,
      kind: sent.kind,
      shown: drawn.shown,
    });
    URL.revokeObjectURL(drawn.preview);
    if (answer.state === "ready") {
      noteSaves.count += 1;
      const { id, folder } = answer.saved;
      const line = t("note-line", {
        id,
        folder,
        about: drawn.about,
        kind: sent.kind,
        words: sent.words.replace(/\s+/g, " ") || t("notes-no-words"),
      });
      const copied = await copyLine(line);
      note = { state: "saved", id, kind: sent.kind, line, copied };
    } else {
      note = { state: "failed", reason: answer.failure.detail };
    }
  }

  async function copyLine(line: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(line);
      return true;
    } catch {
      return false;
    }
  }

  async function copyAgain() {
    if (note.state !== "saved") return;
    const saved = note;
    note = { ...saved, copied: await copyLine(saved.line) };
  }

  function cancel() {
    if (note.state !== "writing") return;
    letGo();
    note = { state: "idle" };
  }

  function wordsKey(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void send();
    }
  }

  // A part's own Ask a session button: taken once, then begun as the key would.
  $effect(() => {
    const asking = askedAbout();
    if (!asking) return;
    untrack(() => {
      taken();
      void begin(asking);
    });
  });

  // A question's starting words are chosen, so typing replaces them.
  $effect(() => {
    if (note.state === "writing" && box) untrack(() => box?.select());
  });

  onMount(() =>
    register({
      scope: "everywhere",
      inDialog: false,
      run: { "screen-note": () => void begin() },
    }),
  );
  onDestroy(letGo);
</script>

<span class="screen-note" data-no-picture>
  <button
    type="button"
    class="action"
    disabled={note.state === "drawing"}
    onclick={() => void begin()}
    >{note.state === "drawing" ? t("note-drawing") : t("note-take")}</button
  >
  {#if note.state === "saved" || note.state === "failed"}
    <span class="notice" class:failed={note.state === "failed"} role="status">
      <span
        >{note.state === "saved"
          ? t(note.copied ? "note-saved" : "note-saved-uncopied", {
              id: note.id,
              kind: note.kind,
            })
          : t("note-failed", { reason: note.reason })}</span
      >
      {#if note.state === "saved"}
        <button type="button" class="action" onclick={copyAgain}
          >{t("note-copy-again")}</button
        >
      {/if}
      <button
        type="button"
        class="action"
        aria-label={t("note-dismiss")}
        onclick={() => (note = { state: "idle" })}>✕</button
      >
    </span>
  {/if}
</span>

{#if note.state === "writing" || note.state === "sending"}
  <WindowDialog
    kicker={t(kind === "question" ? "note-kicker-question" : "note-kicker")}
    title={t("note-title", { page: note.about, kind })}
    closeLabel={t("note-cancel")}
    width={720}
    height="fit-content"
    onclose={cancel}
  >
    <div class="body">
      <img
        class="preview"
        src={note.preview}
        alt={t("note-preview", { page: note.about })}
      />
      <div class="kinds" role="group" aria-label={t("note-kind-label")}>
        {#each KINDS as option (option.kind)}
          <button
            type="button"
            class="toggle"
            aria-pressed={kind === option.kind}
            disabled={note.state === "sending"}
            onclick={() => choose(option.kind)}>{t(option.key)}</button
          >
        {/each}
      </div>
      <label for="screen-note-words"
        >{t(
          kind === "question" ? "note-question-label" : "note-words-label",
        )}</label
      >
      <!-- svelte-ignore a11y_autofocus -->
      <textarea
        id="screen-note-words"
        rows="4"
        maxlength="4000"
        bind:value={words}
        bind:this={box}
        onkeydown={wordsKey}
        autofocus
        aria-describedby="screen-note-how"></textarea>
      <p id="screen-note-how" class="muted small">
        {t("note-how", { text: note.shown ? "yes" : "no" })}
      </p>
      <div class="buttons">
        <button
          type="button"
          class="action"
          disabled={note.state === "sending"}
          onclick={send}
          >{note.state === "sending"
            ? t("note-sending")
            : t("note-save")}</button
        >
      </div>
    </div>
  </WindowDialog>
{/if}

<style>
  .screen-note {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
  }

  .notice {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    padding: 4px 10px;
    font-size: var(--type-small);
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-success);
    border-radius: 4px;
    overflow-wrap: anywhere;
  }

  .notice.failed {
    border-color: var(--colour-risk);
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
  }

  .preview {
    display: block;
    width: 100%;
    max-height: 40vh;
    object-fit: contain;
    object-position: top;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .kinds {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  label {
    font-weight: 600;
  }

  textarea {
    width: 100%;
    padding: 8px 10px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    resize: vertical;
  }

  .buttons {
    display: flex;
    justify-content: flex-end;
  }
</style>
