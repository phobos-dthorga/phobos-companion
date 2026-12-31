<script lang="ts">
  import { t } from "../i18n/runtime";
  import { pluginOn } from "../plugins/state.svelte";
  import {
    go,
    here as hereNow,
    setFocus,
  } from "../navigation/navigation.svelte";
  import { askConnections } from "../connections/desktopClient";
  import { RELATION_KEYS } from "../connections/presentation";
  import ThingHistory from "../connections/ThingHistory.svelte";
  import WatchingRows from "../connections/WatchingRows.svelte";
  import type { Around } from "../connections/types";
  import LimitsNote from "../shell/LimitsNote.svelte";
  import { gatherLimits, tellLimits } from "../shell/limits.svelte";
  import { following, pauseFollowing } from "./follow.svelte";
  import { fileName } from "./presentation";

  /**
   * Follow along (0.147.0; the owner, 5 Dec 2026, by card): what the Companion knows of the place the person's editor is at. Since
   * 0.152.0 on every page, at the top of the panel on the right (the owner, 6 Dec 2026: "follow along on every page"), for the game
   * the file's repository belongs to, whichever game the page shows. The file and line; the thing of the code that holds the line, its connections counted, the test rows that name
   * it and its history (the commits that changed its lines and the changelog entries they wrote). What takes time is asked once the
   * editor has stayed on one thing a moment, so moving the cursor never asks. It never takes the keyboard or the window's focus.
   */

  /** How long the editor stays on one thing before its connections and history are asked (agent default). */
  const SETTLE_MS = 1500;

  const place = $derived(following.place);
  const game = $derived(place?.game ?? "");
  /** Whether the editor's file is a repository's the window can read: its game is on the games list. */
  const here = $derived(Boolean(place?.game));
  /** Whether the Code map of that game is the page shown, so the button moves its middle rather than going there. */
  const onItsMap = $derived(
    hereNow().page === "codemap" && hereNow().game === place?.game,
  );
  const thingId = $derived(place?.thing?.id ?? null);
  const repository = $derived(place?.repository ?? null);

  /** The thing the editor has stayed on, once it has settled. */
  let settled = $state<string | null>(null);
  $effect(() => {
    const id = thingId;
    if (!id) {
      settled = null;
      return;
    }
    const timer = setTimeout(() => (settled = id), SETTLE_MS);
    return () => clearTimeout(timer);
  });

  type Counted = { relation: keyof typeof RELATION_KEYS; count: number };
  type Counts = { groups: Counted[]; limits: string[] };
  /** Each thing's connections, counted, asked once a window's run; asked again when something was missing (0.228.0). */
  const counted = new Map<string, Promise<Counts | null>>();
  let counts = $state<Counts | null>(null);
  /** What is missing from the counts or the history below, said once above them. */
  const limits = gatherLimits();
  tellLimits(() => [counts?.limits]);
  $effect(() => {
    const id = settled;
    const from = repository;
    counts = null;
    if (!id || !from || !here) return;
    const key = `${from}/${id}`;
    if (!counted.has(key))
      counted.set(
        key,
        askConnections<Around>(game, from, "around", id, {
          panel: true,
        }).then((asked) =>
          asked.state === "ready" && asked.answer.ok
            ? {
                groups: asked.answer.data.groups.map((group) => ({
                  relation: group.relation,
                  count: group.count,
                })),
                limits: asked.answer.data.limits ?? [],
              }
            : null,
        ),
      );
    void counted.get(key)!.then((found) => {
      if (found?.limits.length) counted.delete(key);
      if (settled === id) counts = found;
    });
  });

  function onTheMap() {
    if (!place) return;
    const focus = { repository: place.repository, node: place.thing?.id ?? "" };
    if (onItsMap) setFocus(focus);
    else go({ page: "codemap", game: place.game, focus, dialog: null });
  }
</script>

{#if pluginOn("code-editors") && following.on && (place || following.refused)}
  <section class="panel follow" aria-labelledby="follow-title">
    <div class="top">
      <h2 id="follow-title">{t("follow-title")}</h2>
      <button
        type="button"
        class="toggle"
        aria-pressed={following.paused}
        onclick={() => pauseFollowing(!following.paused)}
        >{t("follow-pause")}</button
      >
    </div>
    {#if following.refused}
      <p class="small refused" role="status">
        {t("follow-refused", { address: following.refused })}
      </p>
    {/if}
    {#if place}
      <p class="where">
        {t("follow-where", {
          file: fileName(place.file),
          line: place.line,
          repository: place.repository,
        })}
        <span class="muted small">{place.file}</span>
      </p>
      {#if place.thing}
        <p>
          <strong>{place.thing.name}</strong>
          <span class="muted small">{place.thing.kind}</span>
        </p>
      {:else}
        <p class="muted small">{t("follow-no-thing")}</p>
      {/if}
      <button type="button" class="action" onclick={onTheMap}
        >{place.thing
          ? t("follow-on-map")
          : t("follow-on-map-repository")}</button
      >
      {#if here && place.thing && settled === place.thing.id}
        {#if limits.all.length > 0}
          <LimitsNote limits={limits.all} />
        {/if}
        {#if counts && counts.groups.length > 0}
          <p class="small">
            {counts.groups
              .map((c) =>
                t("follow-count", {
                  relation: t(RELATION_KEYS[c.relation]),
                  count: c.count,
                }),
              )
              .join(" · ")}
          </p>
        {:else if counts}
          <p class="muted small">{t("follow-no-connections")}</p>
        {/if}
        {#key `${place.repository}/${place.thing.id}`}
          <WatchingRows
            {game}
            repository={place.repository}
            node={place.thing.id}
            name={place.thing.name}
            panel
          />
          <ThingHistory
            {game}
            repository={place.repository}
            node={place.thing.id}
            name={place.thing.name}
            auto
            panel
          />
        {/key}
      {:else if here && place.thing}
        <p class="muted small">{t("follow-settling")}</p>
      {/if}
    {/if}
  </section>
{/if}

<style>
  .follow {
    display: flex;
    flex-direction: column;
    gap: 8px;
    border-inline-start: 3px solid var(--colour-accent);
  }

  .follow p {
    margin: 0;
  }

  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: 600;
  }

  .refused {
    color: var(--colour-risk);
  }
</style>
