import { describe, expect, it } from "vitest";
import { place } from "../navigation/place";
import { kindOn, leadsOf, nameOf, packageOf, thingAt } from "./places";
import type { Lead, Statement } from "./types";

const at = (...given: Parameters<typeof place>) => thingAt(place(...given));

const leading = (to: Lead[], values = {}): Statement => ({
  id: "JS7",
  kind: "row-ready",
  words: "",
  values,
  sure: "exact",
  tone: "plain",
  source: "the test list",
  read: "",
  to,
  line: true,
});

describe("the thing in an address", () => {
  it("is each page's own kind, by its own keys", () => {
    expect(at("tests", "g", { repository: "r", row: "980" })).toEqual({
      kind: "rows",
      repository: "r",
      id: "980",
    });
    const version = { repository: "r", changelog: "A.md", version: "1.0.0" };
    expect(at("changes", "g", version)).toEqual({
      kind: "versions",
      ...version,
    });
    expect(at("mods", "g", { ...version, mod: "A" })).toEqual({
      kind: "versions",
      ...version,
    });
    expect(at("logs", "g", { signature: "b4eea4be" })).toEqual({
      kind: "faults",
      id: "b4eea4be",
    });
    expect(at("modlist", "g", { mod: "Author.Oars_steam" })).toEqual({
      kind: "mods",
      id: "author.oars",
    });
  });

  it("is nothing where the page names none", () => {
    expect(at("tests", "g", { repository: "r" })).toBeNull();
    expect(at("changes", "g", { repository: "r", product: "A" })).toBeNull();
    expect(at("modlist", "g", { mod: "a.oars", tab: "settings" })).toBeNull();
    expect(at("home", "g", { row: "980" })).toBeNull();
    expect(kindOn("home")).toBeNull();
    expect(kindOn("logs")).toBe("faults");
  });

  it("is told apart from any other", () => {
    const row = at("tests", "g", { repository: "r", row: "1" })!;
    const other = at("tests", "g", { repository: "s", row: "1" })!;
    expect(nameOf("g", row)).not.toBe(nameOf("g", other));
    expect(packageOf("a.oars")).toBe("a.oars");
  });
});

describe("where a statement leads", () => {
  const here = place("tests", "g", { repository: "boats", row: "980" });

  it("opens each kind of thing on its page", () => {
    const leads = leadsOf(
      leading([
        { kind: "version", product: "Sample Boats", version: "1.2.0" },
        { kind: "code", id: "cs:Boat.Float" },
        { kind: "signature", id: "b4eea4be" },
        { kind: "mod", id: "Sample Boats", folder: "Boats" },
        { kind: "mod", id: "Oars", package: "author.oars" },
        { kind: "design", id: "bo-s1", record: "x" },
        { kind: "patched", id: "Oars.Oar.Row", repository: "rafts" },
      ]),
      here,
      "boats",
    );
    expect(leads.map((lead) => [lead.place.page, lead.place.focus])).toEqual([
      [
        "changes",
        { repository: "boats", product: "Sample Boats", version: "1.2.0" },
      ],
      ["codemap", { repository: "boats", node: "cs:Boat.Float" }],
      ["logs", { signature: "b4eea4be" }],
      ["mods", { tab: "installed", repository: "boats", mod: "Boats" }],
      ["modlist", { tab: "edit", mod: "author.oars" }],
      ["designs", { slice: "boats/bo-s1" }],
      ["codemap", { repository: "rafts", their: "Oars.Oar.Row" }],
    ]);
    expect(leads[0].words).toBe("Open Sample Boats 1.2.0");
  });

  it("shows a commit over the page the person is on, by its own words", () => {
    const [lead] = leadsOf(
      leading([{ kind: "commit", id: "3a3df50b7aaa" }], { subject: "A pump" }),
      here,
      "boats",
    );
    expect(lead.place.page).toBe("tests");
    expect(lead.place.dialog).toMatchObject({
      kind: "code",
      request: {
        repository: "boats",
        commit: "3a3df50b7aaa",
        entry: { text: "A pump" },
      },
    });
  });

  it("offers nothing where the window has no place for it, or it is where the person is", () => {
    const nowhere: Lead[] = [
      { kind: "something-newer", id: "1" },
      { kind: "signature", id: "not one" },
      { kind: "mod", id: "Nobody's" },
      { kind: "row", id: "980" },
    ];
    expect(leadsOf(leading(nowhere), here, "boats")).toEqual([]);
    expect(
      leadsOf(leading([{ kind: "version", version: "1.0.0" }]), here, null),
    ).toEqual([]);
  });
});
