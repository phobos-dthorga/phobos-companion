<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { openDialog } from "../navigation/navigation.svelte";
  import ShotThumb from "../gamefiles/ShotThumb.svelte";
  import type { Shot } from "../gamefiles/shots";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import type { Failure } from "../shell/types";
  import { offeredPictures, readCardList, saveCardList } from "./desktopClient";
  import {
    cardsKey,
    changed,
    fileName,
    filtered,
    gaps,
    headingField,
    moved,
    withCard,
    withField,
    withPicture,
    type CardList,
    type Fact,
    type Offered,
    type Tile,
  } from "./cardsForm";
  import type { PicturesReading } from "./pictures";
  import { thisPage } from "../shell/thisPage.svelte";
  import ChangedSince from "../unfinished/ChangedSince.svelte";
  import { isObject, keepEdit } from "../unfinished/keepUnfinished.svelte";

  const { keepWhile, readsAgain } = thisPage();

  /**
   * The card form (0.178.0; the owner's word of 14 Dec 2026, "the tile editing form"): each card's heading and line, each tile's
   * label, line and picture from the mod's own, each fact's label and figure, with tiles and facts added, removed and moved by
   * button. Save the card list sends the whole list; the kit writes it only when it is sound. Presentation only.
   */
  let {
    game,
    repository,
    mod,
    disabled,
    onbusy,
    onsaved,
    onclose,
  }: {
    game: string;
    repository: string;
    mod: string;
    disabled: boolean;
    onbusy: (value: boolean) => void;
    onsaved: (reading: PicturesReading, words: string) => void;
    onclose: () => void;
  } = $props();

  let read = $state<CardList | null>(null);
  let list = $state<CardList | null>(null);
  let listName = $state("");
  let offered = $state<Offered[]>([]);
  let cut = $state(false);
  let failure = $state<Failure | null>(null);
  let refusal = $state("");
  /** The tile whose picture is being chosen, as its card and place. */
  let choosing = $state<{ card: number; tile: number } | null>(null);
  let filter = $state("");
  let limit = $state(48);

  const dirty = $derived(list && read ? changed(list, read) : false);
  const missing = $derived(list ? gaps(list) : []);
  const wholeOf = $derived(
    new Map(offered.map((picture) => [picture.path, picture.whole])),
  );
  const shownPictures = $derived(filtered(offered, filter));

  async function load() {
    failure = null;
    const [answer, pictures] = await Promise.all([
      readCardList(game, repository, mod),
      offeredPictures(game, repository, mod),
    ]);
    if (answer.state === "ready") {
      read = answer.value.spec;
      list = structuredClone(answer.value.spec);
      listName = answer.value.list;
    } else failure = answer.failure;
    if (pictures.state === "ready") {
      offered = pictures.value.pictures;
      cut = pictures.value.cut;
    } else if (!failure) failure = pictures.failure;
  }
  onMount(() => {
    void load();
  });
  // Read again (0.217.0), but never over changes that are not saved: then it says so.
  readsAgain(["repositories"], () => {
    if (!dirty) return load();
    refusal = t("publish-cards-not-read-again");
  });

  function shot(path: string): Shot | null {
    const whole = wholeOf.get(path);
    return whole
      ? { path: whole, name: fileName(path), bytes: 0, taken: 0, source: "" }
      : null;
  }
  function open(picture: Shot) {
    openDialog({
      kind: "picture",
      path: picture.path,
      name: picture.name,
      taken: 0,
    });
  }
  function setCard(index: number, field: string, value: string) {
    if (list)
      list = withCard(list, index, (card) => withField(card, field, value));
  }
  function setTiles(index: number, change: (tiles: Tile[]) => Tile[]) {
    if (list)
      list = withCard(list, index, (card) => ({
        ...card,
        tiles: change(card.tiles ?? []),
      }));
  }
  function setFacts(index: number, change: (facts: Fact[]) => Fact[]) {
    if (list)
      list = withCard(list, index, (card) => ({
        ...card,
        facts: change(card.facts ?? []),
      }));
  }
  function choose(path: string | null) {
    if (!choosing || !list) return;
    const { card, tile } = choosing;
    setTiles(card, (tiles) =>
      tiles.map((item, i) => (i === tile ? withPicture(item, path) : item)),
    );
    choosing = null;
  }
  async function save() {
    if (!list) return;
    onbusy(true);
    failure = null;
    refusal = "";
    const answer = await saveCardList(
      game,
      repository,
      mod,
      $state.snapshot(list) as CardList,
    );
    onbusy(false);
    if (answer.state !== "ready") {
      failure = answer.failure;
      return;
    }
    if (!answer.value.press.ok) {
      refusal = answer.value.press.refusal ?? t("publish-cards-not-saved");
      return;
    }
    read = structuredClone($state.snapshot(list) as CardList);
    edit.done();
    onsaved(answer.value.reading, t("publish-cards-saved"));
  }
  function undo() {
    if (read) list = structuredClone($state.snapshot(read) as CardList);
    refusal = "";
  }

  // A card list changed and not saved.
  keepWhile(() => dirty);
  const textOf = (cards: CardList | null) =>
    JSON.stringify(cards, null, 2) ?? "";
  const edit = keepEdit<CardList>({
    key: () => (read ? cardsKey(game, repository, mod) : null),
    base: () => textOf(read),
    read: () => (dirty ? list : null),
    about: () => t("unfinished-cards", { mod }),
    words: textOf,
    put: (held) => {
      if (held) list = held;
      else undo();
    },
    whole: (held): held is CardList =>
      isObject(held) && Array.isArray(held.cards),
    stored: (held) => textOf(held) === textOf(read),
  });
