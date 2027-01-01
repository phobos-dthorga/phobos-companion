<script lang="ts">
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import LeaveMessage from "./LeaveMessage.svelte";
  import LeftQuestions from "./LeftQuestions.svelte";
  import { SHOWN, type Need } from "./nextWork";
  import type { Notice } from "./notices";
  import When from "./When.svelte";
  import WorkedOutHead from "./WorkedOutHead.svelte";

  /**
   * What needs the person, the longest wait first (0.250.0; `docs/what-next.md`): sessions that wait for an answer, questions on Decisions, one
   * line for a project, and landings that stopped and whose session is not running. The first few are shown; the rest are one press away.
   * Under them, the questions left in sessions' last words (0.251.0), which are a guess and counted apart.
   */
  let {
    items,
    unread,
    questions,
    noticesFailed,
    now,
    busy,
    onleft,
    onaway,
  }: {
    items: readonly Need[];
    /** Projects whose questions did not read. */
    unread: number;
    questions: readonly Notice[];
    /** The questions left in sessions' last words did not read. */
    noticesFailed: boolean;
    now: Date;
    busy: boolean;
    onleft: () => unknown;
    onaway: (keys: string[]) => unknown;
  } = $props();
  const { here } = thisPage();
  let all = $state(false);
  const shown = $derived(all ? items : items.slice(0, SHOWN));

  const keyOf = (need: Need) =>
    need.kind === "session"
      ? `session ${need.session.id ?? need.session.name}`
      : need.kind === "landing"
        ? `landing ${need.by} ${need.what}`
        : `cards ${need.repository}`;
  const open = (
    page: "decisions" | "sessions",
    focus: Record<string, string>,
  ) => go({ page, game: here().game, focus, dialog: null });
</script>

<section class="panel" aria-labelledby="next-needs-title">
  <WorkedOutHead id="next-needs-title" title={t("next-needs-title")} />
  {#if items.length === 0 && questions.length === 0}
    <p>{t("next-needs-none")}</p>
  {/if}
  <ul>
    {#each shown as need (keyOf(need))}
      <li>
        {#if need.kind === "session"}
          <h3>{need.session.name}</h3>
          <p>
            {t("next-needs-session")}
            <span class="small muted"><When iso={need.since} {now} /></span>
          </p>
          <LeaveMessage session={need.session} {onleft} />
        {:else if need.kind === "landing"}
          <h3>{need.what}</h3>
          <p>{t("next-needs-landing", { who: need.by })}</p>
          <p class="small">
            {need.why}
            <span class="muted"><When iso={need.since} {now} /></span>
          </p>
          <button
            type="button"
            class="action"
            onclick={() => open("sessions", { tab: "work" })}
            >{t("next-needs-at-work")}</button
          >
        {:else}
          <h3>
            {t("next-needs-cards", {
              count: need.cards,
              repository: need.repository,
            })}
          </h3>
          <p class="small">
            {need.cards > 1
              ? t("next-needs-oldest", { question: need.question })
              : need.question}
          </p>
          <button
            type="button"
            class="action"
            aria-label={t("next-needs-decisions-of", {
              repository: need.repository,
            })}
            onclick={() =>
              open("decisions", {
                decision: `${need.repository}/${need.id}`,
              })}>{t("next-needs-decisions")}</button
          >
        {/if}
      </li>
    {/each}
  </ul>
  {#if items.length > shown.length}
    <button type="button" class="action" onclick={() => (all = true)}
      >{t("next-others", { count: items.length - shown.length })}</button
    >
  {/if}
  {#if unread > 0}
    <p class="small muted">{t("next-needs-unread", { count: unread })}</p>
  {/if}
  {#if questions.length > 0}
    <LeftQuestions {questions} {now} {busy} {onaway} />
  {:else if noticesFailed}
    <p class="small muted">{t("next-asked-unread")}</p>
  {/if}
</section>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    gap: 6px;
    justify-items: start;
    padding-block: 12px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  li h3,
  li p {
    margin: 0;
  }
</style>
