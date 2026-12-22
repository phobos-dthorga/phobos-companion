<script lang="ts">
  import { every } from "./every";
  import { onDestroy } from "svelte";
  import { t } from "../i18n/runtime";
  import { stopReading } from "./desktopClient";
  import { fraction, trail, type ProgressState } from "./progress";
  import { estimate, expectedMs, remember } from "./timing";
  import { thisPage } from "./thisPage.svelte";

  const { inFront } = thisPage();

  /**
   * A bar for work in progress. Filled by a count when the work can be counted ("3 of 23"). When it cannot, it fills against how
   * long the same work took last time and says about how long is left (0.21.0), and only moves when it has never been timed.
   * Always with words saying what is being done; the stages already finished show as a trail above (0.21.0), and the work's latest
   * line of output beneath. `fallback` is said until the work names itself, and is the name its timing is kept by.
   *
   * While a bar is on screen, Save a picture waits for it to go (0.24.0), so a picture shows the page and not its loading.
   * `holdsPicture` is false for a bar that stays up for minutes while the page is already there to see (a memory watch).
   *
   * While the work waits for another reading, it names each one in the way and for how long, with Stop it for the Companion's own
   * (0.205.0): only readings are ever named with one, and stopping a reading changes nothing.
   *
   * `amount` fills it by a measure other than steps (0.142.2: a download's megabytes): how full, from 0 to 1, and the words for it.
   */
  let {
    progress,
    fallback,
    holdsPicture = true,
    amount = null,
  }: {
    progress: ProgressState;
    fallback: string;
    holdsPicture?: boolean;
    amount?: { share: number; words: string } | null;
  } = $props();

  const TICK_MS = 250;

  const share = $derived(fraction(progress));
  const waiting = $derived(progress.waiting);
  const label = $derived(
    waiting ? t("progress-waiting") : progress.label || fallback,
  );
  const finished = $derived(trail(progress));

  // svelte-ignore state_referenced_locally
  const task = fallback;
  const begun = Date.now();
  const expected = expectedMs(task);
  let now = $state(Date.now());
  const guess = $derived(
    expected && !waiting ? estimate(now - begun, expected) : null,
  );

  /** The clock runs only while something on the bar counts by it, and the bar's page is shown. */
  const ticks = $derived(expected !== null || waiting !== null);
  $effect(() => {
    if (!ticks || !inFront()) return;
    now = Date.now();
    return every(TICK_MS, () => (now = Date.now()));
  });

  /** Those the person has asked to stop. */
  let stopped = $state<number[]>([]);
  function stop(id: number): void {
    stopped = [...stopped, id];
    void stopReading(id);
  }

  type InTheWay = NonNullable<ProgressState["waiting"]>[number];
  function named(one: InTheWay): string {
    if (!one.what) return t("progress-waiting-other");
    return one.doing ? `${one.doing} (${one.what})` : one.what;
  }
  /** Seconds while they mean something, then minutes. */
  const LONG_MS = 2 * 60 * 1000;
  function sofar(one: InTheWay): string {
    const ms = Math.max(0, now - one.since);
    return ms < LONG_MS
      ? t("activity-seconds", { seconds: Math.floor(ms / 1000) })
      : t("activity-minutes", { count: Math.floor(ms / 60_000) });
  }

  // The bar goes when its work is done: how long it took is kept for next time.
  onDestroy(() => {
    remember(task, Date.now() - begun);
  });
</script>

