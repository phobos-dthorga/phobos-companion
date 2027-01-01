import { tick, untrack } from "svelte";
import type { Failure } from "../shell/types";
import { toShowAtOnce } from "../shell/desktopClient";
import { keptLines, readAccount, readLines } from "./desktopClient";
import { nameOf } from "./places";
import type { Account, Kind, Line, Lines, Thing } from "./types";

/**
 * What is known, kept for the run (0.253.0; `docs/joined-statements.md`): each page's lines, and the accounts of the things looked at.
 * A page shows what it has at once and reads again behind it, so opening a page never waits for a join.
 */
export type HeldAccount = {
  account: Account | null;
  /** When the account shown was read. */
  at: string;
  reading: boolean;
  failure: Failure | null;
};

/** How many things' accounts are kept: the last ones looked at. */
const ACCOUNTS_KEPT = 40;

export const known = $state<{
  lines: Record<string, Record<string, Line>>;
  accounts: Record<string, HeldAccount>;
  /** Goes up when something a statement rests on was changed here, so the account shown is read again. */
  changed: number;
}>({ lines: {}, accounts: {}, changed: 0 });

const pageName = (game: string, kind: Kind, repository: string | null) =>
  `${game}|${kind}|${repository ?? ""}`;

/** What a line is found by on its page: a thing's ID, or its changelog and version. */
export const lineKey = (thing: {
  id?: string;
  changelog?: string;
  version?: string;
}) => thing.id ?? `${thing.changelog ?? ""}|${thing.version ?? ""}`;

const indexed = (lines: Lines) =>
  Object.fromEntries(lines.things.map((one) => [lineKey(one), one.line]));

/** Each read's number, so an older answer never lands over a newer one. */
let asks = 0;
const newest: Record<string, number> = {};

/**
 * Reads a page's lines: the last kept at once where the reading is slow, then fresh. One that fails leaves what was there: a line is
 * only ever beside what the page says already.
 */
export async function loadLines(
  game: string,
  kind: Kind,
  repository: string | null = null,
  fresh = false,
): Promise<void> {
  const name = pageName(game, kind, repository);
  const mine = (newest[name] = ++asks);
  if (!untrack(() => known.lines[name])) {
    const kept = await toShowAtOnce(keptLines(game, kind, repository));
    if (kept?.reading.state === "ready" && !known.lines[name])
      known.lines[name] = indexed(kept.reading.lines);
  }
  const answer = await readLines(game, kind, repository, fresh);
  if (answer.state === "ready" && newest[name] === mine)
    known.lines[name] = indexed(answer.lines);
}

/**
 * A thing's one line: from its full account where that is held, since only that follows its code, else the page's own. `page` is a
 * line the page already has (a test row's comes with its list).
 */
export function lineOf(
  game: string,
  thing: Thing,
  page: Line | null = known.lines[
    pageName(game, thing.kind, pageRepository(thing))
  ]?.[lineKey(thing)] ?? null,
): Line | null {
  const held = known.accounts[nameOf(game, thing)]?.account;
  if (!held?.statements) return page;
  return held.statements.find((statement) => statement.line) ?? null;
}

const pageRepository = (thing: Thing) =>
  thing.kind === "versions" ? (thing.repository ?? null) : null;

/** Everything held about a thing. */
export const accountOf = (game: string, thing: Thing): HeldAccount | null =>
  known.accounts[nameOf(game, thing)] ?? null;

/** Reads everything known about one thing, leaving what was read before on screen until the answer is in. */
export async function loadAccount(game: string, thing: Thing): Promise<void> {
  const name = nameOf(game, thing);
  const mine = (newest[name] = ++asks);
  untrack(() => {
    const before = known.accounts[name];
    // Taken out and put back, so the one looked at last is the last let go.
    delete known.accounts[name];
    known.accounts[name] = {
      account: before?.account ?? null,
      at: before?.at ?? "",
      reading: true,
      failure: null,
    };
    for (const old of Object.keys(known.accounts).slice(0, -ACCOUNTS_KEPT))
      delete known.accounts[old];
  });
  const answer = await readAccount(game, thing);
  if (newest[name] !== mine || !known.accounts[name]) return;
  if (answer.state === "ready")
    known.accounts[name] = {
      account: answer.account,
      at: new Date().toISOString(),
      reading: false,
      failure: null,
    };
  else
    known.accounts[name] = {
      ...known.accounts[name],
      reading: false,
      failure: answer.state === "failed" ? answer.failure : null,
    };
}

/** Something a thing's account rests on was changed here (a verdict): what is held of it is let go, and it is read again if shown. */
export function forgetAccount(game: string, thing: Thing) {
  const name = nameOf(game, thing);
  newest[name] = ++asks;
  delete known.accounts[name];
  known.changed += 1;
}

export const TITLE_ID = "about-thing-title";

/** Where the keyboard was before it came to the panel, for the way back. */
let cameFrom: HTMLElement | null = null;

/** Goes to About this, at the top of the panel, and back to where the keyboard was; on a page without one, to the panel's first title. */
export function toAbout() {
  const panel = document.querySelector<HTMLElement>(".inspector");
  if (!panel) return;
  const at = document.activeElement;
  if (at && panel.contains(at)) {
    const back = cameFrom?.isConnected
      ? cameFrom
      : // A page kept in memory has a title too, but it is not on screen.
        ([...document.querySelectorAll<HTMLElement>("main h1")].find(
          (title) => title.offsetParent !== null,
        ) ?? null);
    cameFrom = null;
    focusOn(back);
    return;
  }
  cameFrom = at instanceof HTMLElement && at !== document.body ? at : null;
  focusOn(
    document.getElementById(TITLE_ID) ??
      panel.querySelector<HTMLElement>("h2, h3"),
  );
}

function focusOn(element: HTMLElement | null) {
  if (!element) return;
  if (element.tabIndex < 0 && !element.hasAttribute("tabindex"))
    element.setAttribute("tabindex", "-1");
  element.focus();
}

/** After a line was pressed: where the panel is out of sight (under the page in a narrow window), goes to it. */
export async function showAbout() {
  await tick();
  const title = document.getElementById(TITLE_ID);
  if (!title) return;
  const scroller = title.closest<HTMLElement>(".details");
  if (scroller) scroller.scrollTop = 0;
  const { top, bottom } = title.getBoundingClientRect();
  const panel = document.querySelector(".inspector");
  if (panel?.contains(document.activeElement)) return;
  if (top >= window.innerHeight || bottom <= 0) toAbout();
}
