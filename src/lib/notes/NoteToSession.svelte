<script lang="ts">
  import { onMount } from "svelte";
  import { chat, loadChat } from "../chat/state.svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { readSessionWay, startInPanel } from "./desktopClient";
  import type { SessionWay } from "./notes";

  /**
   * Hands a saved screen note to a new session (0.225.0; phobos-rimworld's CG36 and CG37): Claude Code's own panel in the person's
   * editor, and, where they switched it on in Settings → AI, the Chat page. **Both only fill in the words**: the person reads them
   * there and sends them. Where the panel cannot open, the button stays, greyed, and says what is missing.
   */
  let {
    id,
    game,
    repository = null,
  }: { id: string; game: string; repository?: string | null } = $props();

  let way = $state<SessionWay | null>(null);
  let said = $state<string | null>(null);

  onMount(() => {
    void readSessionWay().then((answer) => {
      if (answer.state === "ready") way = answer.way;
    });
    if (!chat.status) void loadChat();
  });

  function missing(found: SessionWay): string | null {
    if (found.state === "no-editor") return t("note-panel-no-editor");
    if (found.state === "no-panel")
      return t("note-panel-none", {
        panel: found.panel,
        editor: found.editor,
      });
    return found.state === "off" ? t("note-panel-off") : null;
  }

  async function start() {
    const answer = await startInPanel(id);
    said =
      answer.state !== "ready"
        ? t("note-panel-failed", { reason: answer.failure.detail })
        : answer.way.state === "ready"
          ? t("note-panel-opened", { editor: answer.way.editor })
          : null;
  }

  function openChat() {
    go({
      page: "chat",
      game,
      focus: { ...(repository ? { repository } : {}), note: id },
      dialog: null,
    });
  }
</script>

{#if way}
  {@const why = missing(way)}
  <button
    type="button"
    class="action"
    disabled={why !== null}
    aria-describedby={why ? `note-panel-why-${id}` : undefined}
    onclick={() => void start()}
    >{t("handoff-open", {
      editor: "editor" in way ? way.editor : "Visual Studio Code",
    })}</button
  >
  {#if why}
    <span id={`note-panel-why-${id}`} class="muted small">{why}</span>
  {/if}
{/if}
{#if chat.shown && chat.status?.notes}
  <button type="button" class="action" onclick={openChat}
    >{t("note-open-chat")}</button
  >
{/if}
{#if said}
  <span class="small" role="status">{said}</span>
{/if}
