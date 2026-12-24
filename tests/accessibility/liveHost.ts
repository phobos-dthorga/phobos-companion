import type { Page } from "@playwright/test";

/**
 * A stand-in host whose answers change while a test runs, laid over `mockHost`: what a page asks is counted, and an answer can be held
 * back until the test lets it go.
 */
type Host = {
  /** What the host answers from now on, whatever the test began with. */
  now: Record<string, unknown>;
  /** Commands whose answers wait until the test lets them go. */
  held: string[];
  asked: string[];
  /** What each command was asked with, in turn. */
  given: [string, Record<string, unknown>][];
  free: () => void;
};
declare global {
  interface Window {
    host: Host;
  }
}

/** Called once the stand-in host is there; a test that has opened the window already loads it again after. */
export async function live(page: Page) {
  await page.addInitScript(() => {
    const scope = window as unknown as {
      __TAURI_INTERNALS__: {
        invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
      };
    };
    const invoke = scope.__TAURI_INTERNALS__.invoke;
    let waiting: (() => void)[] = [];
    window.host = {
      now: {},
      held: [],
      asked: [],
      given: [],
      free: () => {
        window.host.held = [];
        for (const go of waiting) go();
        waiting = [];
      },
    };
    scope.__TAURI_INTERNALS__.invoke = async (command, args, options) => {
      window.host.asked.push(command);
      window.host.given.push([command, { ...(args as object) }]);
      if (window.host.held.includes(command))
        await new Promise<void>((go) => waiting.push(go));
      return command in window.host.now
        ? window.host.now[command]
        : invoke(command, args, options);
    };
  });
}

export const asked = (page: Page, command: string) =>
  page.evaluate(
    (name) => window.host.asked.filter((one) => one === name).length,
    command,
  );
export const answer = (page: Page, now: Record<string, unknown>) =>
  page.evaluate((given) => Object.assign(window.host.now, given), now);
export const hold = (page: Page, ...commands: string[]) =>
  page.evaluate((held) => (window.host.held = held), commands);
export const free = (page: Page) => page.evaluate(() => window.host.free());

/** What a command was asked with, each time. */
export const askedWith = (page: Page, command: string) =>
  page.evaluate(
    (name) =>
      window.host.given
        .filter(([one]) => one === name)
        .map(([, given]) => JSON.parse(JSON.stringify(given)) as typeof given),
    command,
  );
