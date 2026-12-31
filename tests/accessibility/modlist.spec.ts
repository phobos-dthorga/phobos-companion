import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { asks, healthyKit, mockHost, SAMPLE_PNG, sampleHome } from "./host";
import { answer, askedWith, live } from "./liveHost";
import { comeBack, halfWritten, remembers } from "./remembering";

/** Invented mods, for the audit only. The program itself never shows sample data. */
function sampleMod(key: string, name: string, source = "workshop") {
  return {
    key,
    id: key,
    name,
    source,
    // Invented Workshop numbers, one per sample mod from the Workshop.
    workshop_id:
      source === "workshop" ? String(1000000000 + key.charCodeAt(0)) : "",
    authors: "Sample Author",
    versions: ["1.7"],
    needs: [],
  };
}

const ON = ["core", "alpha", "bravo", "charlie", "delta"];
const NAMES: Record<string, string> = {
  core: "Core",
  alpha: "Alpha Tools",
  bravo: "Bravo Beds",
  charlie: "Charlie Crops",
  delta: "Delta Doors",
  echo: "Echo Engines",
};

const listing = {
  game: "first",
  name: "First Sample",
  supported: true,
  version: "1.7",
  mods: Object.entries(NAMES).map(([key, name]) => ({
    ...sampleMod(
      key,
      name,
      key === "core" ? "game" : key === "delta" ? "local" : "workshop",
    ),
    // 0.53.0: one mod with its own picture, the rest without.
    preview: key === "delta" ? "C:/Mods/Delta/About/Preview.png" : null,
  })),
  lists: [
    {
      key: "active",
      label: "Your active mods",
      writable: true,
      count: ON.length,
      entries: ON.map((key) => ({ id: key, key, remembered: "" })),
    },
  ],
  running: [],
  notes: [],
  changes: { active: 0 },
};

const check = {
  game: "first",
  name: "First Sample",
  supported: true,
  version: "1.7",
  online: false,
  notes: [],
  installed: 6,
  running: [],
  lists: [
    {
      key: "active",
      label: "Your active mods",
      path: "/sample/ModsConfig.xml",
      count: 5,
      writable: true,
    },
  ],
  problems: [
    {
      kind: "replacement",
      severity: "note",
      list_key: "active",
      id: "bravo",
      name: "Bravo Beds",
      title:
        "Bravo Beds has a continued version for 1.7: Bravo Beds (Continued) by Someone.",
      why: "From the community's Use This Instead list.",
      clue: "",
      needed_by: [],
      fixes: [],
      workshop_id: "2000000002",
    },
  ],
  counts: { problem: 0, warning: 0, note: 1 },
  backups: [],
  since: {
    active: {
      verdict: "new-errors",
      change: {
        why: "re-sort the whole list: 178 moved",
        at: "20261122T161132Z",
        file: "b.list",
      },
      new: [
        {
          id: "e44346e9",
          level: "ERROR",
          count: 2,
          message:
            "Could not find type named IAmMother.Compat.VNPE.CompProperties_PipedPaste",
          mods: ["I Am Mother"],
        },
      ],
      new_errors: 1,
      run: "2026-11-22T16:37:52+00:00",
    },
  },
};

const changed = (ids: string[]) => ({
  result: {
    ok: true,
    title: "Mod list: a change",
    refusal: null,
    data: { change: "a change", ids, keys: ids },
  },
});

const sorted = {
  result: {
    ok: true,
    title: "Mod list: sort the list: 1 moved (preview)",
    refusal: null,
    data: {
      how: "fewest",
      ids: ["core", "delta", "alpha", "bravo", "charlie"],
      keys: ["core", "delta", "alpha", "bravo", "charlie"],
      moves: [
        {
          key: "delta",
          name: "Delta Doors",
          from: 5,
          to: 2,
          why: [
            "Alpha Tools loads after Delta Doors (Alpha Tools: its own files)",
          ],
          sources: ["own"],
        },
      ],
      set_aside: [],
      rules: { yours: 1, own: 4, needs: 2, community: 3 },
      placings: { top: 0, bottom: 0 },
      count: 5,
      applied: false,
      sets: [],
    },
  },
};

// A full re-sort's moves of each kind (phobos-modkit 1.86.0): a rule's, a group's and one only for the order of names.
const fullSorted = {
  result: {
    ok: true,
    title: "Mod list: re-sort the whole list: 3 moved (preview)",
    refusal: null,
    data: {
      how: "full",
      ids: ["core", "alpha", "delta", "bravo", "charlie"],
      keys: ["core", "alpha", "delta", "bravo", "charlie"],
      moves: [
        {
          key: "delta",
          name: "Delta Doors",
          from: 5,
          to: 3,
          why: [
            "Bravo Beds loads after Delta Doors (Bravo Beds: its own files)",
          ],
          sources: ["own"],
          kind: "rule",
        },
        {
          key: "alpha",
          name: "Alpha Tools",
          from: 3,
          to: 2,
          why: ["Alpha Tools: it is a framework or loads at the top."],
          sources: [],
          kind: "group",
        },
        {
          key: "bravo",
          name: "Bravo Beds",
          from: 2,
          to: 4,
          why: [
            "No rule places it: a full re-sort puts such mods in order of their names.",
          ],
          sources: [],
          kind: "order",
        },
      ],
      set_aside: [],
      rules: { yours: 1, own: 4, needs: 2, community: 3 },
      placings: { top: 0, bottom: 0 },
      count: 5,
      applied: false,
      sets: [],
    },
  },
};

/** One invented Workshop mod with a newer version waiting (0.114.0); the game is not running. */
const workshopUpdates = {
  record: true,
  items: [
    {
      workshop_id: "1000000098",
      state: "waiting",
      id: "bravo",
      name: "Bravo Beds",
      words: "a newer version waits",
      installed_at: 100,
      newest_at: 200,
      downloaded: 0,
      to_download: 0,
    },
  ],
  needsUpdate: true,
  needsDownload: false,
  gameRunning: false,
};

