<script lang="ts">
  import { LOCALE, t } from "../i18n/runtime";
  import { openDialog } from "../navigation/navigation.svelte";
  import { formatWhen } from "../shell/dates";
  import Pager from "../shell/Pager.svelte";
  import { pageOf } from "../shell/paging";
  import { formatSize } from "../shell/sizes";
  import { pictureOf } from "./presentation";
  import type { Shot } from "./shots";
  import ShotThumb from "./ShotThumb.svelte";
  import type { GameExtras } from "./types";

  /**
   * What the person made in the game (0.253.0), newest first: characters, blueprints, presets, whatever this game keeps and the tool kit
   * knows. A shelf to look at: it opens the folder a thing is in, and never edits, moves or deletes one. A picture stands beside a
   * thing only where the game itself saved one.
   */
  let {
    made,
    onshow,
  }: {
    made: NonNullable<GameExtras["made"]>;
    onshow: (path: string) => void;
  } = $props();

  const PER_PAGE = 12;
  let page = $state(1);
  const paged = $derived(pageOf(made.list, page, PER_PAGE));
  const pictures = $derived(made.list.some((one) => one.picture));

  function whole(shot: Shot) {
    openDialog({
      kind: "picture",
      path: shot.path,
      name: shot.name,
      taken: shot.taken,
    });
  }
</script>

<section class="panel" aria-labelledby="gamefiles-made">
  <h2 id="gamefiles-made">{t("gamefiles-made-title")}</h2>
  <p class="count">
    {t("gamefiles-made-count", {
      count: made.count,
      size: formatSize(made.bytes, LOCALE),
    })}
  </p>
  <p class="muted small">{t("gamefiles-made-about")}</p>
  <div class="wide">
    <table>
      <thead>
        <tr>
          {#if pictures}<th scope="col">{t("gamefiles-made-picture")}</th>{/if}
          <th scope="col">{t("gamefiles-made-name")}</th>
          <th scope="col">{t("gamefiles-made-kind")}</th>
          <th scope="col">{t("gamefiles-modified")}</th>
          <th scope="col">{t("gamefiles-size")}</th>
          <th scope="col"
            ><span class="visually-hidden">{t("gamefiles-actions")}</span></th
          >
        </tr>
      </thead>
      <tbody>
        {#each paged.items as one (one.path)}
          {@const picture = pictureOf(one)}
          <tr>
            {#if pictures}
              <td>
                {#if picture}
                  <ShotThumb shot={picture} onopen={whole} showDate={false} />
                {/if}
              </td>
            {/if}
            <td class="name">{one.name}</td>
            <td>{one.kind}</td>
            <td>{formatWhen(one.saved)}</td>
            <td class="number">{formatSize(one.bytes, LOCALE)}</td>
            <td>
              <button
                type="button"
                class="action"
                aria-label={t("gamefiles-show-made", {
                  name: one.name,
                  kind: one.kind,
                })}
                onclick={() => onshow(one.path)}>{t("gamefiles-show")}</button
              >
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <Pager
    page={paged.page}
    pages={paged.pages}
    first={paged.first}
    last={paged.last}
    total={paged.total}
    label={t("gamefiles-made-title")}
    onchange={(next) => (page = next)}
  />
</section>

<style>
  h2 {
    margin-bottom: 8px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: 600;
  }

  .count {
    color: var(--colour-comparison);
  }

  .wide {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th,
  td {
    padding: 6px 8px;
    text-align: start;
    border-top: 1px solid var(--colour-line);
  }

  .name {
    overflow-wrap: anywhere;
  }

  .number {
    text-align: end;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
