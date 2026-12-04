import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { Spoken } from "./runtime";

/** A language a plugin that is on brings (0.141.0). */
export type Language = Spoken & {
  /** The language's name, as its own speakers write it. */
  name: string;
  plugin: string;
  plugin_name: string;
  file: string;
};

/** Which language is chosen, by its plugin and file; null for English. */
export type LanguageChoice = { plugin: string; file: string } | null;

export type Languages = { languages: Language[]; chosen: LanguageChoice };

export async function readLanguages(): Promise<
  { state: "ready"; held: Languages } | Failed | typeof BROWSER
> {
  if (inBrowser()) return BROWSER;
  return ask<Languages, { state: "ready"; held: Languages }>(
    "languages",
    {},
    (held) => ({ state: "ready", held }),
  );
}

/** The words the window opens in; null for English. */
export async function readWords(): Promise<
  { state: "ready"; language: Language | null } | Failed
> {
  return ask<Language | null, { state: "ready"; language: Language | null }>(
    "words",
    {},
    (language) => ({ state: "ready", language }),
  );
}

export async function chooseLanguage(
  choice: LanguageChoice,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("choose_language", { choice }, () => ({
    state: "ready",
  }));
}
