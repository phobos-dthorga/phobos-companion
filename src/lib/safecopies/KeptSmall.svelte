<script lang="ts">
  import { onMount } from "svelte";
  import { LOCALE, t } from "../i18n/runtime";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import { formatSize } from "../shell/sizes";
  import { thisPage } from "../shell/thisPage.svelte";
  import { keepSmall, readSmall, stopKeepingSmall } from "./desktopClient";
  import { smallCounts, smallTotals } from "./presentation";
  import type { SmallReading } from "./types";

  const { keepWhile, readsAgain } = thisPage();

  /**
   * Large files, kept small in place (0.226.0; the owner's cards of 23 and 27 Dec 2026): the tools' indexes and the newest copy of
   * each save, by the disk's own compression, so every program reads them as before. Each place says its size, the room it takes on
   * the disk, and how it is kept small or why it can't be. The first time is the owner's press and yes; then the daily run keeps up.
   */
  let reading = $state<SmallReading>({ state: "reading" });
  let progress = $state(started());
  let asking = $state(false);
  let working = $state(false);
  let said = $state("");

  async function read() {
    reading = await readSmall();
  }
  onMount(() => void read());
  readsAgain(["own"], () => (working ? undefined : read()));
  keepWhile(() => working || asking);

  const small = $derived(reading.state === "ready" ? reading.small : null);
  const totals = $derived(small ? smallTotals(small) : null);
  const size = (value: number) => formatSize(value, LOCALE);

  function words(answer: SmallReading): string {
    if (answer.state === "failed")
      return t("safe-copies-small-failed", {
        reason: answer.failure?.detail ?? "",
      });
    if (answer.state !== "ready" || !answer.small) return "";
    if (answer.small.refused)
      return t("safe-copies-small-failed", { reason: answer.small.refused });
    const done = smallCounts(answer.small);
    const parts =
      done.marked > 0
        ? [t("safe-copies-small-marked", { count: done.marked })]
        : [
            t("safe-copies-small-done", {
              count: done.files,
              plain: size(done.bytes),
              room: size(done.disk),
            }),
          ];
    if (done.stayed > 0)
      parts.push(t("safe-copies-small-stayed", { count: done.stayed }));
    if (done.why) parts.push(t("safe-copies-small-stopped", { why: done.why }));
    if (done.firstProblem)
      parts.push(
        t("safe-copies-problems", {
          count: done.failed,
          first: done.firstProblem,
        }),
      );
    return parts.join(" ");
  }

  async function keep() {
    asking = false;
    working = true;
    said = "";
    progress = started();
    said = words(
      await keepSmall((m) => {
        progress = heard(progress, m);
      }),
    );
    await read();
    working = false;
  }

  async function stop() {
    working = true;
    said = "";
    progress = started();
    const answer = await stopKeepingSmall();
    said =
      answer.state === "failed"
        ? t("safe-copies-small-stop-failed", {
            reason: answer.failure?.detail ?? "",
          })
        : t("safe-copies-small-stopped-daily");
    await read();
    working = false;
  }
</script>

{#if reading.state === "failed"}
  <div class="small-files">
    <h3>{t("safe-copies-small-title")}</h3>
    <p class="small">
      {t("safe-copies-small-unread", {
        reason: reading.failure?.detail ?? "",
      })}
    </p>
  </div>
{:else if small && totals}
  <div
    class="small-files"
    role="group"
    aria-labelledby="safe-copies-small-title"
  >
    <h3 id="safe-copies-small-title">{t("safe-copies-small-title")}</h3>
    <table>
      <thead>
        <tr>
          <th scope="col">{t("safe-copies-small-place")}</th>
          <th scope="col">{t("safe-copies-small-files")}</th>
          <th scope="col">{t("safe-copies-size")}</th>
          <th scope="col">{t("safe-copies-small-room")}</th>
          <th scope="col">{t("safe-copies-small-how")}</th>
        </tr>
      </thead>
      <tbody>
        {#each small.places as place (place.name)}
          <tr>
            <th scope="row">{place.name}</th>
            <td>{place.files}</td>
            <td class="figure">{size(place.bytes)}</td>
            <td class="figure"
              >{place.disk === null
                ? t("safe-copies-small-room-unsaid")
                : size(place.disk)}</td
            >
            <td>
              {place.why && place.why !== place.says
                ? t("safe-copies-small-why", { why: place.why })
                : (place.says ?? "")}
              {#if place.stays > 0}
                {t("safe-copies-small-stays", {
                  count: place.stays,
                  share: Math.round((place.staysShare ?? 1) * 100),
                })}
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
    <p class="small">
      {t(
        small.started
          ? "safe-copies-small-lead-started"
          : "safe-copies-small-lead",
      )}
    </p>
    {#if totals.waiting > 0}
      <p>
        {t("safe-copies-small-waiting", {
          count: totals.waiting,
          plain: size(totals.waitingBytes),
        })}
      </p>
      {#if small.wait}
        <p class="small">{t("safe-copies-pack-wait", { why: small.wait })}</p>
      {/if}
    {/if}
    {#if working}
      <ProgressBar {progress} fallback={t("safe-copies-small-working")} />
    {:else if asking}
      <div
        class="confirm"
        role="group"
        aria-label={t("safe-copies-confirm-label")}
      >
        <p>{t("safe-copies-small-confirm")}</p>
        <div class="buttons">
          <button type="button" class="action" onclick={keep}
            >{t("safe-copies-small-yes")}</button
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
    {:else}
      <div class="buttons">
        {#if totals.can && (totals.waiting > 0 || !small.started)}
          <button
            type="button"
            class="action"
            disabled={Boolean(small.wait)}
            onclick={() => {
              said = "";
              asking = true;
            }}>{t("safe-copies-small-press")}</button
          >
        {/if}
        {#if small.started}
          <button type="button" class="action" onclick={stop}
            >{t("safe-copies-small-stop")}</button
          >
        {/if}
      </div>
    {/if}
    {#if said}<p class="small" role="status">{said}</p>{/if}
  </div>
{/if}

<style>
  .small-files {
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
    margin: 0 0 10px;
  }

  table {
    width: 100%;
    margin-bottom: 10px;
    border-collapse: collapse;
  }

  th,
  td {
    padding: 6px 10px 6px 0;
    border-bottom: 1px solid var(--colour-line);
    text-align: start;
    vertical-align: top;
    overflow-wrap: anywhere;
  }

  .figure {
    white-space: nowrap;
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
