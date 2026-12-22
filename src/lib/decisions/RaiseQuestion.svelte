<script lang="ts">
  import { agents } from "../agents/state.svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { raiseQuestion } from "./desktopClient";
  import { thisPage } from "../shell/thisPage.svelte";

  const { here } = thisPage();

  /**
   * Make this a question (0.153.0; the owner's answer on the Decisions page, 6 Dec 2026: "The Companion keeps the question; a session
   * writes it"). Put beside a finding: a press keeps the question in the Companion's own folder through the kit's `decisions raise`,
   * and the Decisions page lists it at once; the next agent session in that repository writes it into the repository. Nothing in a
   * repository changes on a press. Shown where the Decisions page is: where the person works with agent sessions.
   */
  let {
    repository,
    id,
    question,
    context,
  }: { repository: string; id: string; question: string; context: string } =
    $props();

  let stage = $state<"idle" | "saving" | "done" | "refused">("idle");
  let reason = $state("");

  async function raise() {
    stage = "saving";
    const answer = await raiseQuestion(repository, id, question, context);
    if (answer.state === "done" && answer.result.ok) {
      stage = "done";
    } else {
      stage = "refused";
      reason =
        answer.state === "done"
          ? (answer.result.refusal ?? "")
          : answer.failure.detail;
    }
  }
</script>

{#if agents.shown}
  <div class="raise" data-no-picture>
    {#if stage === "done"}
      <p class="small good" role="status">{t("raise-done")}</p>
      <button
        type="button"
        class="action"
        onclick={() =>
          go({
            page: "decisions",
            game: here().game,
            focus: {},
            dialog: null,
          })}>{t("decisions-note-go")}</button
      >
    {:else}
      <button
        type="button"
        class="action"
        disabled={stage === "saving"}
        aria-label={t("raise-label", { question })}
        onclick={raise}
        >{stage === "saving" ? t("raise-saving") : t("raise-button")}</button
      >
      {#if stage === "refused"}
        <p class="small" role="status">{t("raise-refused", { reason })}</p>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .raise {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    margin-block: 4px 10px;
  }

  .raise p {
    margin: 0;
  }

  .good {
    color: var(--colour-success);
    font-weight: 600;
  }
</style>
