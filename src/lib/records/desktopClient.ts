import { ask } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type {
  Automatic,
  BackupResult,
  InstallCopies,
  PaidOriginals,
  RecordsStatus,
  Thinned,
} from "./types";

/** The last copy the timer made or tried in this run, or null when it has not tried yet (0.29.0). */
export async function readAutomatic(): Promise<
  { state: "ready"; automatic: Automatic | null } | Failed
> {
  return ask<Automatic | null, { state: "ready"; automatic: Automatic | null }>(
    "records_automatic",
    {},
    (automatic) => ({ state: "ready", automatic }),
  );
}

/** What a copy of the Companion's records would hold, where it goes, and the copies already there. */
export async function readRecordsStatus(): Promise<
  { state: "ready"; status: RecordsStatus } | Failed
> {
  return ask<RecordsStatus, { state: "ready"; status: RecordsStatus }>(
    "records_status",
    {},
    (status) => ({ state: "ready", status }),
  );
}

/** Copies the records into a new dated folder in the chosen folder. The host checks the kit's manifest first. */
export async function backupRecords(): Promise<
  { state: "done"; result: BackupResult } | Failed
> {
  return ask<BackupResult, { state: "done"; result: BackupResult }>(
    "backup_records",
    {},
    (result) => ({ state: "done", result }),
  );
}

/** The copies the installer made before each install, and whether their repeated files are kept once by itself (0.249.0). */
export async function readInstallCopies(): Promise<
  { state: "ready"; copies: InstallCopies } | Failed
> {
  return ask<InstallCopies, { state: "ready"; copies: InstallCopies }>(
    "install_copies",
    {},
    (copies) => ({ state: "ready", copies }),
  );
}

/** Keeps the person's choice; switched on, the host starts folding at once in the background. */
export async function chooseFolding(
  on: boolean,
): Promise<{ state: "ready"; on: boolean } | Failed> {
  return ask<boolean, { state: "ready"; on: boolean }>(
    "choose_folding",
    { on },
    (kept) => ({ state: "ready", on: kept }),
  );
}

/** Deletes the copies of the plan shown, with the number the person typed. */
export async function thinInstallCopies(
  plan: string,
  typed: number,
): Promise<{ state: "done"; result: Thinned } | Failed> {
  return ask<Thinned, { state: "done"; result: Thinned }>(
    "thin_install_copies",
    { plan, typed },
    (result) => ({ state: "done", result }),
  );
}

/** Whether the pictures and sounds AI services made for plugins are on GitHub. */
export async function readPaidOriginals(): Promise<
  { state: "ready"; originals: PaidOriginals } | Failed
> {
  return ask<PaidOriginals, { state: "ready"; originals: PaidOriginals }>(
    "paid_originals",
    {},
    (originals) => ({ state: "ready", originals }),
  );
}
