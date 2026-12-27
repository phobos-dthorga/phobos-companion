import {
  ask,
  BROWSER,
  inBrowser,
  progressChannel,
  readKept,
} from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { Gallery, OrderEntry } from "./gallery";
import type { NightPress, PicturesPress, PicturesReading } from "./pictures";
import type { CardList, Offered } from "./cardsForm";
import type { Shot } from "../gamefiles/shots";
import type {
  BatchChecks,
  BatchPlan,
  Card,
  PageText,
  PressResult,
  PublishReading,
  Sender,
  UploadKind,
} from "./types";

/**
 * The Publish page's requests (0.69.0). The host checks the game, the repository, the mod and the kit's manifest before each; an
 * upload runs only while the manifest calls it the owner's to press and the Workshop uploads setting is on.
 */
type Ready<T> = { state: "ready"; value: T };
const ready = <T>(value: T): Ready<T> => ({ state: "ready", value });

export function readGallery(
  game: string,
  repository: string,
  modName: string,
  refresh: boolean,
  onProgress?: OnProgress,
) {
  return ask<Gallery, Ready<Gallery>>(
    "publish_gallery_read",
    {
      game,
      repository,
      modName,
      refresh,
      onProgress: progressChannel(onProgress),
    },
    ready,
  );
}
export function planGallery(
  game: string,
  repository: string,
  modName: string,
  entries: OrderEntry[],
  onProgress?: OnProgress,
) {
  return ask<Gallery, Ready<Gallery>>(
    "publish_gallery_plan",
    {
      game,
      repository,
      modName,
      entries,
      onProgress: progressChannel(onProgress),
    },
    ready,
  );
}
export function discardGallery(
  game: string,
  repository: string,
  modName: string,
) {
  return ask<Gallery, Ready<Gallery>>(
    "publish_gallery_discard",
    { game, repository, modName },
    ready,
  );
}
export function sendGallery(
  game: string,
  repository: string,
  modName: string,
  onProgress?: OnProgress,
) {
  return ask<PressResult, Ready<PressResult>>(
    "publish_gallery_send",
    { game, repository, modName, onProgress: progressChannel(onProgress) },
    ready,
  );
}
export function chooseGalleryPicture(
  game: string,
  repository: string,
  modName: string,
  title: string,
) {
  return ask<string | null, Ready<string | null>>(
    "publish_gallery_choose",
    { game, repository, modName, title },
    ready,
  );
}
export function acceptedGalleryPictures(
  game: string,
  repository: string,
  modName: string,
) {
  return ask<
    { list: Shot[]; available: boolean },
    Ready<{ list: Shot[]; available: boolean }>
  >("publish_gallery_accepted", { game, repository, modName }, ready);
}

/** A mod's Workshop page pictures, card by card (0.177.0, kit 1.249.0 `workshop-cards check`). Only reads. */
export function readPictures(
  game: string,
  repository: string,
  modName: string,
  onProgress?: OnProgress,
) {
  return ask<PicturesReading, Ready<PicturesReading>>(
    "publish_pictures_read",
    { game, repository, modName, onProgress: progressChannel(onProgress) },
    ready,
  );
}
/** Draws the mod's pictures into the kit's preview folder, on the owner's press; the repository is unchanged. */
export function drawPictures(
  game: string,
  repository: string,
  modName: string,
  onProgress?: OnProgress,
) {
  return ask<PicturesPress, Ready<PicturesPress>>(
    "publish_pictures_draw",
    { game, repository, modName, onProgress: progressChannel(onProgress) },
    ready,
  );
}
/** Puts the previewed pictures of these cards in place in the repository, on the owner's press. */
export function acceptPictures(
  game: string,
  repository: string,
  modName: string,
  cards: string[],
) {
  return ask<PicturesPress, Ready<PicturesPress>>(
    "publish_pictures_accept",
    { game, repository, modName, cards },
    ready,
  );
}

/** Writes the cards' words as text under their pictures on the page, on the owner's press (0.179.0). */
export function writePictureText(
  game: string,
  repository: string,
  modName: string,
  cards: string[],
) {
  return ask<PicturesPress, Ready<PicturesPress>>(
    "publish_pictures_write_text",
    { game, repository, modName, cards },
    ready,
  );
}

/** Writes a night request for these tiles with no picture, on the owner's press; never starts a run (0.180.0). */
export function sendToNight(
  game: string,
  repository: string,
  modName: string,
  tiles: { card: string; label: string; subject: string }[],
) {
  return ask<NightPress, Ready<NightPress>>(
    "publish_pictures_night",
    { game, repository, modName, tiles },
    ready,
  );
}

/** Names each arrived night pick as its tile's icon, on the owner's press (0.180.0). */
export function fillFromNight(
  game: string,
  repository: string,
  modName: string,
) {
  return ask<PicturesPress, Ready<PicturesPress>>(
    "publish_pictures_fill",
    { game, repository, modName },
    ready,
  );
}

