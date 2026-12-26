<script lang="ts">
  import { onMount } from "svelte";
  import { LOCALE, t } from "../i18n/runtime";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import { formatSize } from "../shell/sizes";
  import { thisPage } from "../shell/thisPage.svelte";
  import { packCopies, readPacking } from "./desktopClient";
  import { packedCounts, packingTotals } from "./presentation";
  import type { PackingReading } from "./types";

  const { keepWhile, readsAgain } = thisPage();

  /**
   * Earlier copies, kept small (0.221.0; the owner's card of 23 Dec 2026): the safe copies keep every earlier copy of a save, and
   * those pack to about a twenty-fifth. It says what waits, what that would free, and what is packed already; packing is the
   * owner's press and yes, and from then on the daily run keeps up. For the whole PC, as the daily run is.
   */
  let reading = $state<PackingReading>({ state: "reading" });
  let progress = $state(started());
  let asking = $state(false);
  let working = $state(false);
  let said = $state("");

  async function read() {
    reading = await readPacking();
  }
  onMount(() => void read());
  readsAgain(["own"], () => (working ? undefined : read()));
  keepWhile(() => working || asking);

  const totals = $derived(
    reading.state === "ready" && reading.packing
      ? packingTotals(reading.packing)
      : null,
  );
  const size = (value: number) => formatSize(value, LOCALE);

  function words(answer: PackingReading): string {
    if (answer.state === "failed")
      return t("safe-copies-pack-failed", {
        reason: answer.failure?.detail ?? "",
      });
    if (answer.state !== "ready" || !answer.packing) return "";
    if (answer.packing.refused)
      return t("safe-copies-pack-failed", { reason: answer.packing.refused });
    const done = packedCounts(answer.packing);
    const parts = [
      t("safe-copies-pack-done", {
        count: done.files,
        plain: size(done.plain),
        packed: size(done.packed),
      }),
    ];
    if (done.left > 0)
      parts.push(
        t("safe-copies-pack-left", { count: done.left, why: done.why ?? "" }),
      );
    if (done.firstProblem)
      parts.push(
        t("safe-copies-problems", {
          count: done.failed,
          first: done.firstProblem,
        }),
      );
    return parts.join(" ");
  }

  async function pack() {
    asking = false;
    working = true;
    said = "";
    progress = started();
    said = words(
      await packCopies((m) => {
        progress = heard(progress, m);
      }),
    );
    await read();
    working = false;
  }
</script>

{#if reading.state === "failed"}
  <div class="earlier">
    <h3>{t("safe-copies-pack-title")}</h3>
    <p class="small">
      {t("safe-copies-pack-unread", { reason: reading.failure?.detail ?? "" })}
    </p>
  </div>
{:else if totals && (totals.waiting > 0 || totals.held.files > 0 || totals.problem || said)}
  <div class="earlier" role="group" aria-labelledby="safe-copies-pack-title">
    <h3 id="safe-copies-pack-title">{t("safe-copies-pack-title")}</h3>
    {#if totals.held.files > 0}
      <p>
        {t("safe-copies-pack-held", {
          count: totals.held.files,
          plain: size(totals.held.plain),
          packed: size(totals.held.packed),
        })}
      </p>
    {/if}
    {#if totals.waiting > 0}
      <p>
        {t("safe-copies-pack-waiting", {
          count: totals.waiting,
          plain: size(totals.waitingBytes),
          about: size(totals.about),
        })}
      </p>
      <p class="small">
        {t(
          totals.started
            ? "safe-copies-pack-lead-started"
            : "safe-copies-pack-lead",
        )}
      </p>
      {#if totals.wait}
        <p class="small">
          {t("safe-copies-pack-wait", { why: totals.wait })}
        </p>
      {/if}
    {/if}
    {#if totals.problem}
      <p class="small">
        {t("safe-copies-pack-unread", { reason: totals.problem })}
      </p>
    {/if}
    {#if working}
      <ProgressBar {progress} fallback={t("safe-copies-pack-working")} />
    {:else if asking}
      <div
        class="confirm"
        role="group"
        aria-label={t("safe-copies-confirm-label")}
      >
        <p>
          {t("safe-copies-pack-confirm", {
            count: totals.waiting,
            plain: size(totals.waitingBytes),
          })}
        </p>
        <div class="buttons">
          <button type="button" class="action" onclick={pack}
            >{t("safe-copies-pack-yes")}</button
          >
          <button
            type="button"
            class="action"
            onclick={() => {
              asking = false;
            }}>{t("safe-copies-cancel")}</button
          >
        </div>
      </div>
    {:else if totals.waiting > 0}
      <button
        type="button"
        class="action"
        disabled={totals.wait !== null}
        onclick={() => {
          said = "";
          asking = true;
        }}>{t("safe-copies-pack-press")}</button
      >
    {/if}
    {#if said}<p class="small" role="status">{said}</p>{/if}
  </div>
{/if}

<style>
  .earlier {
    margin-top: 14px;
    padding-top: 6px;
    border-top: 1px solid var(--colour-line);
  }

  h3 {
    margin: 12px 0 6px;
    font-size: 1rem;
    font-weight: 600;
  }

  p {
    margin-bottom: 10px;
  }

  .confirm {
    margin: 8px 0 10px;
    padding: 10px 14px;
    border-inline-start: 3px solid var(--colour-accent);
    background: var(--colour-surface-soft);
    overflow-wrap: anywhere;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
  }
</style>
