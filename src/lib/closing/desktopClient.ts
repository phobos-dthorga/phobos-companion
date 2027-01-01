import { Channel } from "@tauri-apps/api/core";
import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";

/** What closing the window does, and whether the program starts with the system (0.246.0), as the host says. */
export interface Closing {
  /** Closing leaves the program by the clock. */
  stays: boolean;
  /** Null where it can't be chosen: a development build, or on Linux a copy that is no AppImage. */
  withSystem: boolean | null;
}

type Read = { state: "ready"; closing: Closing } | Failed;
const ready = (closing: Closing) => ({ state: "ready" as const, closing });

export async function readClosing(): Promise<Read | typeof BROWSER> {
  if (inBrowser()) return BROWSER;
  return ask<Closing, Read>("closing_status", {}, ready);
}

export async function chooseClosing(stays: boolean): Promise<Read> {
  return ask<Closing, Read>("choose_closing", { stays }, ready);
}

export async function chooseWithSystem(on: boolean): Promise<Read> {
  return ask<Closing, Read>("choose_with_system", { on }, ready);
}

/** Hears of the window's first close, which waits for `answerClosing`. */
export async function watchClosing(onClose: () => void): Promise<void> {
  if (inBrowser()) return;
  const channel = new Channel<null>();
  channel.onmessage = () => onClose();
  await ask<null, null>("watch_closing", { onClose: channel }, () => null);
}

/** The answer: the window then closes by it. Null puts the question away, and the window stays. */
export async function answerClosing(
  stays: boolean | null,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("answer_closing", { stays }, () => ({
    state: "ready",
  }));
}
