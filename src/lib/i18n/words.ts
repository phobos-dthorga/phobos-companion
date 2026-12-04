import { FluentResource } from "@fluent/bundle";

/**
 * A translation held to the same check as English (0.141.0, `docs/plugin-abilities.md`, slice 8). **It can change words and nothing
 * else**: each message is one message of its own name, with the blanks English has and no more, the same kinds of "yes" and "no", and
 * nothing that can't be seen. One that fails shows in English, and so does one it lacks, since each version adds some.
 */
export type Messages = Record<string, string>;

/** What of a translation is used, and why the rest shows in English: each by its name. */
export type Checked = {
  used: Messages;
  /** It has none of these yet. */
  missing: string[];
  /** It has these, and they can't be used. */
  refused: string[];
  /** Nobody trusted signed it, so these keep their English (`protected.ts`). */
  kept: string[];
};

type Pattern = NonNullable<FluentResource["body"][number]["value"]>;
type Element = Exclude<Pattern, string>[number];

/** What a message is made of, as far as the two must agree. */
type Form = { blanks: Set<string>; choices: Set<string> };

/** Forms of a number, which each language has its own of. */
const PLURALS = new Set(["zero", "one", "two", "few", "many", "other"]);
/** What no words may hold, as the host has it: anything that hides, or turns the text round. A line may break. */
const UNSEEN =
  /[\x00-\x09\x0b-\x1f\x7f-\x9f\u200b\u2028-\u202e\u2060-\u2069\ufeff]/;
/** A line that goes on with a message begins with a space, or closes a blank: any other would end it, its rest lost. */
const GOES_ON = /^(?:\s|\}|$)/;

/** A message's form, or null when it is not exactly one message made of words, blanks and choices. */
function formOf(key: string, text: string): Form | null {
  if (
    !text
      .split("\n")
      .slice(1)
      .every((line) => GOES_ON.test(line))
  )
    return null;
  const { body } = new FluentResource(`${key} = ${text}`);
  const [message] = body;
  if (
    body.length !== 1 ||
    message.id !== key ||
    message.value === null ||
    Object.keys(message.attributes).length > 0
  )
    return null;
  const form: Form = { blanks: new Set(), choices: new Set() };
  return walk(message.value, form) ? form : null;
}

function walk(pattern: Pattern, form: Form): boolean {
  if (typeof pattern === "string") return !UNSEEN.test(pattern);
  return pattern.every((element: Element) => {
    if (typeof element === "string") return !UNSEEN.test(element);
    if (element.type === "str") return !UNSEEN.test(element.value);
    if (element.type === "num") return true;
    if (element.type === "var") {
      form.blanks.add(element.name);
      return true;
    }
    // Only a choice by one of its blanks: no function, no other message and no term.
    if (element.type !== "select" || element.selector.type !== "var")
      return false;
    const { name } = element.selector;
    form.blanks.add(name);
    return element.variants.every(({ key, value }) => {
      if (key.type === "str" && !PLURALS.has(key.value))
        form.choices.add(`${name} ${key.value}`);
      return walk(value, form);
    });
  });
}

const same = (a: Set<string>, b: Set<string>) =>
  a.size === b.size && [...a].every((one) => b.has(one));

/** Whether a translated message may stand in for the English one. */
export function fits(key: string, english: string, translated: string) {
  const [ours, theirs] = [formOf(key, english), formOf(key, translated)];
  return (
    ours !== null &&
    theirs !== null &&
    same(ours.blanks, theirs.blanks) &&
    same(ours.choices, theirs.choices)
  );
}

export function checked(
  english: Messages,
  translated: Messages,
  keeps: (key: string) => boolean,
): Checked {
  const found: Checked = { used: {}, missing: [], refused: [], kept: [] };
  for (const [key, text] of Object.entries(english)) {
    const theirs = Object.hasOwn(translated, key) ? translated[key] : undefined;
    if (theirs === undefined) found.missing.push(key);
    else if (keeps(key)) found.kept.push(key);
    else if (fits(key, text, theirs)) found.used[key] = theirs;
    else found.refused.push(key);
  }
  return found;
}

/** A language's name as a date or number is written in, or null for one the window doesn't know how to write. */
export function writable(locale: string): string | null {
  try {
    return Intl.getCanonicalLocales(locale)[0] ?? null;
  } catch {
    return null;
  }
}

/** Which way a language is written. */
export function direction(locale: string): "ltr" | "rtl" {
  const known = new Intl.Locale(locale) as Intl.Locale & {
    getTextInfo?: () => { direction?: string };
    textInfo?: { direction?: string };
  };
  const info = known.getTextInfo?.() ?? known.textInfo;
  return info?.direction === "rtl" ? "rtl" : "ltr";
}