/** The mod's card list itself, for the form (0.178.0). Only reads. */
export function readCardList(
  game: string,
  repository: string,
  modName: string,
) {
  return ask<
    { list: string; spec: CardList },
    Ready<{ list: string; spec: CardList }>
  >("publish_pictures_list", { game, repository, modName }, ready);
}
/** The pictures a tile may take: the mod's own, as the kit lists them. Only reads. */
export function offeredPictures(
  game: string,
  repository: string,
  modName: string,
) {
  return ask<
    { pictures: Offered[]; folders: string[]; cut: boolean },
    Ready<{ pictures: Offered[]; folders: string[]; cut: boolean }>
  >("publish_pictures_offered", { game, repository, modName }, ready);
}
/** Saves the card list from the form, on the owner's press: the kit writes only a sound list. */
export function saveCardList(
  game: string,
  repository: string,
  modName: string,
  spec: CardList,
) {
  return ask<PicturesPress, Ready<PicturesPress>>(
    "publish_pictures_save",
    { game, repository, modName, spec },
    ready,
  );
}

/** Every repository of the game that keeps a Workshop catalogue. Only reads. */
export async function readPublishing(
  game: string,
): Promise<Ready<PublishReading> | Failed | typeof BROWSER> {
  if (inBrowser()) return BROWSER;
  return ask<PublishReading, Ready<PublishReading>>(
    "publish_read",
    { game },
    ready,
  );
}

/** How many versions, and pages alone (0.227.0), wait for an upload, for Home's note. Only reads. */
export async function readWaiting(
  game: string,
): Promise<
  Ready<{ waiting: number; mods: string[]; pages?: number }> | Failed
> {
  return ask(
    "publish_waiting",
    { game },
    ready<{ waiting: number; mods: string[]; pages?: number }>,
  );
}

/** One mod's card. Only reads. */
export async function readCard(
  game: string,
  repository: string,
  modName: string,
): Promise<Ready<Card> | Failed> {
  return ask<Card, Ready<Card>>(
    "publish_show",
    { game, repository, modName },
    ready,
  );
}

/** A mod's Workshop page as text, with its problems. Only reads. */
export async function readPage(
  game: string,
  repository: string,
  modName: string,
): Promise<Ready<PageText> | Failed> {
  return ask<PageText, Ready<PageText>>(
    "publish_page_text",
    { game, repository, modName },
    ready,
  );
}

/** One picture of a mod's page, raw, for the preview: the host hands over only a file the page's last reading named. Only reads. */
export async function readPagePicture(
  game: string,
  repository: string,
  modName: string,
  path: string,
): Promise<{ state: "ready"; bytes: Uint8Array } | Failed> {
  return ask<ArrayBuffer | number[], { state: "ready"; bytes: Uint8Array }>(
    "publish_page_picture",
    { game, repository, modName, path },
    (raw) => ({
      state: "ready",
      bytes:
        raw instanceof ArrayBuffer ? new Uint8Array(raw) : Uint8Array.from(raw),
    }),
  );
}

/** Checks a text without writing anything. */
export async function checkPage(
  game: string,
  repository: string,
  modName: string,
  text: string,
): Promise<Ready<PageText> | Failed> {
  return ask<PageText, Ready<PageText>>(
    "publish_check_page",
    { game, repository, modName, text },
    ready,
  );
}

/** Saves the page on the owner's press; the kit refuses a text with problems, and a file that changed after `expect` was read. */
export async function savePage(
  game: string,
  repository: string,
  modName: string,
  text: string,
  expect: string | null,
): Promise<Ready<PressResult> | Failed> {
  return ask<PressResult, Ready<PressResult>>(
    "publish_save_page",
    { game, repository, modName, text, expect },
    ready,
  );
}

/** Writes the release notes and stages a checked candidate, offline. */
export async function prepareMod(
  game: string,
  repository: string,
  modName: string,
  build: boolean,
  onProgress?: OnProgress,
): Promise<Ready<PressResult> | Failed> {
  return ask<PressResult, Ready<PressResult>>(
    "publish_prepare",
    {
      game,
      repository,
      modName,
      build,
      onProgress: progressChannel(onProgress),
    },
    ready,
  );
}

/** Sends a mod to the Workshop: only after the owner's press and yes. */
export async function uploadMod(
  game: string,
  repository: string,
  modName: string,
  kind: UploadKind,
  via: Sender,
  /** The person saw what holds the mod back, and their yes was for a private upload all the same (0.144.1). */
  pastHold: boolean,
  onProgress?: OnProgress,
): Promise<Ready<PressResult> | Failed> {
  return ask<PressResult, Ready<PressResult>>(
    "publish_upload",
    {
      game,
      repository,
      modName,
      kind,
      via,
      pastHold,
      onProgress: progressChannel(onProgress),
    },
    ready,
  );
}

