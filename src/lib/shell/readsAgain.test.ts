import { expect, it } from "vitest";

const FILES = import.meta.glob<string>("../*/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

const said = Object.entries(FILES).map(
  ([path, words]) => [path.replace("../", ""), words] as const,
);
const pages = said.filter(([path]) => path.endsWith("Page.svelte"));

/** Pages that leave it to a part of theirs. A page that says nothing is made afresh whenever anything changed. */
const SAYS_NOTHING = [
  "safecopies/SafeCopiesPage.svelte",
  "sessions/SessionsPage.svelte",
];
/** Made afresh: Home gathers from everywhere. */
const MADE_AFRESH = ["home/WherePage.svelte"];
/** Nothing here to read again: a conversation, a snapshot taken on a press, what is built in, and a plugin's own page. */
const NOTHING_TO_READ = [
  "chat/ChatPage.svelte",
  "explorer/ExplorerPage.svelte",
  "guide/GuidePage.svelte",
  "plugins/PluginPage.svelte",
];

it("every page says what it reads, so one kept in memory knows what to look at (0.210.0)", () => {
  const silent = pages
    .filter(([, words]) => !/\breadsAgain\(/.test(words))
    .map(([path]) => path)
    .sort();
  expect(silent).toEqual(SAYS_NOTHING);
});

it("every page says how Look again reads it, or that there is nothing to read (0.217.0)", () => {
  // `readsAgain([...])` or `readsAgain(PARTS)` with nothing after the parts has no way of its own.
  const without = (parts: RegExp) =>
    said
      .filter(([, words]) => parts.test(words))
      .map(([path]) => path)
      .sort();
  expect(without(/\breadsAgain\((?:\[[^\]]+\]|\w+)\)/)).toEqual(MADE_AFRESH);
  expect(without(/\breadsAgain\(\[\]\)/)).toEqual(NOTHING_TO_READ);
});

it("no page has a Look again of its own beside the window's (0.217.0)", () => {
  const own = said.filter(([, words]) => words.includes('"look-again":'));
  expect(own.map(([path]) => path)).toEqual([]);
});
