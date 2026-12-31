import { readFileSync } from "node:fs";
import { globSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isProtected } from "./protected";
import { ENGLISH } from "./runtime";
import { checked, direction, fits, writable } from "./words";

const COUNT =
  "{ $count ->\n    [one] One setting\n   *[other] { $count } settings\n  }";
const YES = "{ $on ->\n    [yes] On\n   *[no] Off\n  }";

describe("a translated message", () => {
  it("may say the same in other words, and count as its language does", () => {
    expect(fits("a", "From { $name }.", "Von { $name }.")).toBe(true);
    expect(fits("a", COUNT, "{ $count } Einstellungen")).toBe(true);
    expect(
      fits(
        "a",
        COUNT,
        "{ $count ->\n    [one] { $count } ustawienie\n    [few] { $count } ustawienia\n   *[many] { $count } ustawień\n  }",
      ),
    ).toBe(true);
  });

  it("has the blanks English has, and no other", () => {
    expect(fits("a", "From { $name }.", "Von jemandem.")).toBe(false);
    expect(fits("a", "From { $name }.", "{ $name }, { $path }")).toBe(false);
  });

  it("keeps each yes and each no", () => {
    expect(fits("a", YES, "{ $on ->\n    [yes] An\n   *[no] Aus\n  }")).toBe(
      true,
    );
    expect(fits("a", YES, "{ $on ->\n   *[yes] An\n  }")).toBe(false);
    expect(fits("a", YES, "{ $on ->\n    [on] An\n   *[no] Aus\n  }")).toBe(
      false,
    );
  });

  it("is one message: it brings in no other, and loses none of itself", () => {
    expect(fits("a", "Words", "Worte\nb = Anderes")).toBe(false);
    expect(fits("a", "Words", "Worte\nund mehr")).toBe(false);
    expect(fits("a", "Words", "Worte\n    und mehr")).toBe(true);
    expect(fits("a", "Words", "Worte\n    .more = x")).toBe(false);
    expect(fits("a", "Words", "Worte { $")).toBe(false);
  });

  it("has nothing in it but words, blanks and choices", () => {
    expect(fits("a", "Words", "{ own-risk-body }")).toBe(false);
    expect(fits("a", "Words", "{ -brand }")).toBe(false);
    expect(fits("a", "{ $n }", "{ NUMBER($n) }")).toBe(false);
  });

  it("hides nothing, even written as a number", () => {
    expect(fits("a", "Words", 'Wo{ "\\u202E" }rte')).toBe(false);
    expect(fits("a", "Words", "Wo\u200Brte")).toBe(false);
    expect(fits("a", "Words", "می\u200Cخواهم")).toBe(true);
  });
});

describe("a translation", () => {
  it("is used where it fits, and counted where it doesn't", () => {
    const found = checked(
      { a: "One", b: "Two { $n }", c: "Three", "own-d": "Four" },
      { a: "Eins", b: "Zwei", "own-d": "Vier", z: "Nichts" },
      isProtected,
    );
    expect(found.used).toEqual({ a: "Eins" });
    expect(found.refused).toEqual(["b"]);
    expect(found.missing).toEqual(["c"]);
    expect(found.kept).toEqual(["own-d"]);
  });

  it("of English itself fits whole, so every message can be translated", () => {
    const found = checked(ENGLISH, ENGLISH, () => false);
    expect(found.refused).toEqual([]);
    expect(found.missing).toEqual([]);
  });

  it("of the example fits whole", () => {
    const example = JSON.parse(
      readFileSync("examples/plugin-without-code/words/de.json", "utf-8"),
    ) as { messages: Record<string, string> };
    const found = checked(ENGLISH, example.messages, isProtected);
    expect([...found.refused, ...found.kept]).toEqual([]);
    expect(Object.keys(found.used).sort()).toEqual(
      Object.keys(example.messages).sort(),
    );
  });

  it("is in a language the window knows how to write", () => {
    expect(writable("pt-BR")).toBe("pt-BR");
    expect(writable("de-a1")).toBe(null);
    expect(direction("en-AU")).toBe("ltr");
  });
});

/** The windows and panels whose yes can cost a person something. */
const ASKING = [
  "src/lib/plugins/OwnRiskDialog.svelte",
  "src/lib/plugins/PlanDialog.svelte",
  "src/lib/plugins/PlanRequests.svelte",
  "src/lib/plugins/jobs.ts",
  "src/lib/plugins/PluginCard.svelte",
  "src/lib/plugins/PluginItself.svelte",
  "src/lib/plugins/AddedPlugins.svelte",
  "src/lib/plugins/PublicList.svelte",
  "src/lib/online/OnlinePanel.svelte",
  "src/lib/ai/*.svelte",
  "src/lib/chat/*.svelte",
  "src/lib/publish/*.svelte",
  "src/lib/updates/*.svelte",
  "src/lib/cleanup/*.svelte",
  "src/lib/i18n/LanguagePanel.svelte",
  "src/lib/unfinished/ChangedSince.svelte",
];
/** Words of theirs that warn of nothing: a page's name, Back, "Copied". */
const PLAIN = /^(?:action|copy|page|problems)-/;

describe("the words a person decides by", () => {
  it("are all kept in English for a translation nobody signed", () => {
    const loose = ASKING.flatMap((pattern) => {
      const files = globSync(pattern);
      expect(files.length, pattern).toBeGreaterThan(0);
      return files.flatMap((file) =>
        [...readFileSync(file, "utf-8").matchAll(/"([a-z][a-z0-9-]+)"/g)]
          .map((match) => match[1])
          .filter((key) => key in ENGLISH)
          .filter((key) => !isProtected(key) && !PLAIN.test(key))
          .map((key) => `${file}: ${key}`),
      );
    });
    expect(loose).toEqual([]);
  });
});
