import { FluentBundle, FluentResource } from "@fluent/bundle";
import type { FluentVariable } from "@fluent/bundle";
import catalogue from "../../../locales/en-AU.json";
import { isProtected } from "./protected";
import { checked, direction, writable } from "./words";
import type { Checked, Messages } from "./words";

/** The Companion's own words, which every message falls back to. */
export const ENGLISH: Messages = catalogue.messages;

/**
 * The words' locale, which every date and number follows: the one chosen, from before anything else of the window is read
 * (`main.ts`), so nothing is ever written in two.
 */
export let LOCALE = catalogue.locale;

function bundleOf(locale: string, messages: Messages): FluentBundle {
  const bundle = new FluentBundle(locale, { useIsolating: false });
  for (const [key, pattern] of Object.entries(messages)) {
    const problems = bundle.addResource(
      new FluentResource(`${key} = ${pattern}`),
    );
    if (problems.length > 0)
      throw new Error(`The message ${key} is malformed.`);
  }
  return bundle;
}

const english = bundleOf(catalogue.locale, ENGLISH);
let chosen: FluentBundle | null = null;

/** A language the person may choose, as the host hands it over. */
export type Spoken = { locale: string; messages: Messages; signed: boolean };

/** What of a language may be used, beside English. */
export function usable(language: Spoken): Checked {
  return checked(
    ENGLISH,
    language.messages,
    language.signed ? () => false : isProtected,
  );
}

/** Uses a language from now on; whether the window knows how to write in it. Only as the window opens: what is drawn stays. */
export function speak(language: Spoken): boolean {
  const locale = writable(language.locale);
  if (!locale) return false;
  chosen = bundleOf(locale, usable(language).used);
  LOCALE = locale;
  document.documentElement.lang = locale;
  document.documentElement.dir = direction(locale);
  return true;
}

/** A message in the language in use, or in English. A key the catalogue lacks shows as itself, and a test keeps that from shipping. */
export function t(key: string, args?: Record<string, FluentVariable>): string {
  const theirs = chosen?.getMessage(key)?.value;
  if (chosen && theirs) {
    const problems: Error[] = [];
    const words = chosen.formatPattern(theirs, args, problems);
    if (problems.length === 0) return words;
  }
  const message = english.getMessage(key);
  return message?.value ? english.formatPattern(message.value, args) : key;
}
