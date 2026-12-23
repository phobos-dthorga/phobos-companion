<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { formatTime } from "../shell/dates";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import PlanRequests from "./PlanRequests.svelte";
  import { dollars } from "../shell/money";
  import { asksOnline, byRepository } from "./jobs";
  import { sayNo, sayYes } from "./jobs.svelte";
  import type { PluginPlan } from "./types";

  /**
   * What a plugin's job would do, whole, before any of it is done (0.139.0, `docs/plugin-abilities.md`; the owner's card of 4 Dec 2026,
   * "Every time, shown whole"). It opens over any page, is the Companion's own, and its yes is for this one plan, once. Closing it in
   * any way is no. **Yes can't be pressed for the first moment**, so a press meant for what was under it never says it.
   */
  let { plan }: { plan: PluginPlan } = $props();

  const HELD_MS = 1200;
  let held = $state(true);
  let busy = $state(false);
  let refused = $state<string | null>(null);
  const files = $derived(byRepository(plan.files));
  const replaced = $derived(plan.files.filter((file) => file.replaces).length);

  const close = (event: MouseEvent) =>
    (event.currentTarget as HTMLElement).closest("dialog")?.close();

  async function yes() {
    busy = true;
    refused = await sayYes();
    busy = false;
  }

  onMount(() => {
    const timer = setTimeout(() => (held = false), HELD_MS);
    return () => clearTimeout(timer);
  });
</script>

<WindowDialog
  kicker={t("jobs-plan-kicker", { name: plan.name, version: plan.version })}
  title={plan.title}
  closeLabel={t("jobs-plan-close")}
  width={820}
  height="fit-content"
  onclose={sayNo}
>
  <div class="plan">
    {#if plan.finishes}<p><strong>{t("jobs-plan-finishes")}</strong></p>{/if}
    <h3>{t("jobs-plan-does")}</h3>
    <ul>
      {#each plan.does as line, index (index)}<li>{line}</li>{/each}
    </ul>

    <h3>{t("jobs-plan-uses")}</h3>
    <ul>
      <li class:money={plan.cost}>
        {plan.cost
          ? t("jobs-plan-cost", {
              most: plan.cost.most,
              currency: plan.cost.currency,
            })
          : t(
              plan.asking || plan.finishes
                ? "jobs-plan-free-besides"
                : "jobs-plan-free",
            )}
      </li>
      <li>{t("jobs-plan-minutes", { count: plan.minutes })}</li>
      <li>
        {t(
          plan.online
            ? "jobs-plan-online"
            : asksOnline(plan)
              ? "jobs-plan-offline-besides"
              : "jobs-plan-offline",
        )}
      </li>
    </ul>

    {#if plan.requests.length > 0}<PlanRequests {plan} />{/if}

    <h3>{t("jobs-plan-files")}</h3>
    {#if plan.files.length === 0}
      <p>{t("jobs-plan-no-files")}</p>
    {:else}
      <p>
        {t("jobs-plan-files-count", { count: plan.files.length })}
        <strong
          >{replaced > 0
            ? t("jobs-plan-replaced", { count: replaced })
            : t("jobs-plan-none-replaced")}</strong
        >
      </p>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        class="files"
        role="region"
        tabindex="0"
        aria-label={t("jobs-plan-files")}
      >
        {#each files as of (of.repository)}
          <p class="repository">{of.repository}</p>
          <ul>
            {#each of.replaced as path (path)}
              <li>
                {path} <strong>{t("jobs-plan-file-replaces")}</strong>
              </li>
            {/each}
            {#each of.added as path (path)}
              <li>
                {path} <span class="muted">{t("jobs-plan-file-new")}</span>
              </li>
            {/each}
          </ul>
        {/each}
      </div>
    {/if}

    {#if plan.picks.length > 0}
      <h3>{t("jobs-plan-picks")}</h3>
      <ul>
        {#each plan.picks as pick, index (index)}
          <li>
            {t("jobs-plan-pick", {
              title: pick.title,
              repository: pick.repository,
            })}
          </li>
        {/each}
      </ul>
    {/if}

    <p class="small muted">{t("jobs-plan-word")}</p>
  </div>
  <div aria-live="assertive">
    {#if refused}
      <p class="refused-line">{t("jobs-plan-refused", { reason: refused })}</p>
    {/if}
  </div>
  <div class="buttons">
    {#if !refused}
      <button
        type="button"
        class="action"
        disabled={busy || held}
        onclick={() => void yes()}
        >{plan.asking
          ? t("jobs-plan-yes-cost", { most: dollars(plan.asking.most) })
          : t("jobs-plan-yes")}</button
      >
    {/if}
    <button type="button" class="action" disabled={busy} onclick={close}
      >{t(refused ? "jobs-plan-close" : "jobs-plan-no")}</button
    >
    <span class="small muted until"
      >{t("jobs-plan-until", {
        time: formatTime(new Date(plan.until * 1000)),
      })}</span
    >
  </div>
</WindowDialog>

<style>
  .plan {
    min-height: 0;
    padding-inline-end: 8px;
    overflow-y: auto;
  }

  h3 {
    margin: 12px 0 4px;
    font-size: 1rem;
    font-weight: 600;
  }

  h3:first-child {
    margin-top: 0;
  }

  ul {
    margin: 0;
    padding-inline-start: 20px;
  }

  li,
  p {
    overflow-wrap: anywhere;
  }

  li {
    margin-bottom: 4px;
  }

  .money {
    font-weight: 600;
  }

  .files {
    max-height: 260px;
    margin-top: 6px;
    padding: 8px 12px;
    overflow-y: auto;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .files:focus-visible {
    outline: 3px solid var(--colour-accent);
    outline-offset: 2px;
  }

  .repository {
    margin: 0 0 4px;
    font-weight: 600;
  }

  ul + .repository {
    margin-top: 10px;
  }

  .refused-line {
    margin: 0;
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
  }

  .until {
    margin-inline-start: auto;
  }
</style>
