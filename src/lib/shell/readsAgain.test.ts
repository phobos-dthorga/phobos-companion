import { expect, it } from "vitest";

const PAGES = import.meta.glob<string>("../*/*Page.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Pages that leave it to a part of theirs, or are never kept. A page that says nothing is made afresh whenever anything changed. */
const SAYS_NOTHING = [
  // Home gathers from everywhere, so it is made afresh.
  "home/WherePage.svelte",
  // An added plugin's page is let go on leaving.
  "plugins/PluginPage.svelte",
  // Its card says it.
  "safecopies/SafeCopiesPage.svelte",
];

it("every page says what it reads, so one kept in memory knows what to look at (0.210.0)", () => {
  const silent = Object.entries(PAGES)
    .filter(([, words]) => !/\breadsAgain\(/.test(words))
    .map(([path]) => path.replace("../", ""))
    .sort();
  expect(silent).toEqual(SAYS_NOTHING);
});