/** The community lists (0.112.0), one the Companion's copy and one RimSort's, gone stale. */
const communityLists = {
  databases: [
    {
      name: "community-rules",
      label: "The community's load-order rules",
      repo: "Sample/Rules",
      licence: "CC0-1.0",
      ours: "2026-11-28T00:00:00+00:00",
      theirs: "",
      read: "ours",
      age_days: 0,
      stale: false,
      fetched: "2026-11-28T00:00:00+00:00",
    },
    {
      name: "use-this-instead",
      label: "Use This Instead",
      repo: "Sample/Instead",
      licence: "MIT",
      ours: "",
      theirs: "2026-11-01T00:00:00+00:00",
      read: "theirs",
      age_days: 27,
      stale: true,
      fetched: "",
    },
  ],
  fetched: [],
  manager: "RimSort",
  freshDays: 7,
};

const rules = {
  result: {
    rules: [
      {
        mod: "echo",
        kind: "bottom",
        other: "",
        number: 1,
        words: "echo loads at the bottom",
      },
    ],
    theirs: [
      {
        mod: "bravo",
        kind: "after",
        other: "alpha",
        note: "Beds need tools",
        words: "",
      },
    ],
    sets: [
      {
        source: "yours",
        label: "Your rules here",
        where: "/sample/rules.json",
        editable: true,
        count: 1,
      },
      {
        source: "community",
        label: "The community rules",
        where: "/sample/communityRules.json",
        editable: false,
        count: 631,
      },
    ],
  },
};

/** What the kit says when it could not read what a mod's code builds on (1.344.1), for a sort and for the rules. */
const UNREAD =
  "1 of the active mods' 9 assemblies could not be read, so what their code builds on is not known here: Delta Doors's Doors.dll (held by another program). They are asked about again next time.";
/** An ordinary note of a check, which stays with the notes. */
const OTHER_NOTE = "Steam could not be asked which Workshop items still exist.";
/** A check that says so (1.346.1), in its notes too, as the kit does for an older Companion. */
const lackingCheck = (limits: string[] | undefined = [UNREAD]) => ({
  ...check,
  notes: [OTHER_NOTE, UNREAD],
  limits,
});
const lackingSort = (sample: typeof sorted, limits = [UNREAD]) => ({
  result: {
    ...sample.result,
    data: { ...sample.result.data, limits },
  },
});
const lackingRules = (limits = [UNREAD]) => ({
  result: {
    ...rules.result,
    sets: [
      ...rules.result.sets.map((set) => ({ ...set, limits: [] })),
      {
        source: "code",
        label: "What their code is built on",
        where: "the active mods' assemblies",
        editable: false,
        count: 4,
        limits,
      },
    ],
  },
});

const savedLists = {
  result: {
    sources: {
      saved: [
        {
          source: "saved",
          ref: "Quiet",
          label: "Quiet",
          when: "2026-11-21T20:00:00+00:00",
          count: 4,
          version: "1.7",
          note: "",
        },
      ],
      kept: [
        {
          source: "kept",
          ref: "20261121T220105Z",
          label: "Game start, 22 Nov 2026 09:01",
          when: "2026-11-21T22:01:05+00:00",
          count: 5,
          version: "1.7",
          note: "",
          ran: {
            started: "2026-11-21T22:01:05+00:00",
            clean: true,
            new_errors: 0,
          },
        },
      ],
      save: [
        {
          source: "save",
          ref: "Colony.rws",
          label: "Colony",
          when: "2026-11-21T21:00:00+00:00",
          count: 6,
          version: "1.7",
          note: "",
        },
      ],
      manager: [],
    },
    files: true,
    suffix: ".rml",
  },
};

const compared = {
  result: {
    ok: true,
    title: "Mod list: loading Colony (preview)",
    refusal: null,
    data: {
      label: "Colony",
      same: false,
      on: [{ key: "echo", name: "Echo Engines" }],
      off: [{ key: "delta", name: "Delta Doors" }],
      moved: 1,
      missing: [
        {
          id: "gone.mod",
          key: "gone.mod",
          name: "Smart Medicine",
          workshop_id: "",
          why: "It is not on this PC, and this list did not record where it came from: look for it on the Workshop by its name.",
        },
      ],
      count: 5,
      now: 5,
      applied: false,
    },
  },
};

