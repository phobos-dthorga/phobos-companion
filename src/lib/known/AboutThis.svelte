<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import type { Place } from "../navigation/place";
  import { formatWhen } from "../shell/dates";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { started } from "../shell/progress";
  import { accountOf, known, loadAccount, TITLE_ID } from "./known.svelte";
  import { kindOn, leadsOf, nameOf, thingAt, thingWords } from "./places";
  import { sureMark, TONE_MARKS, toneOf, wordsOf } from "./presentation";
  import type { Kind } from "./types";

  /**
   * About this (0.253.0; `docs/joined-statements.md`, the owner's card of 5 Dec 2026: "a line and the side panel"): everything known
   * about the one thing in the address, at the top of the panel beside the page. What was read before shows at once while it is read
   * again, and says so. A screen reader hears that its title changed, never the whole of it.
   */
  let {
    place,
    game,
    round = 0,
  }: {
    place: Place;
    game: string;
    /** Goes up at each Look again, which reads the account again too. */
    round?: number;
  } = $props();

  /** How long the address stays on one thing before it is asked about, so passing over several asks once (agent's default). */
  const SETTLE_MS = 400;

  const CHOOSE: Record<Kind, string> = {
    rows: "about-thing-choose-rows",
    versions: "about-thing-choose-versions",
    faults: "about-thing-choose-faults",
    mods: "about-thing-choose-mods",
  };

  const kind = $derived(kindOn(place.page));
  const thing = $derived(thingAt(place));
  const name = $derived(thing ? nameOf(game, thing) : null);

  $effect(() => {
    void name;
    void round;
    void known.changed;
    const asked = untrack(() => thing);
    if (!asked) return;
    const from = game;
    const timer = setTimeout(() => void loadAccount(from, asked), SETTLE_MS);
    return () => clearTimeout(timer);
  });

  const held = $derived(thing ? accountOf(game, thing) : null);
  const account = $derived(held?.account ?? null);
  const title = $derived(
    account?.thing?.title
      ? thing?.kind === "rows"
        ? `${thing.id} ${account.thing.title}`
        : account.thing.title
      : thing
        ? thingWords(thing)
        : "",
  );
  /** The kit's reason where this game has no reader of its own records. */
  const unsupported = $derived(
    account?.supported === false ? (account.limits ?? []) : [],
  );
  const inexact = $derived(
    (account?.statements ?? []).some((one) => sureMark(one) !== null),
  );
</script>

{#if kind}
  <section class="about" aria-labelledby={TITLE_ID}>
    <h2 id={TITLE_ID} tabindex="-1">{t("about-thing-title")}</h2>
    <p class="sr-only" role="status">
      {thing ? t("about-thing-now", { name: thingWords(thing) }) : ""}
    </p>
    {#if !thing}
      <p class="muted">{t(CHOOSE[kind])}</p>
    {:else}
      <p class="thing">{title}</p>
      {#if held?.failure}
        <FailurePanel
          failure={held.failure}
          onretry={() => thing && loadAccount(game, thing)}
        />
      {/if}
      {#if !account && !held?.failure}
        <ProgressBar
          progress={started()}
          fallback={t("about-thing-reading")}
          holdsPicture={false}
        />
      {:else if account}
        {#if unsupported.length > 0}
          {#each unsupported as why, index (index)}<p class="muted">
              {why}
            </p>{/each}
        {:else if (account.statements ?? []).length === 0}
          <p class="muted">{t("about-thing-none")}</p>
        {:else}
          <ul>
            {#each account.statements ?? [] as statement, index (index)}
              {@const mark = sureMark(statement)}
              {@const leads = leadsOf(
                statement,
                place,
                thing.repository ?? account.repository ?? null,
              )}
              <li
                class="tone-{toneOf(statement)}"
                class:first={statement.line}
                class:unknown={statement.sure === "unknown"}
              >
                <p>
                  <span class="mark" aria-hidden="true"
                    >{TONE_MARKS[toneOf(statement)]}</span
                  >
                  {wordsOf(statement)}
                  {#if mark}<span class="sure">{mark}</span>{/if}
                </p>
                <p class="from">
                  {t("about-thing-from", { source: statement.source })}
                </p>
                {#if leads.length > 0}
                  <div class="leads">
                    {#each leads as lead, at (at)}
                      <button
                        type="button"
                        class="action"
                        onclick={() => go(lead.place)}>{lead.words}</button
                      >
                    {/each}
                  </div>
                {/if}
              </li>
            {/each}
          </ul>
          {#if inexact}<p class="from">{t("about-thing-how")}</p>{/if}
        {/if}
        <p class="from">
          {held?.reading
            ? t("about-thing-read-again", { when: formatWhen(held.at) })
            : t("about-thing-read-at", { when: formatWhen(held?.at) })}
        </p>
      {/if}
    {/if}
  </section>
{/if}

<style>
  .about {
    margin-bottom: 20px;
    padding-bottom: 16px;
    font-size: var(--type-small);
    border-bottom: 1px solid var(--colour-line);
  }

  h2 {
    margin: 0 0 8px;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 600;
  }

  p {
    margin: 0;
  }

  .thing {
    margin-bottom: 10px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  ul {
    display: grid;
    gap: 10px;
    margin: 0 0 10px;
    padding: 0;
    list-style: none;
  }

  li {
    --tone: var(--colour-line);
    display: grid;
    gap: 4px;
    padding-inline-start: 10px;
    border-inline-start: 3px solid var(--tone);
    overflow-wrap: anywhere;
  }

  .tone-look {
    --tone: var(--colour-accent);
  }

  .tone-good {
    --tone: var(--colour-success);
  }

  .tone-warn {
    --tone: var(--colour-risk);
  }

  .first {
    border-inline-start-width: 6px;
  }

  .first > p:first-child {
    font-weight: 600;
  }

  .unknown > p:first-child {
    color: var(--colour-text-muted);
  }

  .mark {
    color: var(--tone);
  }

  .tone-plain .mark {
    color: var(--colour-text-muted);
  }

  .sure {
    padding-inline: 6px;
    font-weight: 400;
    color: var(--colour-text-muted);
    border: 1px solid var(--colour-line);
    border-radius: 3px;
    white-space: nowrap;
  }

  .from {
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
  }

  .leads {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .leads .action {
    font-size: var(--type-small);
    text-align: start;
    overflow-wrap: anywhere;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
