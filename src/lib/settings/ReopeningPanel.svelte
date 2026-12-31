<script lang="ts">
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { placeOf } from "../navigation/place";
  import CopyWords from "../shell/CopyWords.svelte";
  import { formatWhen } from "../shell/dates";
  import { chooseReopening } from "../unfinished/desktopClient";
  import type { Choice, Kept } from "../unfinished/types";
  import {
    choiceIs,
    left,
    letGo,
    unfinishedItems,
  } from "../unfinished/unfinished.svelte";

  /**
   * Open where you left off, on Settings → Games (0.248.0; phobos-rimworld's slice sp-s9; the owner's cards of 31 Dec 2026): the two
   * choices, and everything half written that is kept, each with Take me there, Copy the words and Let go. Nothing goes by its age
   * ("Until you decide"), so this is the one place to let a thing go without its page.
   */
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);
  /** The thing whose Let go is being asked about. */
  let asking = $state<string | null>(null);

  const items = $derived(unfinishedItems());

  async function choose(next: Partial<Choice>, told: string) {
    busy = true;
    said = null;
    const answer = await chooseReopening({ ...left.choice, ...next });
    busy = false;
    if (answer.state === "ready") {
      choiceIs(answer.choice);
      said = { ok: true, words: t(told) };
    } else {
      said = {
        ok: false,
        words: t("reopening-failed", { reason: answer.failure.detail }),
      };
    }
  }

  function goTo(item: Kept) {
    const where = placeOf(item.address);
    if (where) go(where);
  }

  function letItGo(item: Kept) {
    asking = null;
    letGo(item.key);
    said = { ok: true, words: t("reopening-gone", { about: item.about }) };
  }
</script>

{#snippet choice(
  of: keyof Choice,
  title: string,
  body: string,
  on: string,
  off: string,
)}
  <h3 id={`reopening-${of}-title`}>{t(title)}</h3>
  <p class="small">{t(body)}</p>
  <div class="toggles" role="group" aria-labelledby={`reopening-${of}-title`}>
    <button
      type="button"
      class="toggle"
      aria-pressed={left.choice[of]}
      disabled={busy}
      onclick={() => choose({ [of]: true }, on)}>{t("online-on")}</button
    >
    <button
      type="button"
      class="toggle"
      aria-pressed={!left.choice[of]}
      disabled={busy}
      onclick={() => choose({ [of]: false }, off)}>{t("online-off")}</button
    >
  </div>
{/snippet}

<section
  id="settings-reopening"
  class="panel"
  aria-labelledby="reopening-title"
>
  <h2 id="reopening-title">{t("reopening-title")}</h2>
  <p class="small">{t("reopening-body")}</p>
  {@render choice(
    "place",
    "reopening-place-title",
    "reopening-place-body",
    "reopening-place-on",
    "reopening-place-off",
  )}
  {@render choice(
    "words",
    "reopening-words-title",
    "reopening-words-body",
    "reopening-words-on",
    "reopening-words-off",
  )}
  <div aria-live="polite">
    {#if said}
      <p class={said.ok ? "said" : "said refused"} role="status">
        {said.words}
      </p>
    {/if}
  </div>
  <h3 id="reopening-kept-title">{t("reopening-kept-title")}</h3>
  {#if left.unread > 0}
    <p class="small">{t("left-off-unread", { count: left.unread })}</p>
  {/if}
  {#if items.length === 0}
    <p class="small muted">{t("reopening-kept-none")}</p>
  {:else}
    <ul aria-labelledby="reopening-kept-title">
      {#each items as item (item.key)}
        <li>
          <strong>{item.about}</strong>
          <span class="small muted"
            >{formatWhen(new Date(item.at * 1000).toISOString())}</span
          >
          {#if item.begins}<p class="begins">{item.begins}</p>{/if}
          <div class="buttons">
            {#if asking === item.key}
              <div
                class="buttons"
                role="group"
                aria-label={t("reopening-let-go-named", { about: item.about })}
              >
                <span>{t("reopening-let-go-sure")}</span>
                <button
                  type="button"
                  class="action danger"
                  onclick={() => letItGo(item)}
                  >{t("reopening-let-go-yes")}</button
                >
                <button
                  type="button"
                  class="action"
                  onclick={() => (asking = null)}
                  >{t("reopening-let-go-no")}</button
                >
              </div>
            {:else}
              <button
                type="button"
                class="action"
                aria-label={t("reopening-go-named", { about: item.about })}
                onclick={() => goTo(item)}>{t("reopening-go")}</button
              >
              <CopyWords
                words={t("reopening-copy")}
                text={item.content.words}
              />
              <button
                type="button"
                class="action"
                aria-label={t("reopening-let-go-named", { about: item.about })}
                onclick={() => (asking = item.key)}
                >{t("reopening-let-go")}</button
              >
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  h3 {
    margin-block: 12px 4px;
    font-size: 1.0625rem;
    font-weight: 600;
  }

  .small {
    margin-bottom: 8px;
    max-width: 80ch;
  }

  .said {
    margin-top: 6px;
    overflow-wrap: anywhere;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding: 10px 0;
    overflow-wrap: anywhere;
    border-top: 1px solid var(--colour-line);
  }

  .begins {
    max-width: 80ch;
    margin-block: 4px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
</style>
