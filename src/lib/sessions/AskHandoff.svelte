<script lang="ts">
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";
  import { leaveMessage } from "./desktopClient";
  import type { Notice } from "./notices";

  /**
   * Asks a session that has grown long for a handoff of what is left (0.251.0; `docs/what-next.md`, CC84): a message with fixed words, left
   * as any other is, which are shown before the press. It approves nothing, and the session goes on meanwhile.
   */
  let { notice }: { notice: Notice } = $props();
  const { locked } = thisPage();
  const how = $props.id();
  let asking = $state(false);
  let said = $state<{ words: string; refused: boolean } | null>(null);

  async function ask() {
    if (asking || !notice.session) return;
    asking = true;
    const answer = await leaveMessage(notice.session, t("notice-long-message"));
    asking = false;
    if (answer.state !== "ready")
      said = { words: answer.failure.detail, refused: true };
    else if (!answer.answer.ok)
      said = {
        words: t("message-refused", { why: answer.answer.refusal ?? "" }),
        refused: true,
      };
    else
      said = {
        words: t("notice-long-asked", { name: notice.name }),
        refused: false,
      };
  }
</script>

{#if notice.session}
  <div>
    <button
      type="button"
      class="action"
      aria-label={t("notice-long-ask-one", { name: notice.name })}
      aria-describedby={how}
      disabled={asking || locked() || said?.refused === false}
      onclick={() => void ask()}>{t("notice-long-ask")}</button
    >
    <p id={how} class="small muted">
      {t("notice-long-tells", { words: t("notice-long-message") })}
    </p>
    <p class="small" class:refused={said?.refused} role="status">
      {said?.words ?? ""}
    </p>
  </div>
{/if}

<style>
  p {
    margin: 4px 0 0;
  }
  p:empty {
    display: none;
  }
  .refused {
    color: var(--colour-risk);
  }
</style>
