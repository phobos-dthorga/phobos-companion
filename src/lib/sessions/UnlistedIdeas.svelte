<script lang="ts">
  import { untrack } from "svelte";
  import AskAi from "../ai/AskAi.svelte";
  import { ai, loadAi } from "../ai/state.svelte";
  import type { AiAnswer, AiPrepared } from "../ai/types";
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";
  import {
    keepAnswer,
    prepareIdea,
    readIdeas,
    settleIdea,
  } from "./desktopClient";
  import type { Idea } from "./nextWork";
  import When from "./When.svelte";

  /**
   * Unlisted ideas (0.252.0; phobos-rimworld's slice cc-s29, the owner's card of 1 Jan 2027: "Both ways"; CC77 to CC80): work that no
   * design list holds, left by a session as it ended or asked of an AI on a press. **None has a go and none is started**: the person
   * makes a handoff of it in their own words, keeps it, or waves it away, and then it is not offered again.
   */
  let {
    now,
    round,
    onhandoff,
  }: {
    now: Date;
    round: number;
    /** Begins a handoff with its words; false while another is half written. */
    onhandoff: (idea: Idea) => Promise<boolean>;
  } = $props();
  const { locked } = thisPage();

  let ideas = $state.raw<Idea[] | null>(null);
  let unread = $state("");
  let told = $state<{ words: string; refused: boolean } | null>(null);
  let toldBox = $state<HTMLElement>();
  let pressing = $state(false);
  let asking = $state(0);

  async function load() {
    const got = await readIdeas();
    if (got.state === "ready") ideas = got.answer.ideas;
    unread = got.state === "ready" ? "" : got.failure.detail;
  }
  $effect(() => {
    void round;
    untrack(() => {
      void load();
      if (!ai.status) void loadAi();
    });
  });

  function say(words: string, refused = false) {
    told = { words, refused };
    // Its line may have gone with the press, so the words take the keyboard.
    requestAnimationFrame(() => toldBox?.focus());
  }

  async function settle(idea: Idea, keep: boolean) {
    if (pressing) return;
    pressing = true;
    const got = await settleIdea(idea.id, keep);
    await load();
    pressing = false;
    if (got.state !== "ready") say(got.failure.detail, true);
    else if (!got.answer.ok)
      say(t("next-idea-refused", { why: got.answer.refusal ?? "" }), true);
    else say(t(keep ? "next-idea-kept-told" : "next-idea-waved"));
  }

  async function take(answer: AiAnswer, prepared: AiPrepared) {
    const got = await keepAnswer(answer.text, prepared.service);
    await load();
    if (got.state === "ready" && got.answer.ok) {
      asking++;
      say(t("next-idea-new", { who: prepared.service }));
    } else
      say(
        t("next-idea-refused", {
          why:
            got.state === "ready"
              ? (got.answer.refusal ?? "")
              : got.failure.detail,
        }),
        true,
      );
  }

  async function begin(idea: Idea) {
    if (!(await onhandoff(idea))) say(t("next-idea-half-written"), true);
  }
</script>

<section class="panel" aria-labelledby="next-ideas-title">
  <h2 id="next-ideas-title">{t("next-ideas-title")}</h2>
  <p class="small muted">{t("next-ideas-how")}</p>
  {#if told}
    <p
      bind:this={toldBox}
      class="told small"
      class:refused={told.refused}
      role="status"
      tabindex="-1"
    >
      {told.words}
    </p>
  {/if}
  {#if unread}
    <p class="small refused">{t("next-ideas-unread", { why: unread })}</p>
  {:else if ideas?.length === 0}
    <p>{t("next-ideas-none")}</p>
  {/if}
  <ul>
    {#each ideas ?? [] as idea (idea.id)}
      <li>
        <h3>{idea.idea}</h3>
        {#if idea.why}<p class="small">{idea.why}</p>{/if}
        <p class="small muted">
          {t(idea.how === "asked" ? "next-idea-asked" : "next-idea-left", {
            who: idea.by,
          })}
          <When iso={idea.at} {now} />{#if idea.repository}{" "}· {idea.repository}{/if}
        </p>
        {#if idea.kept}<p class="small">{t("next-idea-kept")}</p>{/if}
        <div class="buttons">
          <button
            type="button"
            class="action"
            aria-label={t("next-idea-handoff-one", { idea: idea.idea })}
            disabled={pressing || locked()}
            onclick={() => begin(idea)}>{t("next-idea-handoff")}</button
          >
          {#if !idea.kept}
            <button
              type="button"
              class="action"
              aria-label={t("next-idea-keep-one", { idea: idea.idea })}
              disabled={pressing || locked()}
              onclick={() => settle(idea, true)}>{t("next-idea-keep")}</button
            >
          {/if}
          <button
            type="button"
            class="action"
            aria-label={t("next-idea-wave-one", { idea: idea.idea })}
            disabled={pressing || locked()}
            onclick={() => settle(idea, false)}>{t("next-idea-wave")}</button
          >
        </div>
      </li>
    {/each}
  </ul>
  {#if ai.status?.ready}
    {#key asking}
      <AskAi
        key="next-idea"
        button={t("next-idea-ask")}
        folded
        prepare={prepareIdea}
        onanswer={(answer, prepared) => {
          void take(answer, prepared);
          return "";
        }}
      />
    {/key}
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
    padding-block: 12px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  li h3 {
    font-size: 1rem;
    line-height: 1.4;
  }
  li h3,
  li p {
    margin: 0;
  }
  .told {
    padding: 8px 12px;
    border: 1px solid var(--colour-success);
    border-radius: 4px;
  }
  .refused {
    color: var(--colour-risk);
  }
  .told.refused {
    border-color: var(--colour-risk);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