</script>

<section aria-label={t("publish-cards-title")}>
  <h3>{t("publish-cards-title")}</h3>
  <p>{t("publish-cards-how", { list: listName })}</p>
  {#if failure}<FailurePanel {failure} onretry={load} />{/if}
  {#if refusal}<p role="alert">{refusal}</p>{/if}
  {#if list && edit.earlier}
    <ChangedSince
      what={t("unfinished-cards", { mod })}
      now={textOf(list)}
      kept={textOf(edit.earlier.held)}
      {disabled}
      onuse={edit.use}
      onleave={edit.leave}
    />
  {/if}
  {#if list}
    {#each list.cards as card, c (card.name)}
      {@const heading = headingField(card)}
      <fieldset class="card">
        <legend
          >{t("publish-cards-card", {
            name: card.name,
            layout: card.layout,
          })}</legend
        >
        <label
          >{t(
            heading === "title"
              ? "publish-cards-title-field"
              : "publish-cards-headline",
          )}
          <input
            type="text"
            value={String(card[heading] ?? "")}
            {disabled}
            oninput={(e) => setCard(c, heading, e.currentTarget.value)}
          /></label
        >
        <label
          >{t("publish-cards-line")}
          <input
            type="text"
            value={card.line ?? ""}
            {disabled}
            oninput={(e) => setCard(c, "line", e.currentTarget.value)}
          /></label
        >
        {#if card.tiles}
          <ol class="items">
            {#each card.tiles as tile, i}
              {@const picture = tile.icon ? shot(tile.icon) : null}
              <li>
                <div class="picture">
                  {#if tile.paint}
                    <p class="muted">{t("publish-cards-painted")}</p>
                  {:else if picture}
                    <ShotThumb shot={picture} onopen={open} showDate={false} />
                  {:else if tile.icon}
                    <p class="muted">{fileName(tile.icon)}</p>
                  {:else}
                    <p class="muted">{t("publish-cards-no-picture")}</p>
                  {/if}
                  {#if !tile.paint}
                    <button
                      class="action"
                      type="button"
                      {disabled}
                      aria-label={t("publish-cards-choose-label", {
                        label: tile.label || i + 1,
                      })}
                      onclick={() => {
                        filter = "";
                        limit = 48;
                        choosing = { card: c, tile: i };
                      }}>{t("publish-cards-choose")}</button
                    >
                  {/if}
                </div>
                <div class="fields">
                  <label
                    >{t("publish-cards-label")}
                    <input
                      type="text"
                      value={tile.label}
                      {disabled}
                      oninput={(e) =>
                        setTiles(c, (tiles) =>
                          tiles.map((item, n) =>
                            n === i
                              ? withField(item, "label", e.currentTarget.value)
                              : item,
                          ),
                        )}
                    /></label
                  >
                  <label
                    >{t("publish-cards-line")}
                    <input
                      type="text"
                      value={tile.line ?? ""}
                      {disabled}
                      oninput={(e) =>
                        setTiles(c, (tiles) =>
                          tiles.map((item, n) =>
                            n === i
                              ? withField(item, "line", e.currentTarget.value)
                              : item,
                          ),
                        )}
                    /></label
                  >
                  <div class="buttons">
                    <button
                      class="action"
                      type="button"
                      disabled={disabled || i === 0}
                      aria-label={t("publish-cards-up-label", {
                        label: tile.label || i + 1,
                      })}
                      onclick={() =>
                        setTiles(c, (tiles) => moved(tiles, i, i - 1))}
                      >{t("publish-cards-up")}</button
                    >
                    <button
                      class="action"
                      type="button"
                      disabled={disabled || i === card.tiles.length - 1}
                      aria-label={t("publish-cards-down-label", {
                        label: tile.label || i + 1,
                      })}
                      onclick={() =>
                        setTiles(c, (tiles) => moved(tiles, i, i + 1))}
                      >{t("publish-cards-down")}</button
                    >
                    <button
                      class="action"
                      type="button"
                      {disabled}
                      aria-label={t("publish-cards-remove-label", {
                        label: tile.label || i + 1,
                      })}
                      onclick={() =>
                        setTiles(c, (tiles) => tiles.filter((_, n) => n !== i))}
                      >{t("publish-cards-remove")}</button
                    >
                  </div>
                </div>
              </li>
            {/each}
          </ol>
          <button
            class="action"
            type="button"
            {disabled}
            onclick={() =>
              setTiles(c, (tiles) => [...tiles, { label: "", line: "" }])}
            >{t("publish-cards-add-tile")}</button
          >
        {/if}
        {#if card.facts}
          <ol class="items">
            {#each card.facts as fact, i}
              <li>
                <div class="fields">
                  <label
                    >{t("publish-cards-label")}
                    <input
                      type="text"
                      value={fact.label}
                      {disabled}
                      oninput={(e) =>
                        setFacts(c, (facts) =>
                          facts.map((item, n) =>
                            n === i
                              ? withField(item, "label", e.currentTarget.value)
                              : item,
                          ),
                        )}
                    /></label
                  >
                  {#if fact.count && !fact.figure}
                    <p class="muted">{t("publish-cards-counted")}</p>
                  {:else}
                    <label
                      >{t("publish-cards-figure")}
                      <input
                        type="text"
                        value={fact.figure ?? ""}
                        {disabled}
                        oninput={(e) =>
                          setFacts(c, (facts) =>
                            facts.map((item, n) =>
                              n === i
                                ? withField(
                                    item,
                                    "figure",
                                    e.currentTarget.value,
                                  )
                                : item,
                            ),
                          )}
                      /></label
                    >
                  {/if}
                  <div class="buttons">
                    <button
                      class="action"
                      type="button"
                      disabled={disabled || i === 0}
                      aria-label={t("publish-cards-up-label", {
                        label: fact.label || i + 1,
                      })}
                      onclick={() =>
                        setFacts(c, (facts) => moved(facts, i, i - 1))}
                      >{t("publish-cards-up")}</button
                    >
                    <button
                      class="action"
                      type="button"
                      disabled={disabled || i === card.facts.length - 1}
                      aria-label={t("publish-cards-down-label", {
                        label: fact.label || i + 1,
                      })}
                      onclick={() =>
                        setFacts(c, (facts) => moved(facts, i, i + 1))}
                      >{t("publish-cards-down")}</button
                    >
                    <button
                      class="action"
                      type="button"
                      {disabled}
                      aria-label={t("publish-cards-remove-label", {
                        label: fact.label || i + 1,
                      })}
                      onclick={() =>
                        setFacts(c, (facts) => facts.filter((_, n) => n !== i))}
                      >{t("publish-cards-remove")}</button
                    >
                  </div>
                </div>
              </li>
            {/each}
          </ol>
          <button
            class="action"
            type="button"
            {disabled}
            onclick={() =>
              setFacts(c, (facts) => [...facts, { label: "", figure: "" }])}
            >{t("publish-cards-add-fact")}</button
          >
        {/if}
      </fieldset>
    {/each}
    {#if missing.length}<p role="status">
        {t("publish-cards-gaps", { count: missing.length })}
      </p>{/if}
    <div class="buttons">
      <button
        class="action strong"
        type="button"
        disabled={disabled || !dirty || missing.length > 0}
        onclick={save}>{t("publish-cards-save")}</button
      >
      <button
        class="action"
        type="button"
        disabled={disabled || !dirty}
        onclick={undo}>{t("publish-cards-undo")}</button
      >
      <button class="action" type="button" {disabled} onclick={onclose}
        >{t("publish-cards-close")}</button
      >
    </div>
    {#if dirty}<p class="muted">{t("publish-cards-unsaved")}</p>{/if}
  {/if}
</section>
{#if choosing}
  <WindowDialog
    kicker={t("publish-cards-title")}
    title={t("publish-cards-choose-title")}
    closeLabel={t("publish-cancel")}
    onclose={() => (choosing = null)}
    width={960}
    height="80vh"
  >
    <label
      >{t("publish-cards-filter")}
      <input
        type="search"
        bind:value={filter}
        oninput={() => (limit = 48)}
      /></label
    >
    <p class="muted">
      {t("publish-cards-offered", { count: shownPictures.length })}{cut
        ? ` ${t("publish-cards-offered-cut")}`
        : ""}
    </p>
    <div class="buttons">
      <button class="action" type="button" onclick={() => choose(null)}
        >{t("publish-cards-no-picture-choice")}</button
      >
    </div>
    <div class="offered">
      {#each shownPictures.slice(0, limit) as picture (picture.path)}
        {@const thumb = shot(picture.path)}
        <div class="offer">
          {#if thumb}<ShotThumb
              shot={thumb}
              onopen={open}
              showDate={false}
            />{/if}
          <p class="name">{fileName(picture.path)}</p>
          <button
            class="action"
            type="button"
            aria-label={t("publish-cards-use-label", {
              name: fileName(picture.path),
            })}
            onclick={() => choose(picture.path)}
            >{t("publish-cards-use")}</button
          >
        </div>
      {/each}
    </div>
    {#if shownPictures.length > limit}<button
        class="action"
        type="button"
        onclick={() => (limit += 48)}>{t("publish-cards-more")}</button
      >{/if}
  </WindowDialog>
{/if}

<style>
  .card {
    border: 1px solid var(--colour-line);
    padding: 12px 16px;
    margin: 16px 0;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 8px 0;
  }
  input {
    min-height: 44px;
  }
  .items {
    padding-inline-start: 24px;
  }
  .items > li {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    padding: 12px 0;
    border-bottom: 1px solid var(--colour-line);
  }
  .picture {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 180px;
  }
  .fields {
    flex: 1;
    min-width: 240px;
  }
  .offered {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .offer {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 180px;
  }
  .name {
    overflow-wrap: anywhere;
    margin: 0;
  }
</style>
