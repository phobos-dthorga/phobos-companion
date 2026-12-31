<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { t } from "../i18n/runtime";
  import { openDialog } from "../navigation/navigation.svelte";
  import ShotThumb from "../gamefiles/ShotThumb.svelte";
  import { readScreenshots, type Shot } from "../gamefiles/shots";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import WindowDialog from "../shell/WindowDialog.svelte";
  import { heard, started, type ProgressState } from "../shell/progress";
  import type { Failure } from "../shell/types";
  import {
    acceptedGalleryPictures,
    chooseGalleryPicture,
    discardGallery,
    planGallery,
    readGallery,
    sendGallery,
  } from "./desktopClient";
  import {
    isSteamShot,
    moved,
    orderOf,
    pictureOf,
    type Gallery,
    type GalleryEntry,
  } from "./gallery";
  import { thisPage } from "../shell/thisPage.svelte";
  import ChangedSince from "../unfinished/ChangedSince.svelte";
  import { isObject, keepEdit } from "../unfinished/keepUnfinished.svelte";

  const { offerKeys, keepWhile, readsAgain } = thisPage();

  let {
    game,
    repository,
    mod,
    uploads,
    disabled,
    again = 0,
    atWork = false,
    onbusy,
  }: {
    game: string;
    repository: string;
    mod: string;
    uploads: boolean;
    disabled: boolean;
    /** Goes up when a press on the page is done. */
    again?: number;
    /** The page is at work, so nothing is read beside it. */
    atWork?: boolean;
    onbusy: (value: boolean) => void;
  } = $props();
  let galleryState = $state<Gallery | null>(null);
  let draft = $state<GalleryEntry[]>([]);
  let dirty = $state(false);
  let working = $state<ProgressState | null>(null);
  let failure = $state<Failure | null>(null);
  let question = $state<"refresh" | "send" | "discard" | null>(null);
  let source = $state<"steam" | "game" | "accepted" | null>(null);
  let shots = $state<Shot[]>([]);
  let sourceLimit = $state(24);
  let sourceRead = $state(false);
  let sourceAvailable = $state(true);
  let message = $state("");
  let dragging = $state<number | null>(null);

  function remember(value: Gallery) {
    galleryState = value;
    draft = [...(value.wanted ?? value.base ?? [])];
    dirty = false;
  }
  function start() {
    onbusy(true);
    failure = null;
    message = "";
    working = started(t("publish-gallery-working"));
  }
  function finish() {
    working = null;
    onbusy(false);
  }
  function hear(progress: Parameters<typeof heard>[1]) {
    if (working) working = heard(working, progress);
  }
  async function load(refresh = false) {
    start();
    const answer = await readGallery(game, repository, mod, refresh, hear);
    if (answer.state === "ready") remember(answer.value);
    else failure = answer.failure;
    finish();
  }
  onMount(() => {
    void load();
  });
  // Read again (0.217.0) from this PC's own copy, as it opens; a changed order that is not prepared stays, and it says so.
  function readAgain() {
    if (working !== null || atWork) return;
    if (!dirty) return load();
    message = t("publish-gallery-not-read-again");
  }
  readsAgain(["repositories"], readAgain);
  // A press on the page that is done says so by a new number: the same reading again.
  let last = untrack(() => again);
  $effect(() => {
    if (again === last) return;
    last = again;
    untrack(() => void readAgain());
  });
  offerKeys({
    scope: "publish",
    inDialog: false,
    run: {
      "publish.gallery-prepare": () => {
        if (!disabled && dirty) void prepare();
      },
      "publish.gallery-refresh": () => {
        if (!disabled && !dirty && galleryState?.wanted == null)
          question = "refresh";
      },
      "publish.gallery-send": () => {
        if (
          !disabled &&
          uploads &&
          !dirty &&
          galleryState?.hasChanges &&
          galleryState.itemId
        )
          question = "send";
      },
    },
  });

  function open(shot: Shot) {
    openDialog({
      kind: "picture",
      path: shot.path,
      name: shot.name,
      taken: shot.taken,
    });
  }
  function add(shot: Shot) {
    draft = [...draft, { source: shot.path }];
    dirty = true;
  }
  function move(from: number, to: number) {
    draft = moved(draft, from, to);
    dirty = true;
  }
  function remove(index: number) {
    draft = draft.filter((_, i) => i !== index);
    dirty = true;
  }
  async function prepare() {
    start();
    const answer = await planGallery(
      game,
      repository,
      mod,
      orderOf(draft),
      hear,
    );
    if (answer.state === "ready") remember(answer.value);
    else failure = answer.failure;
    finish();
  }
  async function choose() {
    const answer = await chooseGalleryPicture(
      game,
      repository,
      mod,
      t("publish-gallery-choose"),
    );
    if (answer.state === "ready" && answer.value) {
      draft = [...draft, { source: answer.value }];
      dirty = true;
    } else if (answer.state === "failed") failure = answer.failure;
  }
  async function sources(kind: "steam" | "game" | "accepted") {
    source = kind;
    sourceLimit = 24;
    shots = [];
    sourceRead = false;
    sourceAvailable = true;
    start();
    if (kind === "accepted") {
      const answer = await acceptedGalleryPictures(game, repository, mod);
      if (answer.state === "ready") {
        shots = answer.value.list;
        sourceAvailable = answer.value.available;
      } else failure = answer.failure;
    } else {
      const answer = await readScreenshots(game);
      if (answer.state === "ready")
        shots = answer.shots.list.filter((shot) =>
          kind === "steam" ? isSteamShot(shot) : !isSteamShot(shot),
        );
      else failure = answer.failure;
    }
    sourceRead = true;
    finish();
  }
  async function confirmed() {
    const action = question;
    question = null;
    if (action === "refresh") {
      await load(true);
      return;
    }
    start();
    if (action === "discard") {
      const answer = await discardGallery(game, repository, mod);
      if (answer.state === "ready") remember(answer.value);
      else failure = answer.failure;
    } else if (action === "send") {
      const answer = await sendGallery(game, repository, mod, hear);
      if (answer.state === "ready" && answer.value.ok) {
        message = t("publish-gallery-sent");
        const current = await readGallery(game, repository, mod, false, hear);
        if (current.state === "ready") remember(current.value);
        else failure = current.failure;
      } else if (answer.state === "failed") failure = answer.failure;
      else message = answer.value.refusal ?? t("publish-gallery-send-failed");
    }
    finish();
  }

  // A gallery changed and not prepared, or being prepared or sent.
  keepWhile(() => dirty || working !== null);

  /** An order as it is kept: a picture there already by its place in the gallery, one added by its file. */
  type Order = ReturnType<typeof orderOf>;
  const storedOrder = $derived(
    orderOf(galleryState?.wanted ?? galleryState?.base ?? []),
  );
  const edit = keepEdit<Order>({
    key: () =>
      galleryState && (galleryState.base !== null || !galleryState.itemId)
        ? `gallery/${game}/${repository}/${mod}`
        : null,
    base: () =>
      JSON.stringify([
        (galleryState?.base ?? []).map(({ filename }) => filename ?? ""),
        storedOrder,
      ]),
    read: () => (dirty ? orderOf(draft) : null),
    about: () => t("unfinished-gallery", { mod }),
    words: (order) =>
      order
        .map((one) =>
          "source" in one
            ? one.source
            : (known(one.index)?.filename ?? String(one.index + 1)),
        )
        .join("\n"),
    put: (order) => {
      if (order) void putOrder(order);
      else if (galleryState) remember(galleryState);
    },
    whole: (held): held is Order =>
      Array.isArray(held) &&
      held.every(
        (one) =>
          isObject(one) &&
          (typeof one.index === "number" || typeof one.source === "string"),
      ),
    stored: (order) => JSON.stringify(order) === JSON.stringify(storedOrder),
  });
  function known(index: number): GalleryEntry | undefined {
    return [
      ...(galleryState?.wanted ?? []),
      ...(galleryState?.base ?? []),
    ].find((entry) => entry.index === index);
  }
  /**
   * An order from before, put back. The program takes only pictures it has offered in this run, so the ones added then are looked for
   * again; one that is offered no more, such as a file chosen by hand, is named to be chosen again.
   */
  async function putOrder(order: Order) {
    draft = order.flatMap((one) => {
      if ("source" in one) return [{ source: one.source }];
      const entry = known(one.index);
      return entry ? [entry] : [];
    });
    dirty = true;
    const added = order.flatMap((one) => ("source" in one ? [one.source] : []));
    if (added.length === 0) return;
    const [mine, accepted] = await Promise.all([
      readScreenshots(game),
      acceptedGalleryPictures(game, repository, mod),
    ]);
    const offered = new Set([
      ...(mine.state === "ready" ? mine.shots.list : []).map(
        ({ path }) => path,
      ),
      ...(accepted.state === "ready" ? accepted.value.list : []).map(
        ({ path }) => path,
      ),
    ]);
    const gone = added.filter((path) => !offered.has(path));
    if (gone.length > 0)
      message = t("unfinished-gallery-again", { files: gone.join(", ") });
  }