async function open(page: Page, replies: Record<string, unknown> = {}) {
  await mockHost(page, {
    mod_list_undo: {
      result: {
        ok: true,
        title: "went back",
        refusal: null,
        data: { undoes: "re-sort the whole list: 178 moved" },
      },
    },
    mod_list_lists: savedLists,
    mod_list_compare: compared,
    mod_list_save: {
      result: { ok: true, title: "kept", refusal: null, data: {} },
    },
    mod_list_find_on_workshop: { result: null },
    mod_list_subscribe: {
      result: {
        ok: true,
        title: "Mod list: subscribed to 1 of 1",
        refusal: null,
        data: {
          applied: true,
          results: [
            {
              workshop_id: "3820401180",
              subscribed: true,
              installed: true,
              state: "installed",
              id: "echo",
              name: "Echo Engines",
            },
          ],
        },
      },
    },
    mod_list_unsubscribe: {
      result: {
        ok: true,
        title: "Mod list: unsubscribed from 1 of 1",
        refusal: null,
        data: {
          switched_off: ["alpha"],
          backup: "b.list",
          results: [
            {
              workshop_id: "1000000097",
              unsubscribed: true,
              name: "Alpha Tools",
            },
          ],
        },
      },
    },
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    mod_list_check: { result: check },
    mod_list_mods: { result: listing },
    viewable_file: { result: SAMPLE_PNG },
    mod_list_write: changed(ON),
    mod_list_sort: sorted,
    mod_list_rules: rules,
    mod_list_databases: { result: communityLists },
    mod_list_updates: { result: workshopUpdates },
    mod_list_fetch_again: {
      result: { ok: true, title: "asked", refusal: null, data: {} },
    },
    mod_list_start: {
      result: {
        ok: true,
        title: "started",
        refusal: null,
        data: { started: true, steamRunning: true },
      },
    },
    mod_list_launch: {
      result: {
        ok: true,
        title: "starts with no arguments",
        refusal: null,
        data: { arguments: "", program: "C:\\Games\\RimWorld\\RimWorld.exe" },
      },
    },
    mod_list_launch_keep: {
      result: {
        ok: true,
        title: "kept",
        refusal: null,
        data: { arguments: "-harmony-detours", program: null },
      },
    },
    mod_list_import_rules: {
      result: {
        ok: true,
        title: "kept",
        refusal: null,
        data: { imported: [{}] },
      },
    },
    mod_list_add_rule: {
      result: { ok: true, title: "kept", refusal: null, data: {} },
    },
    ...replies,
  });
  await page.goto("/");
  // What the page asks the host, as plain data, for the checks below.
  await page.evaluate(() => {
    const scope = window as unknown as Record<string, unknown>;
    const internals = scope.__TAURI_INTERNALS__ as {
      invoke: (
        command: string,
        args?: Record<string, unknown>,
      ) => Promise<unknown>;
    };
    const asked: unknown[] = [];
    scope.__asked = asked;
    const invoke = internals.invoke;
    internals.invoke = (command, args) => {
      const plain = Object.fromEntries(
        Object.entries(args ?? {}).filter(([key]) => key !== "onProgress"),
      );
      asked.push({ command, ...plain });
      return invoke(command, args);
    };
  });
  await page.getByRole("button", { name: "Mod list", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "First Sample",
  );
}

/** One request the page sent the host, without its progress channel. */
type Asked = { command: string; [field: string]: unknown };

async function asked(page: Page, command: string): Promise<Asked[]> {
  return page.evaluate(
    (wanted) =>
      ((window as unknown as { __asked: Asked[] }).__asked ?? []).filter(
        (a) => a.command === wanted,
      ),
    command,
  );
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

async function shot(page: Page, name: string) {
  // Pictures for a person to look at, only when asked for (MODLIST_SHOTS names a folder outside the repository).
  if (process.env.MODLIST_SHOTS)
    await page.screenshot({
      path: `${process.env.MODLIST_SHOTS}/${name}.png`,
      fullPage: true,
    });
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Mod list, ${name}`, () => {
    test.use({ viewport });

    test("chosen mods move with Alt + arrow keys, held until Save writes the whole list once (0.108.0)", async ({
      page,
    }) => {
      await open(page);
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      const on = page.getByRole("listbox", {
        name: "Mods switched on, in load order",
      });
      await on.getByRole("option", { name: /Bravo Beds/ }).click();
      await on
        .getByRole("option", { name: /Charlie Crops/ })
        .click({ modifiers: ["Control"] });
      await page.keyboard.press("Alt+ArrowUp");
      await expect(
        page.getByText(
          "Not saved yet: 0 switched on, 0 switched off, 3 moved.",
          { exact: false },
        ),
      ).toBeVisible();
      expect(await asked(page, "mod_list_write")).toEqual([]);
      await shot(page, `${name}-board`);
      await audit(page);
      await page.keyboard.press("Control+s");
      await expect
        .poll(() => asked(page, "mod_list_write"))
        .toEqual([
          {
            command: "mod_list_write",
            game: "first",
            list: "active",
            ids: ["core", "bravo", "charlie", "alpha", "delta"],
            was: ON,
          },
        ]);
    });

    test("Enter switches a mod on, Undo takes it back, a double-click switches one off, Throw away returns to the list as read", async ({
      page,
    }) => {
      await open(page);
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      const on = page.getByRole("listbox", {
        name: "Mods switched on, in load order",
      });
      const off = page.getByRole("listbox", { name: "Mods switched off" });
      const bar = page.getByRole("group", { name: "Changes not saved yet" });
      await off.getByRole("option", { name: /Echo Engines/ }).click();
      await page.keyboard.press("Enter");
      await expect(
        on.getByRole("option", { name: /Echo Engines/ }),
      ).toBeVisible();
      await expect(bar).toContainText("1 switched on");
      await bar.getByRole("button", { name: "Undo" }).click();
      await expect(
        off.getByRole("option", { name: /Echo Engines/ }),
      ).toBeVisible();
      await on.getByRole("option", { name: /Delta Doors/ }).dblclick();
      await expect(bar).toContainText("1 switched off");
      await bar.getByRole("button", { name: "Throw away changes" }).click();
      await expect(bar).toContainText("No changes waiting");
      await audit(page);
    });

    test("a row says what its own files warn of, as the list being edited stands", async ({
      page,
    }) => {
      await open(page, {
        mod_list_mods: {
          result: {
            ...listing,
            mods: listing.mods.map((m) =>
              m.key === "alpha" ? { ...m, load_after: ["charlie"] } : m,
            ),
          },
        },
      });
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      const on = page.getByRole("listbox", {
        name: "Mods switched on, in load order",
      });
      await expect(
        on.getByRole("option", { name: /Alpha Tools/ }),
      ).toContainText("should load after Charlie Crops, which is below it");
      await on.getByRole("option", { name: /Alpha Tools/ }).click();
      await page.keyboard.press("Alt+End");
      await expect(
        on.getByRole("option", { name: /Alpha Tools/ }),
      ).not.toContainText("should load after");
      await audit(page);
    });

    test("the sort shows each move and whose rule, and writes only on Use this order", async ({
      page,
    }) => {
      await open(page);
      await page.getByRole("tab", { name: "Sort", exact: true }).click();
      await page.getByRole("button", { name: "Sort: fewest moves" }).click();
      await expect(page.getByText("1 mod of 5 moves.")).toBeVisible();
      await expect(
        page.getByText(
          "Alpha Tools loads after Delta Doors (Alpha Tools: its own files)",
        ),
      ).toBeVisible();
      await expect(
        page.getByText("Echo Engines loads at the bottom"),
      ).toBeVisible();
      await expect(
        page.getByText("Bravo Beds loads after Alpha Tools"),
      ).toBeVisible();
      await shot(page, `${name}-sort`);
      await audit(page);
      expect((await asked(page, "mod_list_sort")).map((a) => a.apply)).toEqual([
        false,
      ]);
      await page.getByRole("button", { name: "Use this order" }).click();
      await expect
        .poll(async () =>
          (await asked(page, "mod_list_sort")).map((a) => a.apply),
        )
        .toEqual([false, true]);
    });

    test("a full re-sort lists the rule moves and folds those only a group or the names place", async ({
      page,
    }) => {
      await open(page, { mod_list_sort: fullSorted });
      await page.getByRole("tab", { name: "Sort", exact: true }).click();
      await page.getByRole("button", { name: "Full re-sort" }).click();
      await expect(
        page.getByRole("heading", { name: "Moved because a rule asks (1)" }),
      ).toBeVisible();
      await expect(
        page.getByText(
          "Bravo Beds loads after Delta Doors (Bravo Beds: its own files)",
        ),
      ).toBeVisible();
      const grouped = page.getByText(/^1 more moved into its group/);
      const ordered = page.getByText(
        "1 more moved only because others moved around it",
      );
      await expect(grouped).toBeVisible();
      await expect(ordered).toBeVisible();
      await expect(page.getByText("3 → 2")).toBeHidden();
      await grouped.click();
      await ordered.click();
      await expect(page.getByText("3 → 2")).toBeVisible();
      await expect(page.getByText("2 → 4")).toBeVisible();
      await shot(page, `${name}-sort-full`);
      await audit(page);
    });

    test("a full re-sort with no rule move says nothing is gained, and gives each group move its reason", async ({
      page,
    }) => {
      const cosmetic = structuredClone(fullSorted);
      cosmetic.result.data.moves = cosmetic.result.data.moves.filter(
        (move) => move.kind !== "rule",
      );
      await open(page, { mod_list_sort: cosmetic });
      await page.getByRole("tab", { name: "Sort", exact: true }).click();
      await page.getByRole("button", { name: "Full re-sort" }).click();
      await expect(
        page.getByText(/^No rule needs any of these moves/),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: /Moved because a rule asks/ }),
      ).toHaveCount(0);
      await page.getByText(/^1 more moved into its group/).click();
      await expect(
        page.getByText("Alpha Tools: it is a framework or loads at the top."),
      ).toBeVisible();
      // Nothing to gain: Not now comes first, and the order is used only "anyway".
      const anyway = page.getByRole("button", {
        name: "Use this order anyway",
      });
      await expect(anyway).toBeVisible();
      await expect(
        anyway.locator("xpath=..").getByRole("button").first(),
      ).toHaveText("Not now");
      await audit(page);
    });

    test("a check says once, above the lists, what it could not read (0.230.0)", async ({
      page,
    }) => {
      await open(page, { mod_list_check: { result: lackingCheck() } });
      const warned = page.getByRole("region", {
        name: "This check is missing something",
      });
      await expect(warned).toContainText(UNREAD);
      await expect(page.getByText(UNREAD)).toHaveCount(1);
      await expect(page.getByText(OTHER_NOTE)).toHaveCount(1);
      await expect(
        page.getByText("No problems and no warnings in what could be read."),
      ).toBeVisible();
      const above = await warned.evaluate((element) =>
        Boolean(
          element.compareDocumentPosition(
            document.querySelector("#modlist-active")!,
          ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      );
      expect(above).toBe(true);
      await shot(page, `${name}-wrong-lacking`);
      await audit(page);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("a sort and its rules each say once what could not be read (0.229.0)", async ({
      page,
    }) => {
      await open(page, {
        mod_list_sort: lackingSort(sorted),
        mod_list_rules: lackingRules(),
      });
      await page.getByRole("tab", { name: "Sort", exact: true }).click();
      const order = page.getByRole("region", {
        name: "This order is missing some rules",
      });
      const read = page.getByRole("region", {
        name: "Some rules could not be read",
      });
      await expect(read).toContainText(UNREAD);
      await expect(read).toHaveCount(1);
      await expect(order).toHaveCount(0);
      await page.getByRole("button", { name: "Sort: fewest moves" }).click();
      await expect(order).toContainText(UNREAD);
      await expect(order).toHaveCount(1);
      const above = await order.evaluate((element) =>
        Boolean(
          element.compareDocumentPosition(document.querySelector(".moves")!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      );
      expect(above).toBe(true);
      await shot(page, `${name}-sort-lacking`);
      await audit(page);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await page.getByRole("button", { name: "Not now" }).click();
      await expect(order).toHaveCount(0);
      await expect(read).toHaveCount(1);
    });

    test("a rule of your own is made by finding the mods by name", async ({
      page,
    }) => {
      await open(page);
      await page.getByRole("tab", { name: "Sort", exact: true }).click();
      await page
        .getByLabel("Make a rule for which mod? Type part of a name.")
        .fill("bravo");
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Before a mod" }).click();
      await page
        .getByLabel("Bravo Beds loads before which mod? Type part of a name.")
        .fill("charl");
      await page
        .getByRole("button", { name: "Keep: Bravo Beds before Charlie Crops" })
        .click();
      await expect
        .poll(() => asked(page, "mod_list_add_rule"))
        .toEqual([
          {
            command: "mod_list_add_rule",
            game: "first",
            id: "bravo",
            kind: "before",
            other: "charlie",
          },
        ]);
    });

    test("a save's list is compared first, names what is missing, and loads only on Use this list", async ({
      page,
    }) => {
      await open(page);
      await page.getByRole("tab", { name: "Saved lists", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "From your saves (1)" }),
      ).toBeVisible();
      await page
        .getByRole("listitem")
        .filter({ hasText: "Colony" })
        .getByRole("button", { name: "Compare" })
        .click();
      await expect(
        page.getByRole("heading", { name: "Loading Colony" }),
      ).toBeVisible();
      await expect(page.getByText("1 not on this PC")).toBeVisible();
      await shot(page, `${name}-saved`);
      await audit(page);
      await page.getByRole("button", { name: "Find on the Workshop" }).click();
      await expect
        .poll(() => asked(page, "mod_list_find_on_workshop"))
        .toEqual([
          {
            command: "mod_list_find_on_workshop",
            game: "first",
            name: "Smart Medicine",
          },
        ]);
      await page.getByRole("button", { name: "Use this list" }).click();
      await expect
        .poll(async () =>
          (await asked(page, "mod_list_compare")).map((a) => [
            a.source,
            a.reference,
            a.apply,
          ]),
        )
        .toEqual([
          ["save", "Colony.rws", false],
          ["save", "Colony.rws", true],
        ]);
    });

    test("the list is kept by the name typed", async ({ page }) => {
      await open(page);
      await page.getByRole("tab", { name: "Saved lists", exact: true }).click();
      await page.getByLabel("Name", { exact: true }).fill("Before the war");
      await page.keyboard.press("Enter");
      await expect
        .poll(() => asked(page, "mod_list_save"))
        .toEqual([
          {
            command: "mod_list_save",
            game: "first",
            list: "active",
            name: "Before the war",
            replace: false,
          },
        ]);
    });

    test("unsubscribing asks first, says the files go, then switches off and unsubscribes", async ({
      page,
    }) => {
      await open(page);
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      await page.getByRole("option", { name: /Alpha Tools/ }).click();
      await page.getByRole("button", { name: "Unsubscribe…" }).first().click();
      await expect(
        page.getByText(
          /Unsubscribe from Alpha Tools\? It is switched off first/,
        ),
      ).toBeVisible();
      await shot(page, `${name}-unsubscribe`);
      await audit(page);
      expect(await asked(page, "mod_list_unsubscribe")).toEqual([]);
      await page.getByRole("button", { name: "Yes, unsubscribe" }).click();
      await expect
        .poll(() => asked(page, "mod_list_unsubscribe"))
        .toEqual([
          {
            command: "mod_list_unsubscribe",
            game: "first",
            list: "active",
            numbers: ["1000000097"],
          },
        ]);
    });

    test("a pasted Workshop link subscribes, waits for the download, then the mod is chosen to switch on", async ({
      page,
    }) => {
      await open(page);
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      await page.getByText("Add a mod from the Workshop").click();
      await page
        .getByLabel("Subscribe by Workshop link or number")
        .fill(
          "https://steamcommunity.com/sharedfiles/filedetails/?id=3820401180",
        );
      await page
        .getByRole("button", { name: "Subscribe", exact: true })
        .click();
      await expect
        .poll(() => asked(page, "mod_list_subscribe"))
        .toEqual([
          {
            command: "mod_list_subscribe",
            game: "first",
            numbers: ["3820401180"],
            wait: true,
          },
        ]);
      await expect(
        page.getByText("Echo Engines is on this PC now, chosen on the left"),
      ).toBeVisible();
      await shot(page, `${name}-subscribed`);
      await page.getByRole("button", { name: "Switch on →" }).click();
      await page.keyboard.press("Control+s");
      await expect
        .poll(() => asked(page, "mod_list_write"))
        .toEqual([
          {
            command: "mod_list_write",
            game: "first",
            list: "active",
            ids: [...ON, "echo"],
            was: ON,
          },
        ]);
    });
    test("shows the picture of the mod in focus (0.53.0)", async ({ page }) => {
      await open(page);
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      const panel = page.getByRole("region", {
        name: "The mod in focus",
        exact: true,
      });
      await expect(panel).toContainText("Choose a mod in either list");
      await page.getByRole("option", { name: /Delta Doors/ }).click();
      await expect(
        panel.getByRole("img", { name: "Delta Doors's own picture" }),
      ).toBeVisible();
      await page.getByRole("option", { name: /Alpha Tools/ }).click();
      await expect(panel).toContainText("This mod has no picture of its own.");
      await audit(page);
    });

    test("a mod's pages, package ID and Workshop number are beside it, and a pasted link finds it (0.219.0)", async ({
      page,
    }) => {
      await page
        .context()
        .grantPermissions(["clipboard-read", "clipboard-write"]);
      const alpha = listing.mods.find((m) => m.key === "alpha")!;
      const link = `https://steamcommunity.com/sharedfiles/filedetails/?id=${alpha.workshop_id}`;
      const copies = [
        {
          source: "local",
          folder: "C:/Mods/Alpha",
          workshop_id: "",
          loads: true,
          listed: "alpha",
        },
        {
          source: "workshop",
          folder: `C:/Workshop/${alpha.workshop_id}`,
          workshop_id: alpha.workshop_id,
          loads: false,
          listed: "alpha_steam",
        },
      ];
      await open(page, {
        mod_link_open: { result: null },
        mod_list_mods: {
          result: {
            ...listing,
            mods: listing.mods.map((m) =>
              m.key === "alpha"
                ? {
                    ...m,
                    source: "local",
                    workshop_id: "",
                    copies,
                    links: [{ kind: "own", url: "https://example.org/alpha" }],
                  }
                : m,
            ),
          },
        },
      });
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      await page
        .getByPlaceholder("Filter by name, id, Workshop number or author")
        .last()
        .fill(link);
      await expect(
        page.getByRole("option", { name: /Bravo Beds/ }),
      ).toHaveCount(0);
      await page.getByRole("option", { name: /Alpha Tools/ }).click();
      const panel = page.getByRole("region", {
        name: "Details of the mod in focus",
        exact: true,
      });
      await expect(panel).toContainText("the one the game loads");
      await panel.getByRole("button", { name: "Copy link" }).click();
      await expect(panel).toContainText("Link copied.");
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        link,
      );
      await panel.getByRole("button", { name: "Open in the browser" }).click();
      await panel.getByRole("button", { name: "The mod's own page" }).click();
      await expect
        .poll(() => asked(page, "mod_link_open"))
        .toEqual([
          {
            command: "mod_link_open",
            kind: "browser",
            what: alpha.workshop_id,
          },
          {
            command: "mod_link_open",
            kind: "own",
            what: "https://example.org/alpha",
          },
        ]);
      await expect(
        panel.getByRole("button", { name: /Unsubscribe/ }),
      ).toBeVisible();
      await audit(page);
    });

    test("the active mods, costliest first, open in the list without changing its order (0.121.0)", async ({
      page,
    }) => {
      const cost = (name: string, pkg: string, share: number) => ({
        name,
        package: pkg,
        share,
        earlier_middle: share - 1,
        change: 1,
        ours: false,
        flagged: false,
        version: "",
      });
      await open(page, {
        performance_costs: {
          result: {
            available: true,
            report: null,
            command_line: "",
            data: {
              newest: "20261118-081449-a-sample-raid",
              recorded_at: "2026-11-18 08:14:49",
              label: "a sample raid",
              first_finding: {},
              recordings: 2,
              own: { pattern: "", share: 0, earlier_middle: null, note: "" },
              mods: [
                cost("Bravo Beds", "bravo", 4.2),
                cost("Delta Doors", "delta", 21),
                cost("Echo Engines", "echo", 9),
              ],
              methods: [],
              game: {},
            },
          },
        },
      });
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      const on = page.getByRole("listbox", { name: /on|active/i }).last();
      const before = await on.getByRole("option").allInnerTexts();
      await page
        .getByText("Costliest first, in the recording a sample raid")
        .click();
      const ranked = page.locator("details.ranking li");
      await expect(ranked).toHaveCount(2);
      await expect(ranked.first()).toContainText("Delta Doors");
      await expect(ranked.first()).toContainText("21%");
      await audit(page);
      await ranked.nth(1).getByRole("button").click();
      await expect(
        page.getByRole("option", { name: /Bravo Beds/ }),
      ).toHaveAttribute("aria-selected", "true");
      expect(await on.getByRole("option").allInnerTexts()).toEqual(before);
    });

    test("What players say reads a Workshop mod's page into a dialog, and a local mod has none (0.107.0)", async ({
      page,
    }) => {
      await open(page, {
        players_say: {
          result: {
            available: true,
            ok: true,
            refusal: null,
            report: {
              format: 1,
              title: "Workshop research",
              lines: ["Steam: 1 items' details fetched now."],
              blocks: [],
              sections: [
                {
                  heading: "The uploader's latest replies",
                  level: 2,
                  blocks: [{ type: "text", text: "Fixed in the update." }],
                },
              ],
            },
            data: {},
          },
        },
      });
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      const panel = page.getByRole("region", {
        name: "The mod in focus",
        exact: true,
      });
      await page.getByRole("option", { name: /Delta Doors/ }).click();
      await expect(
        panel.getByRole("button", { name: "What players say" }),
      ).toHaveCount(0);
      await page.getByRole("option", { name: /Alpha Tools/ }).click();
      await panel.getByRole("button", { name: "What players say" }).click();
      const dialog = page.getByRole("dialog", {
        name: "What players say about Alpha Tools",
      });
      await expect(dialog).toContainText("The uploader's latest replies");
      await audit(page);
      await dialog.getByRole("button", { name: "Close" }).click();
      await expect(dialog).toHaveCount(0);
    });

    test("What players say about the game itself reads its Steam reviews into a dialog (0.111.0)", async ({
      page,
    }) => {
      await open(page, {
        game_reviews: {
          result: {
            available: true,
            ok: true,
            refusal: null,
            report: {
              format: 1,
              title: "What players say about First Sample",
              lines: [
                "All time: 97% of 1,000 reviews recommend it.",
                "The last 30 days: 98% of 50 recommend it.",
              ],
              blocks: [],
              sections: [
                {
                  heading: "The newest that do not recommend it",
                  level: 2,
                  blocks: [{ type: "text", text: "Too many hours lost." }],
                },
              ],
            },
            data: {},
          },
        },
      });
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      const panel = page.getByRole("region", {
        name: "The mod in focus",
        exact: true,
      });
      await page.getByRole("option", { name: /Core The game/ }).click();
      await panel.getByRole("button", { name: "What players say" }).click();
      const dialog = page.getByRole("dialog", {
        name: "What players say about Core",
      });
      await expect(dialog).toContainText("In Steam's reviews");
      await expect(dialog).toContainText("All time: 97% of 1,000");
      expect(await asked(page, "game_reviews")).toEqual([
        expect.objectContaining({ game: "first", name: "Core" }),
      ]);
      await audit(page);
      await dialog.getByRole("button", { name: "Close" }).click();
      await expect(dialog).toHaveCount(0);
    });

    test("the community lists say whose copy is read and how old, fetch on a press, and RimSort's rules come over (0.112.0)", async ({
      page,
    }) => {
      await open(page);
      await page.getByRole("tab", { name: "Sort", exact: true }).click();
      const lists = page.getByRole("region", { name: "Community lists" });
      await expect(lists).toContainText("RimSort's copy");
      await expect(lists).toContainText("older than 7 days");
      await audit(page);
      await lists.getByRole("button", { name: "Fetch them now" }).click();
      await expect(lists.getByRole("status")).toContainText("Fetched");
      const fetches = (await asked(page, "mod_list_databases")) as unknown as {
        fetch: boolean;
        stale: boolean;
      }[];
      // Once by itself when the page opened (only the stale), once on the press (all of them).
      expect(fetches.filter((f) => f.fetch && f.stale)).toHaveLength(1);
      expect(fetches.filter((f) => f.fetch && !f.stale)).toHaveLength(1);
      await page.getByRole("button", { name: "Bring them over" }).click();
      await expect(
        page.getByText("Brought over 1 of your rules"),
      ).toBeVisible();
      expect(await asked(page, "mod_list_import_rules")).toHaveLength(1);
    });

    test("Start the game starts it on a press, and offers to save first when changes wait (0.113.0)", async ({
      page,
    }) => {
      await open(page);
      await page
        .getByRole("tab", { name: "Edit the list", exact: true })
        .click();
      const bar = page.getByRole("group", { name: /./ }).filter({
        has: page.getByRole("button", { name: "Save", exact: true }),
      });
      await bar.getByRole("button", { name: /^Start / }).click();
      await expect(page.getByText(/is starting/)).toBeVisible();
      expect(await asked(page, "mod_list_start")).toHaveLength(1);
      expect(await asked(page, "mod_list_write")).toHaveLength(0);
      await audit(page);
    });

    test("Start shows above What's wrong, keeps the arguments typed beside it, and Shift+G starts it (0.117.0; Shift+G since 0.160.0)", async ({
      page,
    }) => {
      await open(page);
      const box = page.getByRole("textbox", {
        name: "Arguments the game starts with",
      });
      await box.fill("-harmony-detours");
      await page.getByRole("button", { name: "Keep", exact: true }).click();
      await expect(
        page.getByText("Kept: the game starts with -harmony-detours"),
      ).toBeVisible();
      const kept = await asked(page, "mod_list_launch_keep");
      expect(kept).toHaveLength(1);
      expect(kept[0].arguments).toBe("-harmony-detours");
      await page.locator("h1").click();
      await page.keyboard.press("Shift+G");
      await expect(page.getByText(/is starting/)).toBeVisible();
      expect(await asked(page, "mod_list_start")).toHaveLength(1);
      await audit(page);
    });

    test("Workshop mods Steam has not brought up to date are named, and fetched again on a press (0.114.0)", async ({
      page,
    }) => {
      await open(page);
      const updates = page.getByRole("region", {
        name: "One Workshop mod is not up to date",
      });
      await expect(updates).toContainText("Bravo Beds");
      await expect(updates).toContainText("a newer version waits");
      await audit(page);
      await updates.getByRole("button", { name: "Fetch them again" }).click();
      await expect(updates.getByRole("status").first()).toContainText(
        "Steam was asked",
      );
      expect(await asked(page, "mod_list_fetch_again")).toEqual([
        expect.objectContaining({ numbers: ["1000000098"] }),
      ]);
    });

    test("new errors after a change are named, with Undo asked first and a way to a list that ran clean", async ({
      page,
    }) => {
      await open(page);
      await expect(
        page.getByRole("heading", {
          name: "Your next game after your change showed 1 new error",
        }),
      ).toBeVisible();
      await expect(page.getByText(/IAmMother\.Compat\.VNPE/)).toBeVisible();
      await shot(page, `${name}-since`);
      await audit(page);
      await page
        .getByRole("button", { name: "Undo the last change" })
        .first()
        .click();
      expect(await asked(page, "mod_list_undo")).toEqual([]);
      await page.getByRole("button", { name: "Yes, put it back" }).click();
      await expect
        .poll(async () => (await asked(page, "mod_list_undo")).length)
        .toBe(1);
    });

    test("a continued version can be subscribed to from What's wrong", async ({
      page,
    }) => {
      await open(page);
      await expect(
        page.getByText(/has a continued version for 1\.7/),
      ).toBeVisible();
      await asks(
        page,
        "“Bravo Beds has a continued version for 1.7: Bravo Beds (Continued) by Someone.”",
        "What should I do about this?",
      );
      await page
        .getByRole("button", { name: "Subscribe", exact: true })
        .click();
      await expect
        .poll(async () =>
          (await asked(page, "mod_list_subscribe")).map((a) => a.numbers),
        )
        .toEqual([["2000000002"]]);
    });

    test("the last list that ran clean is marked and loaded after a look", async ({
      page,
    }) => {
      await open(page);
      await page.getByRole("tab", { name: "Saved lists", exact: true }).click();
      await expect(page.getByText("Ran clean", { exact: true })).toBeVisible();
      await page
        .getByRole("button", {
          name: "Go back to the last list that ran clean",
        })
        .click();
      await expect
        .poll(async () =>
          (await asked(page, "mod_list_compare")).map((a) => [
            a.source,
            a.reference,
            a.apply,
          ]),
        )
        .toEqual([["kept", "20261121T220105Z", false]]);
    });
  });
}

