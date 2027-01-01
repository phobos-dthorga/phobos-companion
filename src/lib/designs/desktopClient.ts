import { ask, progressChannel, readKept } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { DesignsList, Handoff, Plan, Queued } from "./types";

/**
 * How far along each design project is, in every repository that keeps design lists. Only reads. Its progress reaches the page's
 * bar since 0.201.0 (the owner's screen note of 20 Dec 2026: "It definitely needs some kind of progress bar").
 */
export async function readDesigns(
  onProgress?: OnProgress,
): Promise<{ state: "ready"; list: DesignsList } | Failed> {
  return ask<DesignsList, { state: "ready"; list: DesignsList }>(
    "designs_list",
    { onProgress: progressChannel(onProgress) },
    (list) => ({ state: "ready", list }),
  );
}

/** One slice's handoff, the prompt Copy puts on the clipboard (0.202.0, phobos-rimworld's slice ho-s4). Only reads. */
export async function readHandoff(
  repository: string,
  slice: string,
): Promise<{ state: "ready"; handoff: Handoff } | Failed> {
  return ask<Handoff, { state: "ready"; handoff: Handoff }>(
    "designs_handoff",
    { repository, slice },
    (handoff) => ({ state: "ready", handoff }),
  );
}

/** What can run together, across every repository that keeps design lists (0.202.0). Only reads; it takes some seconds. */
export async function readPlan(
  onProgress?: OnProgress,
): Promise<{ state: "ready"; plan: Plan } | Failed> {
  return ask<Plan, { state: "ready"; plan: Plan }>(
    "designs_plan",
    { onProgress: progressChannel(onProgress) },
    (plan) => ({ state: "ready", plan }),
  );
}

/**
 * Saves one slice's handoff in the queue, on the owner's press (0.202.0, HO7; kit 1.295.0): one file in this program's handoffs
 * folder, which a session starting in that repository is told of. A slice the kit refuses answers with its reason. The person's own
 * words go first in it, whole (0.250.0, What next). Several slices of one repository can be one handoff, with a name (0.252.0).
 */
export async function saveToQueue(
  repository: string,
  slice: string,
  words = "",
  more: { with: string[]; name?: string | undefined } = { with: [] },
): Promise<{ state: "ready"; queued: Queued } | Failed> {
  return ask<Queued, { state: "ready"; queued: Queued }>(
    "designs_queue_add",
    {
      repository,
      slice,
      words,
      ...(more.with.length > 0
        ? { with: more.with, name: more.name ?? "" }
        : {}),
    },
    (queued) => ({ state: "ready", queued }),
  );
}

/** The design lists as last read (0.213.0); null when none were kept. */
export function keptDesigns() {
  return readKept<DesignsList, { state: "ready"; list: DesignsList }>(
    "designs_list",
    ["all"],
    (list) => ({ state: "ready", list }),
  );
}

/** What can run together, as last read (0.213.0); null when none was kept. */
export function keptPlan() {
  return readKept<Plan, { state: "ready"; plan: Plan }>(
    "designs_plan",
    ["all"],
    (plan) => ({ state: "ready", plan }),
  );
}
