import {
  ask,
  BROWSER,
  inBrowser,
  progressChannel,
} from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type {
  CopyReading,
  CopyResult,
  DailyReading,
  DailyRun,
  KeptSmall,
  ListRef,
  Packing,
  PackingReading,
  RepositoryCopies,
  SafeCopiesReading,
  SmallReading,
} from "./types";

/** Every list of safe copies a game's Home shows, read by the host through the kit (0.42.0; the game's own list, 0.44.0). */
export async function readSafeCopies(
  game: string,
  onProgress?: OnProgress,
): Promise<SafeCopiesReading> {
  if (inBrowser()) return BROWSER;
  return ask<RepositoryCopies[], SafeCopiesReading>(
    "safe_copies_status",
    { game, onProgress: progressChannel(onProgress) },
    (repositories) => ({ state: "ready", repositories }),
  );
}

/** Copy now: the host checks the list and the kit's manifest, then the kit copies what changed and pushes. */
export async function copyNow(
  game: string,
  where: ListRef,
  onProgress?: OnProgress,
): Promise<CopyReading> {
  return ask<CopyResult, CopyReading>(
    "safe_copies_copy",
    {
      game,
      repository: where.repository,
      list: where.list,
      onProgress: progressChannel(onProgress),
    },
    (result) => ({ state: "done", result }),
  );
}

/** Check the copies: hashes every copy again. Only reads. */
export async function checkCopies(
  game: string,
  where: ListRef,
  onProgress?: OnProgress,
): Promise<CopyReading> {
  return ask<CopyResult, CopyReading>(
    "safe_copies_check",
    {
      game,
      repository: where.repository,
      list: where.list,
      onProgress: progressChannel(onProgress),
    },
    (result) => ({ state: "done", result }),
  );
}

/** Restore one set, or one training of it, into a folder the owner picked (0.43.0). The host and the kit both check it first. */
export async function restoreCopies(
  game: string,
  where: ListRef,
  set: string,
  unit: string | null,
  to: string,
  overwrite: boolean,
  onProgress?: OnProgress,
): Promise<CopyReading> {
  return ask<CopyResult, CopyReading>(
    "safe_copies_restore",
    {
      game,
      repository: where.repository,
      list: where.list,
      set,
      unit,
      to,
      overwrite,
      onProgress: progressChannel(onProgress),
    },
    (result) => ({ state: "done", result }),
  );
}

/** Let go of one copy the tools list as no longer taken (0.43.0). The kit refuses any copy still taken. */
export async function letGoCopy(
  game: string,
  where: ListRef,
  copy: string,
  onProgress?: OnProgress,
): Promise<CopyReading> {
  return ask<CopyResult, CopyReading>(
    "safe_copies_let_go",
    {
      game,
      repository: where.repository,
      list: where.list,
      copy,
      onProgress: progressChannel(onProgress),
    },
    (result) => ({ state: "done", result }),
  );
}

/** The daily run: whether it is set, when, and how the last went (0.44.0). Only reads. */
export async function readDaily(
  onProgress?: OnProgress,
): Promise<DailyReading> {
  if (inBrowser()) return BROWSER;
  return ask<CopyResult, DailyReading>(
    "safe_copies_daily",
    { onProgress: progressChannel(onProgress) },
    (result) => ({
      state: "ready",
      daily: result.data as unknown as DailyRun,
      refusal: result.ok ? null : result.refusal,
    }),
  );
}

function packingOf(result: CopyResult): PackingReading {
  const packing = result?.data as unknown as Packing | undefined;
  return {
    state: "ready",
    packing: Array.isArray(packing?.lists) ? packing : null,
  };
}

/** What packing the earlier copies would free, and what is packed already (0.221.0). Only reads. */
export async function readPacking(
  onProgress?: OnProgress,
): Promise<PackingReading> {
  if (inBrowser()) return BROWSER;
  return ask<CopyResult, PackingReading>(
    "safe_copies_packing",
    { onProgress: progressChannel(onProgress) },
    packingOf,
  );
}

/** Packs the earlier copies, after the owner's yes (0.221.0). */
export async function packCopies(
  onProgress?: OnProgress,
): Promise<PackingReading> {
  return ask<CopyResult, PackingReading>(
    "safe_copies_pack",
    { onProgress: progressChannel(onProgress) },
    packingOf,
  );
}

function smallOf(result: CopyResult): SmallReading {
  const small = result?.data as unknown as KeptSmall | undefined;
  return {
    state: "ready",
    small: Array.isArray(small?.places) ? small : null,
  };
}

/** Each place of large files, the room it takes on the disk, and how it is kept small or why not (0.226.0). Only reads. */
export async function readSmall(
  onProgress?: OnProgress,
): Promise<SmallReading> {
  if (inBrowser()) return BROWSER;
  return ask<CopyResult, SmallReading>(
    "safe_copies_small",
    { onProgress: progressChannel(onProgress) },
    smallOf,
  );
}

/** Keeps them small, after the owner's yes; the daily run then keeps up (0.226.0). */
export async function keepSmall(
  onProgress?: OnProgress,
): Promise<SmallReading> {
  return ask<CopyResult, SmallReading>(
    "safe_copies_keep_small",
    { onProgress: progressChannel(onProgress) },
    smallOf,
  );
}

/** The daily run leaves them alone from now on (0.226.0). */
export async function stopKeepingSmall(): Promise<SmallReading> {
  return ask<CopyResult, SmallReading>(
    "safe_copies_stop_small",
    { onProgress: progressChannel() },
    smallOf,
  );
}

/** Sets the daily run to a time the owner pressed and a number of runs a day (0.192.0), or turns it off with null (0.44.0). */
export async function setDaily(
  at: string | null,
  times = 1,
  onProgress?: OnProgress,
): Promise<DailyReading> {
  return ask<CopyResult, DailyReading>(
    "safe_copies_set_daily",
    { at, times, onProgress: progressChannel(onProgress) },
    (result) => ({
      state: "ready",
      daily: result.data as unknown as DailyRun,
      refusal: result.ok ? null : result.refusal,
    }),
  );
}