test("Look again on Edit the list shows a new mod, keeps what is unsaved, and lets go of a mod that left the PC (0.217.0)", async ({
  page,
}) => {
  await open(page);
  await live(page);
  await page.reload();
  await page.getByRole("button", { name: "Mod list", exact: true }).click();
  await page.getByRole("tab", { name: "Edit the list", exact: true }).click();
  const off = page.getByRole("listbox", { name: "Mods switched off" });
  const on = page.getByRole("listbox", {
    name: "Mods switched on, in load order",
  });
  await off.getByRole("option", { name: /Echo Engines/ }).dblclick();
  await on.getByRole("option", { name: /Alpha Tools/ }).dblclick();
  await expect(on.getByRole("option", { name: /Echo Engines/ })).toBeVisible();
  const lookAgain = page.getByRole("button", {
    name: "Look again",
    exact: true,
  });

  // A new subscription shows, and nothing made is lost.
  const more = {
    ...listing,
    mods: [...listing.mods, sampleMod("foxtrot", "Foxtrot Farms")],
  };
  await answer(page, { mod_list_mods: more });
  await lookAgain.click();
  await expect(
    off.getByRole("option", { name: /Foxtrot Farms/ }),
  ).toBeVisible();
  await expect(on.getByRole("option", { name: /Echo Engines/ })).toBeVisible();
  await expect(off.getByRole("option", { name: /Alpha Tools/ })).toBeVisible();
  expect((await askedWith(page, "mod_list_mods")).at(-1)).toMatchObject({
    fresh: true,
  });

  // One that was on only in what is unsaved, and has gone from the PC, leaves it and is named.
  await answer(page, {
    mod_list_mods: { ...more, mods: more.mods.filter((m) => m.key !== "echo") },
  });
  await lookAgain.click();
  await expect(
    page.getByText(
      "One mod you had switched on is no longer on this PC, so it left your changes: Echo Engines.",
    ),
  ).toBeVisible();
  await expect(on.getByRole("option", { name: /Echo Engines/ })).toHaveCount(0);
  await expect(off.getByRole("option", { name: /Alpha Tools/ })).toBeVisible();
});

