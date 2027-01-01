<script lang="ts">
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import {
    clock,
    leftFor,
    nameOf,
    type Left,
    type Words,
  } from "./presentation";
  import type { Story } from "./types";
  import { STOP_WORDS } from "./words";

  /**
   * What is left for the person (CC7): what needs an answer first, each with the one place to go. Nothing here is answered or started
   * from the page. A plan that was turned back is not on Decisions: its session was told to keep it in its file (0.238.0).
   */
  let { story }: { story: Story } = $props();
  const { here } = thisPage();
  const left = $derived(leftFor(story));

  const said = (need: Left): Words => {
    switch (need.kind) {
      case "waits":
        return { key: "story-need-waits" };
      case "turned":
        return { key: "story-need-turned", args: { count: need.count } };
      case "plan":
        return { key: "story-need-plan", args: { count: need.count } };
      case "unread":
        return { key: "story-need-unread", args: { count: need.count } };
      case "stopped":
        return { key: "story-need-stopped" };
      case "stop":
        return {
          key: STOP_WORDS[need.why] ?? "story-stop-fault",
          args: { to: "" },
        };
      default:
        return { key: "story-need-failed" };
    }
  };
  const who = (need: Left) =>
    need.kind === "turned"
      ? need.repositories.join(", ")
      : need.kind === "unread"
        ? need.sessions
            .map((one) => nameOf(story, one) ?? t("story-nobodys"))
            .join(", ")
        : (nameOf(story, need.session) ??
          ("name" in need && need.name ? need.name : t("story-nobodys")));
</script>

{#if story.waitingKnown === false}
  <p>{t("story-need-unknown")}</p>
{:else if left.length === 0}
  <p>{t("story-need-nothing")}</p>
{/if}
{#if left.length > 0}
  <ul>
    {#each left as need, i (i)}
      <li>
        <div>
          <strong>{who(need)}</strong>
          <div>{t(said(need).key, said(need).args)}</div>
          {#if need.kind === "stopped"}
            <div class="small">{need.subject}</div>
            <div class="small muted">{need.why}</div>
          {/if}
          <div class="small muted">
            {[
              need.at ? clock(need.at, story.window.to) : null,
              "repository" in need ? need.repository : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
        </div>
        {#if need.kind === "turned"}
          <button
            type="button"
            class="action"
            onclick={() =>
              go({
                page: "decisions",
                game: here().game,
                focus: {},
                dialog: null,
              })}>{t("sessions-turned-open")}</button
          >
        {:else if need.kind === "unread"}
          <button
            type="button"
            class="action"
            onclick={() =>
              go({
                page: "sessions",
                game: here().game,
                focus: { tab: "work" },
                dialog: null,
              })}>{t("sessions-open")}</button
          >
        {/if}
      </li>
    {/each}
  </ul>
  <p class="small muted">{t("story-need-how")}</p>
{/if}

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
    gap: 10px;
    margin: 10px 0 8px;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border: 1px solid var(--colour-line);
    border-inline-start: 3px solid var(--colour-accent);
    border-radius: 4px;
    overflow-wrap: anywhere;
  }
  li > div {
    flex: 1 1 12rem;
  }
</style>
