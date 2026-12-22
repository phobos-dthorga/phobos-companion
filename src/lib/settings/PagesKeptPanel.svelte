<script lang="ts">
  import { onMount } from "svelte";
  import { readSpeed } from "../about/desktopClient";
  import {
    memoryOfAPage,
    type MemoryOfAPage,
    type SpeedReport,
  } from "../about/speed";
  import { LOCALE, t } from "../i18n/runtime";
  import { choosePagesKept } from "../shell/desktopClient";
  import { PAGES_CHOICES } from "../shell/keep";
  import { keeping, pagesChosen } from "../shell/keeping.svelte";
  import { formatSize } from "../shell/sizes";

  /**
   * Pages kept in memory, on Settings → Games (0.210.0; the owner, 22 Dec 2026: "keeping the previous page you were on in memory so if
   * you were to go back to it, it doesn't have to reload everything all over again"): 0, 1, 3 or 5, starting at 1. What a page costs
   * comes from this PC's own openings (About, How fast pages open), and is said to be unknown until there are enough.
   */
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);
  let report = $state<SpeedReport | null>(null);
  const cost = $derived<MemoryOfAPage | null>(
    report ? memoryOfAPage(report.versions) : null,
  );
  const size = (bytes: number) => formatSize(bytes, LOCALE);

  async function choose(next: number) {
    busy = true;
    said = null;
    const answer = await choosePagesKept(next);
    busy = false;
    if (answer.state !== "ready") {
      said = {
        ok: false,
        words: t("ahead-setting-failed", { reason: answer.failure.detail }),
      };
      return;
    }
    pagesChosen(answer.pages);
    said = { ok: true, words: t("pages-kept-kept", { count: answer.pages }) };
  }

  onMount(async () => {
    const answer = await readSpeed();
    if (answer.state === "ready") report = answer.report;
  });
</script>

<section
  id="settings-pages-kept"
  class="panel"
  aria-labelledby="pages-kept-title"
>
  <h2 id="pages-kept-title">{t("pages-kept-title")}</h2>
  <p class="small">{t("pages-kept-body")}</p>
  {#if keeping.known}
    <div class="toggles" role="group" aria-labelledby="pages-kept-title">
      {#each PAGES_CHOICES as choice (choice)}
        <button
          type="button"
          class="toggle"
          aria-pressed={keeping.most === choice}
          disabled={busy}
          onclick={() => void choose(choice)}>{choice}</button
        >
      {/each}
    </div>
    {#if keeping.short && keeping.most > 0}
      <p class="small" role="status">{t("pages-kept-short")}</p>
    {/if}
  {/if}
  <p class="small muted">
    {cost
      ? t("pages-kept-cost", {
          usual: size(cost.usual),
          most: size(cost.most),
          page: t(`page-${cost.page}`),
        })
      : t("pages-kept-cost-unknown")}
  </p>
  <div aria-live="polite">
    {#if said}
      <p class={said.ok ? "said" : "said refused"} role="status">
        {said.words}
      </p>
    {/if}
  </div>
</section>

<style>
  .small {
    margin-block: 8px;
    max-width: 80ch;
  }

  .said {
    margin-top: 6px;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