test.describe("A sort with something it could not read (0.229.0)", () => {
  const order = (page: Page) =>
    page.getByRole("region", { name: "This order is missing some rules" });
  const read = (page: Page) =>
    page.getByRole("region", { name: "Some rules could not be read" });
  const toSort = async (page: Page) => {
    await page.getByRole("tab", { name: "Sort", exact: true }).click();
    await page.getByRole("button", { name: "Sort: fewest moves" }).click();
  };

  test("never says the list keeps every rule when nothing needs to move", async ({
    page,
  }) => {
    const still = structuredClone(sorted);
    still.result.data.moves = [];
    await open(page, { mod_list_sort: lackingSort(still) });
    await toSort(page);
    await expect(order(page)).toContainText(UNREAD);
    await expect(
      page.getByText("By the rules that were read, nothing needs to move."),
    ).toBeVisible();
    await expect(page.getByText("the list keeps every rule")).toHaveCount(0);
  });

  test("never says the order obeys every rule when only groups move", async ({
    page,
  }) => {
    const cosmetic = structuredClone(fullSorted);
    cosmetic.result.data.moves = cosmetic.result.data.moves.filter(
      (move) => move.kind !== "rule",
    );
    await open(page, { mod_list_sort: lackingSort(cosmetic) });
    await toSort(page);
    await expect(
      page.getByText(/^None of the rules that were read needs any/),
    ).toBeVisible();
    await expect(page.getByText(/already obeys every rule/)).toHaveCount(0);
  });

  test("says nothing when all was read, or from an older tool kit", async ({
    page,
  }) => {
    await open(page, {
      mod_list_sort: lackingSort(sorted, []),
      mod_list_rules: lackingRules([]),
    });
    await toSort(page);
    await expect(page.getByText("1 mod of 5 moves.")).toBeVisible();
    await expect(order(page)).toHaveCount(0);
    await expect(read(page)).toHaveCount(0);
    // An older kit's answers carry no limits at all, as this file's own samples.
    await open(page);
    await toSort(page);
    await expect(page.getByText("1 mod of 5 moves.")).toBeVisible();
    await expect(order(page)).toHaveCount(0);
    await expect(read(page)).toHaveCount(0);
  });

  test("is said after Use this order too, when only the writing missed something", async ({
    page,
  }) => {
    await open(page);
    await live(page);
    await page.reload();
    await page.getByRole("button", { name: "Mod list", exact: true }).click();
    await toSort(page);
    await expect(page.getByText("1 mod of 5 moves.")).toBeVisible();
    await expect(order(page)).toHaveCount(0);
    await answer(page, { mod_list_sort: lackingSort(sorted).result });
    await page.getByRole("button", { name: "Use this order" }).click();
    await expect(page.getByText(/^Sorted: 1 mod moved/)).toBeVisible();
    await expect(order(page)).toContainText(UNREAD);
  });

  for (const [kept, limits, times] of [
    ["is read again on coming back while something is missing", [UNREAD], 2],
    ["comes back as it was when all was read", [], 1],
  ] as const) {
    test(`a page kept in memory ${kept}`, async ({ page }) => {
      await open(page, {
        pages_kept: { result: 1 },
        reading_ahead: { result: false },
        // Nothing it reads has changed, so the page is read again only for what it lacks.
        look_for_changes: {
          result: { installed: "a", game: "a", workshop: "a" },
        },
        mod_list_rules: lackingRules([...limits]),
      });
      await live(page);
      await page.reload();
      const go = (to: string) =>
        page
          .getByRole("navigation")
          .getByRole("button", { name: to, exact: true })
          .first()
          .click();
      const heading = page.getByRole("heading", {
        name: "What the sorter reads",
      });
      await go("Mod list");
      await page.getByRole("tab", { name: "Sort", exact: true }).click();
      await expect(heading).toBeVisible();
      expect(await askedWith(page, "mod_list_rules")).toHaveLength(1);
      await go("Home");
      await expect(heading).toHaveCount(0);
      await page.getByRole("button", { name: "Back", exact: true }).click();
      await expect(heading).toBeVisible();
      expect(await askedWith(page, "mod_list_rules")).toHaveLength(times);
    });
  }
});

