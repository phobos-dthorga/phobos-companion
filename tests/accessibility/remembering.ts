import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { Kept } from "../../src/lib/unfinished/types";

/** What the stand-in host holds on its disk (0.248.0), as `companion_core::unfinished` does: it outlives the window. */
export type Disk = {
  choice: { place: boolean; words: boolean };
  place: string | null;
  held: string | null;
  open: boolean;
  items: Record<string, Kept>;
  unread: number;
  /** Why nothing can be written, when a test says so. */
  problem: string | null;
};
const DISK = "stand-in disk";
const EMPTY: Disk = {
  choice: { place: true, words: true },
  place: null,
  held: null,
  open: false,
  items: {},
  unread: 0,
  problem: null,
};

/** From here on the stand-in host remembers where the window is and what is half written. The window begins anew, at Home. */
export async function remembers(page: Page, disk: Partial<Disk> = {}) {
  await page.addInitScript(
    ([name, first]) => {
      const scope = window as unknown as {
        __TAURI_INTERNALS__: {
          invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
        };
      };
      const invoke = scope.__TAURI_INTERNALS__.invoke;
      const read = () =>
        JSON.parse(localStorage.getItem(name) ?? first) as {
          choice: unknown;
          place: string | null;
          held: string | null;
          open: boolean;
          items: Record<string, { at: number }>;
          unread: number;
          problem: string | null;
        };
      const change = (what: (disk: ReturnType<typeof read>) => void) => {
        const disk = read();
        what(disk);
        localStorage.setItem(name, JSON.stringify(disk));
        return disk.problem;
      };
      scope.__TAURI_INTERNALS__.invoke = async (command, args, options) => {
        const given = args as {
          address: string;
          key: string;
          item: object | null;
          place: boolean;
          words: boolean;
        };
        if (command === "reopening_open") {
          const { choice, place, held, open, items, unread } = read();
          change((disk) => {
            disk.open = true;
            disk.held = null;
          });
          return {
            choice,
            place: held ? null : place,
            held,
            suddenly: open,
            items: Object.values(items).sort((a, b) => b.at - a.at),
            unread,
          };
        }
        if (command === "reopening_at")
          return change((disk) => (disk.place = given.address));
        if (command === "unfinished_item")
          return change((disk) => {
            if (given.item)
              disk.items[given.key] = {
                ...given.item,
                ...{ key: given.key, at: Math.floor(Date.now() / 1000) },
              };
            else delete disk.items[given.key];
          });
        if (command === "choose_reopening") {
          const choice = { place: given.place, words: given.words };
          change((disk) => (disk.choice = choice));
          return choice;
        }
        return invoke(command, args, options);
      };
    },
    [DISK, JSON.stringify({ ...EMPTY, ...disk })] as const,
  );
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

export const diskOf = (page: Page) =>
  page.evaluate(
    ([name, first]) => JSON.parse(localStorage.getItem(name) ?? first) as Disk,
    [DISK, JSON.stringify(EMPTY)] as const,
  );

/** What is half written on the stand-in's disk, by key, with its words. */
export async function halfWritten(page: Page) {
  const { items } = await diskOf(page);
  return Object.fromEntries(
    Object.entries(items).map(([key, one]) => [key, one.content.words]),
  );
}

/** The window goes, as in a power cut or as the person closes it, and another opens. */
export async function comeBack(page: Page, how: "cut" | "closed" = "cut") {
  if (how === "closed")
    await page.evaluate((name) => {
      const disk = JSON.parse(localStorage.getItem(name) ?? "{}") as Disk;
      localStorage.setItem(name, JSON.stringify({ ...disk, open: false }));
    }, DISK);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

export const lineOnTop = (page: Page) =>
  page.getByRole("region", { name: "From your last visit" });