<div class="progress" data-picture-wait={holdsPicture ? "" : undefined}>
  {#if finished.stages.length > 0}
    <ol class="trail" aria-label={t("progress-trail")}>
      {#if finished.earlier > 0}
        <li class="earlier">
          {t("progress-earlier", { count: finished.earlier })}
        </li>
      {/if}
      {#each finished.stages as stage, index (index)}
        <li class="done">
          <span class="tick" aria-hidden="true">✓</span>{stage}
        </li>
      {/each}
      <li class="now" aria-current="step">{label}</li>
    </ol>
  {/if}
  <p class="label" role="status">
    {label}
    {#if amount}
      <!-- The bar itself says it to a screen reader, so a download does not speak at every change. -->
      <span class="count" aria-hidden="true">{amount.words}</span>
    {:else if waiting}
      <!-- What is in the way is said below. -->
    {:else if progress.step !== null && progress.of !== null}
      <span class="count"
        >{t("progress-count", { step: progress.step, of: progress.of })}</span
      >
    {:else if guess}
      <span class="count"
        >{guess.secondsLeft !== null
          ? t("progress-left", { seconds: guess.secondsLeft })
          : t("progress-longer")}</span
      >
    {/if}
  </p>
  {#if amount}
    <div
      class="track"
      role="progressbar"
      aria-label={label}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(amount.share * 100)}
      aria-valuetext={amount.words}
    >
      <div class="fill" style:width="{Math.max(2, amount.share * 100)}%"></div>
    </div>
  {:else if share !== null && !waiting}
    <div
      class="track"
      role="progressbar"
      aria-label={label}
      aria-valuemin="0"
      aria-valuemax={progress.of}
      aria-valuenow={progress.step}
      aria-valuetext={t("progress-count", {
        step: progress.step ?? 0,
        of: progress.of ?? 0,
      })}
    >
      <div class="fill" style:width="{Math.max(2, share * 100)}%"></div>
    </div>
  {:else if guess}
    <div
      class="track"
      role="progressbar"
      aria-label={label}
      aria-valuetext={guess.secondsLeft !== null
        ? t("progress-left", { seconds: guess.secondsLeft })
        : t("progress-longer")}
    >
      <div
        class="fill guessed"
        style:width="{Math.max(2, guess.share * 100)}%"
      ></div>
    </div>
  {:else}
    <div
      class="track"
      role="progressbar"
      aria-label={label}
      aria-valuetext={t("progress-working")}
    >
      <div class="fill moving"></div>
    </div>
  {/if}
  {#if waiting && waiting.length > 0}
    <ul class="in-the-way" aria-label={t("progress-in-the-way")}>
      {#each waiting as one, index (one.id ?? `other-${index}`)}
        <li>
          <span class="named">{named(one)}</span>
          <span class="muted">{sofar(one)}</span>
          {#if one.id !== null}
            {@const id = one.id}
            <button
              type="button"
              class="action"
              disabled={stopped.includes(id)}
              aria-label={t("progress-stop-named", { what: named(one) })}
              onclick={() => stop(id)}
              >{stopped.includes(id)
                ? t("progress-stopping")
                : t("progress-stop")}</button
            >
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  <p class="detail muted" aria-hidden="true">{progress.detail || " "}</p>
</div>

<style>
  .progress {
    max-width: 80ch;
    margin-block: 10px;
  }

  .trail {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0 0 8px;
    padding: 0;
    list-style: none;
    font-size: var(--type-small);
  }

  .trail li {
    display: flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    padding: 3px 10px;
    color: var(--colour-text-muted);
    border: 1px solid var(--colour-line);
    border-radius: 999px;
    overflow-wrap: anywhere;
  }

  .trail .done {
    color: var(--colour-text);
    background: var(--colour-surface-soft);
  }

  .tick {
    color: var(--colour-success);
    font-weight: 700;
  }

  .trail .now {
    color: var(--colour-text);
    border-color: var(--colour-accent);
    animation: glow 1.6s ease-in-out infinite;
  }

  .trail .earlier {
    border-style: dashed;
  }

  @keyframes glow {
    50% {
      box-shadow: 0 0 0 3px
        color-mix(in srgb, var(--colour-accent) 35%, transparent);
    }
  }

  .label {
    margin: 0 0 6px;
    font-weight: 600;
  }

  .count {
    margin-inline-start: 8px;
    font-weight: 400;
    color: var(--colour-text-muted);
  }

  .track {
    height: 10px;
    overflow: hidden;
    background: var(--colour-surface-soft);
    border: 1px solid var(--colour-line);
    border-radius: 5px;
  }

  .fill {
    height: 100%;
    background: var(--colour-accent);
    transition: width 200ms ease-out;
  }

  /* Filled against last time's length: the same bar, its edge softened, since it is a guess. */
  .guessed {
    transition: width 250ms linear;
    background: linear-gradient(
      90deg,
      var(--colour-accent) 85%,
      color-mix(in srgb, var(--colour-accent) 40%, transparent)
    );
  }

  /* Work that cannot be counted or guessed: a band that travels. With reduced motion it stands still, a third of the bar, and
     the words carry the meaning. */
  .moving {
    width: 34%;
    animation: travel 1.4s ease-in-out infinite alternate;
  }

  @keyframes travel {
    from {
      margin-inline-start: 0;
    }

    to {
      margin-inline-start: 66%;
    }
  }

  .in-the-way {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--type-small);
  }

  .in-the-way li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    min-height: var(--control-min);
  }

  .in-the-way .named {
    overflow-wrap: anywhere;
  }

  .detail {
    min-height: 1.4em;
    margin: 4px 0 0;
    overflow: hidden;
    font-size: var(--type-caption);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  @media (prefers-reduced-motion: reduce) {
    .trail .now,
    .moving {
      animation: none;
    }
  }
</style>