</script>

<section aria-label={t("publish-gallery-title")}>
  <h3>{t("publish-gallery-title")}</h3>
  <p>{t("publish-gallery-how")}</p>
  {#if failure}
    <FailurePanel {failure} onretry={() => load()} />
    <p>{t("publish-gallery-recovery")}</p>
  {/if}
  {#if working}<ProgressBar
      progress={working}
      fallback={t("publish-gallery-working")}
    />{/if}
  {#if message}<p role="status">{message}</p>{/if}
  <div class="buttons">
    <button
      class="action"
      type="button"
      disabled={disabled || dirty || galleryState?.wanted != null}
      onclick={() => (question = "refresh")}
      >{t("publish-gallery-refresh")}</button
    >
    <button
      class="action"
      type="button"
      disabled={disabled || (!dirty && !galleryState?.wanted && !failure)}
      onclick={() => (question = "discard")}
      >{t("publish-gallery-discard")}</button
    >
  </div>
  {#if galleryState?.base === null && galleryState.itemId}<p class="muted">
      {t("publish-gallery-read-first")}
    </p>{/if}
  {#if galleryState && (galleryState.base !== null || !galleryState.itemId)}
    {#if galleryState.base?.length}
      <details>
        <summary>{t("publish-gallery-current")}</summary>
        <div class="sources">
          {#each galleryState.base as entry, i}
            {@const current = pictureOf(entry, i)}
            {#if current}<ShotThumb
                shot={current}
                onopen={open}
                showDate={false}
              />{:else}<p>
                {entry.filename || t("publish-gallery-unavailable")}
              </p>{/if}
          {/each}
        </div>
      </details>
    {/if}
    {#if edit.earlier}
      <ChangedSince
        what={t("unfinished-gallery", { mod })}
        {disabled}
        onuse={edit.use}
        onleave={edit.leave}
      />
    {/if}
    <h4>{t("publish-gallery-order")}</h4>
    {#if draft.length === 0}<p class="muted">
        {t("publish-gallery-empty")}
      </p>{/if}
    <ol class="gallery-order">
      {#each draft as entry, i (entry)}
        {@const shot = pictureOf(entry, i)}
        <li
          draggable={!disabled}
          ondragstart={() => (dragging = i)}
          ondragover={(event) => event.preventDefault()}
          ondrop={(event) => {
            event.preventDefault();
            if (!disabled && dragging !== null) move(dragging, i);
            dragging = null;
          }}
          ondragend={() => (dragging = null)}
        >
          {#if shot}<ShotThumb {shot} onopen={open} showDate={false} />{:else}<p
            >
              {entry.filename || t("publish-gallery-unavailable")}
            </p>{/if}
          <div class="details">
            <p>{t("publish-gallery-position", { position: i + 1 })}</p>
            {#if entry.prepared}<p class="small">
                {t("publish-gallery-bytes", {
                  before: entry.sourceBytes ?? 0,
                  after: entry.bytes ?? 0,
                })}
              </p>{/if}
            {#if entry.converted}<p class="small">
                {t("publish-gallery-converted")}
              </p>{/if}
            {#if entry.pictureError}<p class="small">
                {t("publish-gallery-unavailable")}
              </p>{/if}
            <div class="buttons">
              <button
                class="action"
                type="button"
                disabled={disabled || i === 0}
                aria-label={t("publish-gallery-up-label", { position: i + 1 })}
                onclick={() => move(i, i - 1)}>{t("publish-gallery-up")}</button
              >
              <button
                class="action"
                type="button"
                disabled={disabled || i === draft.length - 1}
                aria-label={t("publish-gallery-down-label", {
                  position: i + 1,
                })}
                onclick={() => move(i, i + 1)}
                >{t("publish-gallery-down")}</button
              >
              <button
                class="action"
                type="button"
                {disabled}
                aria-label={t("publish-gallery-remove-label", {
                  position: i + 1,
                })}
                onclick={() => remove(i)}>{t("publish-gallery-remove")}</button
              >
            </div>
          </div>
        </li>
      {/each}
    </ol>
    <div class="buttons">
      <button
        class="action"
        type="button"
        {disabled}
        onclick={() => sources("steam")}
        >{t("publish-gallery-source-steam")}</button
      >
      <button
        class="action"
        type="button"
        {disabled}
        onclick={() => sources("game")}
        >{t("publish-gallery-source-game")}</button
      >
      <button
        class="action"
        type="button"
        {disabled}
        onclick={() => sources("accepted")}
        >{t("publish-gallery-source-accepted")}</button
      >
      <button class="action" type="button" {disabled} onclick={choose}
        >{t("publish-gallery-source-file")}</button
      >
    </div>
    {#if source}
      <section aria-label={t("publish-gallery-sources")}>
        <h4>{t("publish-gallery-sources")}</h4>
        {#if sourceRead && shots.length === 0}<p>
            {sourceAvailable
              ? t("publish-gallery-no-source")
              : t("publish-gallery-no-accepted")}
          </p>{/if}
        <div class="sources">
          {#each shots.slice(0, sourceLimit) as shot (shot.path)}
            <div class="source">
              <ShotThumb {shot} onopen={open} /><button
                class="action"
                type="button"
                {disabled}
                aria-label={t("publish-gallery-add-label", { name: shot.name })}
                onclick={() => add(shot)}>{t("publish-gallery-add")}</button
              >
            </div>
          {/each}
        </div>
        {#if shots.length > sourceLimit}<button
            class="action"
            type="button"
            onclick={() => (sourceLimit += 24)}
            >{t("publish-gallery-more-sources")}</button
          >{/if}
      </section>
    {/if}
    {#if dirty}<p role="status">{t("publish-gallery-draft")}</p>{/if}
    <div class="buttons">
      <button
        class="action"
        type="button"
        disabled={disabled || !dirty}
        onclick={prepare}>{t("publish-gallery-prepare")}</button
      >
      {#if uploads}<button
          class="action strong"
          type="button"
          disabled={disabled ||
            dirty ||
            !galleryState.hasChanges ||
            !galleryState.itemId}
          onclick={() => (question = "send")}
          >{t("publish-gallery-send")}</button
        >{/if}
    </div>
    {#if galleryState.hasChanges && !dirty}<p>
        {t("publish-gallery-ready")}
      </p>{/if}
  {/if}
</section>
{#if question}
  <WindowDialog
    kicker={t("publish-gallery-title")}
    title={t(
      question === "send"
        ? "publish-gallery-send-question"
        : question === "refresh"
          ? "publish-gallery-refresh-question"
          : "publish-gallery-discard-question",
    )}
    closeLabel={t("publish-cancel")}
    onclose={() => (question = null)}
    width={640}
    height="fit-content"
  >
    <p>
      {question === "send"
        ? t("publish-gallery-send-body", { count: draft.length, mod })
        : question === "refresh"
          ? t("publish-gallery-refresh-body")
          : t("publish-gallery-discard-body")}
    </p>
    <div class="buttons">
      <button class="action strong" type="button" onclick={confirmed}
        >{t("publish-gallery-confirm")}</button
      ><button class="action" type="button" onclick={() => (question = null)}
        >{t("publish-cancel")}</button
      >
    </div>
  </WindowDialog>
{/if}

<style>
  .gallery-order {
    padding-inline-start: 24px;
  }
  .gallery-order li {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    padding: 12px 0;
    border-bottom: 1px solid var(--colour-line);
  }
  .details {
    flex: 1;
    min-width: 220px;
  }
  .sources {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .source {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
</style>
