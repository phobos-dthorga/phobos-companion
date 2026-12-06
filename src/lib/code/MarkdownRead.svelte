<script lang="ts">
  /*
   * A changed Markdown file read as a page (0.154.0; the owner's card of 6 Dec 2026, "Code viewer + Guide"): the whole file as it
   * stands after the change (before it, for a file removed), with its headings, tables and diagrams. The host hands over only a
   * file the viewer's last answer listed (changed_files.rs); the words are shown as text, never as markup.
   */
  import { t } from "../i18n/runtime";
  import MarkdownDocument from "../markdown/MarkdownDocument.svelte";
  import { parseDocument, type DocBlock } from "../markdown/document";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import type { Failure } from "../shell/types";
  import { readChangedFile } from "./desktopClient";
  import type { FileChange } from "./types";

  let {
    game,
    repository,
    commit,
    file,
  }: {
    game: string;
    repository: string;
    commit: string | null;
    file: FileChange;
  } = $props();

  type Reading =
    | { state: "reading" }
    | { state: "ready"; blocks: DocBlock[] }
    | { state: "failed"; failure: Failure };

  let reading = $state<Reading>({ state: "reading" });
  let asked = 0;

  const side = $derived(file.change === "removed" ? "before" : "after");

  async function load() {
    const turn = ++asked;
    reading = { state: "reading" };
    const answer = await readChangedFile({
      game,
      repository,
      commit,
      path: file.path,
      side,
    });
    if (turn !== asked) return;
    reading =
      answer.state === "ready"
        ? {
            state: "ready",
            blocks: parseDocument(new TextDecoder().decode(answer.bytes)),
          }
        : answer;
  }

  $effect(() => {
    void [game, repository, commit, file.path, side];
    void load();
  });
</script>

<div
  class="read"
  role="region"
  aria-label={t("code-read-label", { path: file.path })}
>
  <p class="muted small">
    {side === "before" ? t("code-read-before") : t("code-read-after")}
  </p>
  {#if reading.state === "reading"}
    <p class="muted" role="status">{t("code-read-reading")}</p>
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={load} />
  {:else if reading.blocks.length === 0}
    <p class="note">{t("code-read-empty")}</p>
  {:else}
    <MarkdownDocument blocks={reading.blocks} top={4} />
  {/if}
</div>

<style>
  .read {
    padding: 4px 0 12px;
  }
</style>
