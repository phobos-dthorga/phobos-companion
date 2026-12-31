<script lang="ts">
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import { go, goPage } from "../navigation/navigation.svelte";
  import { addressOf, type PageName } from "../navigation/place";
  import { byPage } from "./presentation";
  import { left, unfinishedItems } from "./unfinished.svelte";

  /**
   * The line at the top of the window about the last one (0.248.0; phobos-rimworld's slice sp-s9; the owner's cards of 31 Dec 2026, "Where
   * you were" and "A line until Got it"): that it ended suddenly, the page it was still opening, and each page with something half
   * written, as buttons that go there. It shows only when there is something to say. What cannot be kept is said here too, whatever
   * was pressed before.
   */
  let { page, games }: { page: PageName; games: GameHome[] } = $props();

  /** The most pages named; the rest are behind See everything kept. */
  const MOST = 4;

  const pages = $derived(
    byPage(unfinishedItems().filter(({ key }) => left.before.includes(key))),
  );
  /** Home is where the window opens anyway. */
  const held = $derived(left.held?.page === "home" ? null : left.held);
  const tells = $derived(
    !left.gotIt &&
      (left.suddenly || held !== null || pages.length > 0 || left.unread > 0),
  );
  const problem = $derived(Object.values(left.problems)[0] ?? null);

  function nameOf(where: { page: PageName; game: string | null }): string {
    const name = t(`page-${where.page}`);
    const game = games.find(({ id }) => id === where.game)?.name;
    return game && games.length > 1
      ? t("left-off-page-of", { page: name, game })
      : name;
  }
</script>

{#if problem !== null}
  <p class="line wrong" role="alert">
    {t("left-off-not-kept", { reason: problem })}
  </p>
{/if}
{#if tells}
  <section class="line" aria-labelledby="left-off-title">
    <h2 id="left-off-title" class="title">{t("left-off-title")}</h2>
    {#if held}
      <p>{t("left-off-held", { page: nameOf(held) })}</p>
    {:else if left.suddenly}
      <p>{t("left-off-suddenly")}</p>
    {/if}
    {#if pages.length > 0}<p>{t("left-off-words")}</p>{/if}
    {#if left.unread > 0}
      <p>{t("left-off-unread", { count: left.unread })}</p>
    {/if}
    <div class="buttons">
      {#if held}
        <button type="button" class="action" onclick={() => held && go(held)}
          >{t("left-off-open", { page: nameOf(held) })}</button
        >
      {/if}
      {#each pages.slice(0, MOST) as one (addressOf(one.where))}
        <button type="button" class="action" onclick={() => go(one.where)}
          >{t("left-off-go", {
            page: nameOf(one.where),
            count: one.count,
          })}</button
        >
      {/each}
      {#if pages.length > 0 || left.unread > 0}
        <button
          type="button"
          class="action"
          onclick={() => goPage("settings", { panel: "reopening" })}
          >{t("left-off-all")}</button
        >
      {/if}
      {#if left.suddenly && page !== "home"}
        <button type="button" class="action" onclick={() => goPage("home")}
          >{t("left-off-home")}</button
        >
      {/if}
      <button type="button" class="action" onclick={() => (left.gotIt = true)}
        >{t("left-off-got-it")}</button
      >
    </div>
  </section>
{/if}

<style>
  .line {
    margin-bottom: 14px;
    padding: 10px 14px;
    overflow-wrap: anywhere;
    background: var(--colour-surface-raised);
    border-inline-start: 3px solid var(--colour-accent);
  }

  .wrong {
    border-inline-start-color: var(--colour-risk);
  }

  .title {
    margin-bottom: 4px;
    font-size: 1.0625rem;
    font-weight: 600;
  }

  section p {
    max-width: 80ch;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }
</style>