test.describe("A check with something it could not read (0.230.0)", () => {
  const warned = (page: Page) =>
    page.getByRole("region", { name: "This check is missing something" });

  test("is said among the notes only, from an older tool kit", async ({
    page,
  }) => {
    const older = { ...lackingCheck(), limits: undefined };
    await open(page, { mod_list_check: { result: older } });
    await expect(page.getByText(UNREAD)).toHaveCount(1);
    await expect(warned(page)).toHaveCount(0);
    await expect(
      page.getByText("No problems and no warnings.", { exact: true }),
    ).toBeVisible();
  });

  test("goes once a check reads everything", async ({ page }) => {
    await open(page, { mod_list_check: { result: lackingCheck() } });
    await live(page);
    await page.reload();
    await page.getByRole("button", { name: "Mod list", exact: true }).click();
    await expect(warned(page)).toHaveCount(1);
    await answer(page, { mod_list_check: { ...check, limits: [] } });
    await page.getByRole("button", { name: "Check again" }).click();
    await expect(
      page.getByText("No problems and no warnings.", { exact: true }),
    ).toBeVisible();
    await expect(warned(page)).toHaveCount(0);
    // Nothing is left to say, so the notes' panel is not drawn either.
    await expect(page.getByText("What the check could not see")).toHaveCount(0);
  });
});

