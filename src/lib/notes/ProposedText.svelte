<script lang="ts">
  import { onMount } from "svelte";
  import LineDiff from "../chat/LineDiff.svelte";
  import { lineDiff } from "../chat/presentation";
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";

  /**
   * A whole new text the AI proposed (0.225.0; phobos-rimworld's CG34), line by line against the one in the editor. **Use this text**
   * only puts it in the editor, where saving it is still the person's; nothing here writes. The two have keys of their
   * own while it shows.
   */
  let {
    now,
    text,
    why,
    changed,
    problems,
    checking,
    disabled = false,
    onuse,
    onleave,
  }: {
    now: string;
    text: string;
    why: string;
    /** The text in the editor is no longer the one the AI was sent. */
    changed: boolean;
    problems: string[];
    checking: boolean;
    disabled?: boolean;
    onuse: () => void;
    onleave: () => void;
  } = $props();

  const lines = $derived(lineDiff(now, text));
  const added = $derived(lines.filter((line) => line.mark === "+").length);
  const removed = $derived(lines.filter((line) => line.mark === "-").length);

  let heading = $state<HTMLElement | null>(null);

  thisPage().offerKeys(() => ({
    scope: "publish",
    inDialog: false,
    run: {
      "publish.use-proposed": () => {
        if (!disabled) onuse();
      },
      "publish.leave-proposed": () => {
        if (!disabled) onleave();
      },
    },
  }));

  onMount(() => {
    heading?.scrollIntoView({ block: "start" });
    heading?.focus();
  });
</script>

<section class="panel-part" aria-labelledby="proposed-title">
  <h4 id="proposed-title" tabindex="-1" bind:this={heading}>
    {t("proposed-title")}
  </h4>
  {#if why}
    <p class="why">{why}</p>
  {/if}
  <p class="small">{t("proposed-count", { added, removed })}</p>
  <p class="muted small">{t("proposed-key")}</p>
  {#if changed}
    <p class="small warn">{t("proposed-changed")}</p>
  {/if}
  <LineDiff {lines} label={t("proposed-title")} />
  <div aria-live="polite">
    {#if checking}
      <p class="muted small">{t("publish-page-checking")}</p>
    {:else if problems.length > 0}
      <p class="small warn">
        {t("proposed-problems", { count: problems.length })}
      </p>
      <ul class="small">
        {#each problems as problem (problem)}<li>{problem}</li>{/each}
      </ul>
    {:else}
      <p class="small ok">{t("publish-page-no-problems")}</p>
    {/if}
  </div>
  <div class="buttons">
    <button type="button" class="action" {disabled} onclick={onuse}
      >{t("proposed-use")}</button
    >
    <button type="button" class="action" {disabled} onclick={onleave}
      >{t("proposed-leave")}</button
    >
    <span class="muted small">{t("proposed-use-how")}</span>
  </div>
</section>

<style>
  h4 {
    margin: 0 0 6px;
    font-size: 1rem;
    font-weight: 600;
  }

  .why {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .warn {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
  }

  .ok {
    color: var(--colour-success);
  }

  ul {
    margin: 2px 0 0;
    padding-inline-start: 20px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
  }
</style>