/** Sends a mod's Workshop page and pictures alone (0.227.0): only after the owner's press and yes, for the page that was shown. */
export async function sendPageAlone(
  game: string,
  repository: string,
  modName: string,
  via: Sender,
  fingerprint: string,
  /** The person saw what holds the mod back, and their yes was for its private item all the same. */
  pastHold: boolean,
  onProgress?: OnProgress,
): Promise<Ready<PressResult> | Failed> {
  return ask<PressResult, Ready<PressResult>>(
    "publish_send_page",
    {
      game,
      repository,
      modName,
      via,
      fingerprint,
      pastHold,
      onProgress: progressChannel(onProgress),
    },
    ready,
  );
}

/** A batch's plan for the ticked mods (null: every mod with a version waiting). Only reads; the host keeps it for the yes. */
export async function planBatch(
  game: string,
  repository: string,
  mods: string[] | null,
  publicToo: boolean,
  onProgress?: OnProgress,
): Promise<Ready<BatchPlan> | Failed> {
  return ask<BatchPlan, Ready<BatchPlan>>(
    "publish_batch_plan",
    {
      game,
      repository,
      mods,
      public: publicToo,
      onProgress: progressChannel(onProgress),
    },
    ready,
  );
}

/** Sends the batch the owner said yes to: only mod names go, and the host checks the plan again (0.156.0). */
export async function runBatch(
  game: string,
  repository: string,
  mods: string[],
  publicToo: boolean,
  via: Sender,
  onProgress?: OnProgress,
): Promise<Ready<PressResult> | Failed> {
  return ask<PressResult, Ready<PressResult>>(
    "publish_batch_run",
    {
      game,
      repository,
      mods,
      public: publicToo,
      via,
      onProgress: progressChannel(onProgress),
    },
    ready,
  );
}

/** Reads each item back from Steam's public pages and writes what they show. */
export async function pullFromSteam(
  game: string,
  repository: string,
  onProgress?: OnProgress,
): Promise<Ready<PressResult> | Failed> {
  return ask<PressResult, Ready<PressResult>>(
    "publish_pull",
    { game, repository, onProgress: progressChannel(onProgress) },
    ready,
  );
}

/** Asks Steam whether each item is still there (0.159.0): as the owner through the running Steam client, or on its public pages. */
export async function checkOnSteam(
  game: string,
  repository: string,
  client: boolean,
  onProgress?: OnProgress,
): Promise<Ready<PressResult> | Failed> {
  return ask<PressResult, Ready<PressResult>>(
    "publish_on_steam",
    { game, repository, client, onProgress: progressChannel(onProgress) },
    ready,
  );
}

/** Starts over mods the owner's own Steam client named gone (0.159.0). */
export async function startOver(
  game: string,
  repository: string,
  mods: string[],
): Promise<Ready<PressResult> | Failed> {
  return ask<PressResult, Ready<PressResult>>(
    "publish_start_over",
    { game, repository, mods },
    ready,
  );
}

/** Opens the folder where each batch run keeps its log (0.165.2; phobos-modkit 1.221.0), on the owner's press. */
export async function openBatchLogs(): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("publish_open_batch_logs", {}, () => ({
    state: "ready",
  }));
}

/** The Workshop uploads setting: on unless the owner switched it off. */
export async function readUploadsSetting(): Promise<
  Ready<boolean> | Failed | typeof BROWSER
> {
  if (inBrowser()) return BROWSER;
  return ask<boolean, Ready<boolean>>("publish_uploads_setting", {}, ready);
}

/** The owner's two batch checks. */
export async function readBatchChecks(): Promise<
  Ready<BatchChecks> | Failed | typeof BROWSER
> {
  if (inBrowser()) return BROWSER;
  return ask<BatchChecks, Ready<BatchChecks>>(
    "publish_batch_checks",
    {},
    ready,
  );
}

/** Keeps the owner's two batch checks. */
export async function chooseBatchChecks(
  checks: BatchChecks,
): Promise<Ready<BatchChecks> | Failed> {
  return ask<BatchChecks, Ready<BatchChecks>>(
    "publish_choose_batch_checks",
    { checks },
    ready,
  );
}

/** Keeps the owner's choice. */
export async function chooseUploads(
  on: boolean,
): Promise<Ready<boolean> | Failed> {
  return ask<boolean, Ready<boolean>>("publish_choose_uploads", { on }, ready);
}

/** The Publish page as last read (0.213.0); null when none was kept. */
export function keptPublishing(game: string) {
  return readKept<PublishReading, Ready<PublishReading>>(
    "publish_read",
    [game],
    ready,
  );
}