test("a list being changed is back after a power cut, and waits when the list itself changed since (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await live(page);
  await remembers(page);
  await page.getByRole("button", { name: "Mod list", exact: true }).click();
  await page.getByRole("tab", { name: "Edit the list", exact: true }).click();
  const off = page.getByRole("listbox", { name: "Mods switched off" });
  const on = page.getByRole("listbox", {
    name: "Mods switched on, in load order",
  });
  const echo = on.getByRole("option", { name: /Echo Engines/ });
  await off.getByRole("option", { name: /Echo Engines/ }).dblclick();
  await expect(echo).toBeVisible();
  await comeBack(page);
  await expect(echo).toBeVisible();
  expect(Object.keys(await halfWritten(page))).toHaveLength(1);
  // The game wrote the list meanwhile: one mod fewer.
  await page.addInitScript((now) => (window.host.now.mod_list_mods = now), {
    ...listing,
    lists: listing.lists.map((list) => ({
      ...list,
      entries: list.entries.slice(0, -1),
    })),
  });
  await comeBack(page);
  const since = page.getByRole("region", {
    name: "Your unsaved changes from before",
  });
  await expect(since).toBeVisible();
  await expect(echo).toHaveCount(0);
  await audit(page);
  await since.getByRole("button", { name: "Put my changes in" }).click();
  await expect(echo).toBeVisible();
  await page.getByRole("button", { name: "Throw away" }).click();
  await expect.poll(() => halfWritten(page)).toEqual({});
});

test("a name half typed for a saved list is back after a power cut (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await remembers(page);
  await page.getByRole("button", { name: "Mod list", exact: true }).click();
  await page.getByRole("tab", { name: "Saved lists", exact: true }).click();
  const name = page.getByLabel("Name", { exact: true });
  await name.fill("Before the war");
  await comeBack(page);
  await expect(name).toHaveValue("Before the war");
  await name.fill("");
  await expect.poll(() => halfWritten(page)).toEqual({});
});
