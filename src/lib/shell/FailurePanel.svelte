<script lang="ts">
  import { t } from "../i18n/runtime";
  import AskSession from "../notes/AskSession.svelte";
  import { failureWords } from "./presentation";
  import type { Failure } from "./types";
  import { thisPage } from "./thisPage.svelte";

  let { failure, onretry }: { failure: Failure; onretry: () => void } =
    $props();

  // A page kept in memory with this on it is let go when it is left, so opening it again tries again (0.210.0).
  thisPage().failsHere();

  const words = $derived(failureWords(failure.code));
</script>

<div data-ask>
  <p class="problem">{t(words.happened)}</p>
  <p>{t("failure-safe")}</p>
  <p>{t(words.next)}</p>
  <div class="buttons">
    <button type="button" class="action" onclick={onretry}
      >{t("action-try-again")}</button
    >
    <AskSession
      about={t("failure-ask", { happened: t(words.happened) })}
      question={t("failure-ask-question")}
    />
  </div>
  <details>
    <summary>{t("failure-details")}</summary>
    <pre>{failure.code}: {failure.detail}</pre>
  </details>
</div>

<style>
  .problem {
    color: var(--colour-risk);
    font-weight: 600;
  }

  p + p {
    margin-top: 6px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }

  details {
    margin-top: 12px;
    font-size: var(--type-small);
  }

  summary {
    min-height: var(--control-min);
    display: flex;
    align-items: center;
    cursor: pointer;
  }

  pre {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
  }
</style>
