import { t } from "../i18n/runtime";
import { formatDay } from "../shell/dates";
import type { Line, Sure, Tone, Values } from "./types";

type Args = Record<string, string | number>;
type Said = { key: string; args?: (values: Values) => Args };

const text = (value: Values[string] | undefined) =>
  value === undefined || Array.isArray(value) ? "" : String(value);
const count = (value: Values[string] | undefined) => Number(value) || 0;

/** A statement's own values, as its message takes them: text and numbers as they are, yes or no as words, and no lists. */
function plain(values: Values): Args {
  const found: Args = {};
  for (const [name, value] of Object.entries(values))
    if (typeof value === "boolean") found[name] = value ? "yes" : "no";
    else if (!Array.isArray(value)) found[name] = value;
  return found;
}

/** "D'thorga Boats 1.2.0", or "none" where the record names neither. */
const made = (values: Values) => ({
  made: `${text(values.product)} ${text(values.version)}`.trim() || "none",
});

const day = (name: string) => (values: Values) => ({
  day: formatDay(text(values[name])),
});

/** How many others beside the one named. */
const others = (name: string) => (values: Values) => ({
  more: Math.max(0, count(values[name]) - 1),
});

const capped = (values: Values) => ({
  capped: count(values.every) > count(values.kept) ? "yes" : "no",
});

const unread = (values: Values) => ({
  unread: count(values.workshop) < 0 ? "yes" : "no",
});

/** What was done just before an error, each part in words of its own. */
function before(values: Values): Args {
  const parts = [
    count(values.installs) > 0 &&
      t("known-before-installed", { names: text(values.names) }),
    count(values.lists) > 0 &&
      t("known-before-lists", { count: count(values.lists) }),
    count(values.workshop) > 0 &&
      t("known-before-workshop", {
        count: count(values.workshop),
        names: text(values.updates),
      }),
  ];
  return { parts: parts.filter(Boolean).join("; "), ...unread(values) };
}

/** Which of our mods need another author's, and which tie in with it. */
function tied(values: Values): Args {
  const parts = [
    count(values.needCount) > 0 &&
      t("known-mod-needs", {
        names: text(values.needs),
        count: count(values.needCount),
      }),
    count(values.optionalCount) > 0 &&
      t("known-mod-optional", {
        names: text(values.optional),
        count: count(values.optionalCount),
      }),
  ];
  return { parts: parts.filter(Boolean).join("; ") };
}

const percent = (value: Values[string] | undefined) => count(value).toFixed(2);

/** The window's words for each kind of statement. A kind that is not here is told in the kit's own words. */
const WORDS: Record<string, Said> = {
  "row-not-in-game": { key: "known-row-not-in-game" },
  "row-not-installed": { key: "known-row-not-installed" },
  "row-ready": { key: "known-row-ready" },
  "row-in-game": { key: "known-row-in-game" },
  "row-code-changed": {
    key: "known-row-code-changed",
    args: others("things"),
  },
  "row-code-same": { key: "known-row-code-same", args: others("count") },
  "row-seen-ask": { key: "known-row-seen-ask", args: made },
  "row-seen": { key: "known-row-seen", args: made },
  "row-not-seen": { key: "known-row-not-seen" },
  "row-failed": { key: "known-row-failed" },
  "row-no-failure": { key: "known-row-no-failure" },
  "row-slice": { key: "known-row-slice" },
  "row-entry": { key: "known-row-entry" },
  "row-version": { key: "known-row-version" },
  "version-not-in-game": { key: "known-version-not-in-game" },
  "version-not-installed": { key: "known-version-not-installed" },
  "version-in-game": {
    key: "known-version-in-game",
    args: (values) => ({
      same: values.have === values.version ? "yes" : "no",
    }),
  },
  "version-loaded": { key: "known-version-loaded" },
  "version-not-loaded": { key: "known-version-not-loaded" },
  "version-rows-wait": { key: "known-version-rows-wait" },
  "version-rows-passed": { key: "known-version-rows-passed" },
  "version-rows-settled": { key: "known-version-rows-settled" },
  "version-no-rows": { key: "known-version-no-rows" },
  "version-new-errors": { key: "known-version-new-errors", args: capped },
  "version-other-errors": { key: "known-version-other-errors", args: capped },
  "version-clean-run": { key: "known-version-clean-run" },
  "version-settings": { key: "known-version-settings" },
  "version-settings-seen": { key: "known-version-settings-seen" },
  "version-no-settings": { key: "known-version-no-settings" },
  "version-cost": {
    key: "known-version-cost",
    args: (values) => ({
      before: percent(values.before),
      after: percent(values.after),
    }),
  },
  "version-never-up": { key: "known-version-never-up" },
  "version-not-up": { key: "known-version-not-up" },
  "version-up": { key: "known-version-up" },
  "fault-new": { key: "known-fault-new", args: made },
  "fault-since": { key: "known-fault-since", args: day("run") },
  "fault-before": { key: "known-fault-before", args: before },
  "fault-before-nothing": {
    key: "known-fault-before-nothing",
    args: unread,
  },
  "fault-version": { key: "known-fault-version" },
  "fault-mod": {
    key: "known-fault-mod",
    args: (values) => ({ more: count(values.others) }),
  },
  "fault-our-code": { key: "known-fault-our-code" },
  "fault-code-changed": {
    key: "known-fault-code-changed",
    args: day("last"),
  },
  "fault-not-our-code": { key: "known-fault-not-our-code" },
  "fault-patched": { key: "known-fault-patched" },
  "fault-known": { key: "known-fault-known" },
  "fault-not-known": { key: "known-fault-not-known" },
  "mod-update-touched": { key: "known-mod-update-touched" },
  "mod-update-clear": { key: "known-mod-update-clear" },
  "mod-in-errors": { key: "known-mod-in-errors" },
  "mod-not-in-errors": { key: "known-mod-not-in-errors" },
  "mod-patched": { key: "known-mod-patched" },
  "mod-tied": { key: "known-mod-tied", args: tied },
  "mod-not-joined": { key: "known-mod-not-joined" },
};

/** What a statement says. What can't be told says why; a kind this window has no words for is told in the kit's own. */
export function wordsOf(line: Line): string {
  const said = WORDS[line.kind];
  if (said)
    return t(said.key, { ...plain(line.values), ...said.args?.(line.values) });
  const why = text(line.values.why);
  if (line.sure === "unknown" && why)
    return t("known-cant-tell", { why: why.replace(/\.$/, "") });
  return line.words;
}

/** Lines too long for a list, in fewer words there: the full account keeps every one of them. */
const SHORTER: Record<string, string> = {
  "fault-start-unknown": "known-line-fault-start",
};

/** What a line says in a list. */
export function lineWords(line: Line): string {
  const shorter = SHORTER[line.kind];
  return shorter ? t(shorter) : wordsOf(line);
}

const SURE: Partial<Record<Sure, string>> = {
  time: "known-sure-time",
  name: "known-sure-name",
};

/** The small mark on a statement that is not exact; none on an exact one, or on one that says it can't tell. */
export function sureMark(line: Line): string | null {
  const key = SURE[line.sure];
  return key ? t(key) : null;
}

/** A shape for each tone, beside the words that say the same. */
export const TONE_MARKS: Record<Tone, string> = {
  plain: "·",
  look: "◇",
  good: "✓",
  warn: "⚠",
};

/** A tone this window does not know is drawn plain. */
export const toneOf = (line: Line): Tone =>
  line.tone in TONE_MARKS ? line.tone : "plain";

/** What a mod's line says in a row of the Mod list, where a row is one choice and a sentence would not fit. */
const SHORT_MOD: Record<string, string> = {
  "mod-update-touched": "modlist-known-touched",
  "mod-in-errors": "modlist-known-errors",
};

export const shortModWords = (line: Line): string =>
  SHORT_MOD[line.kind] ? t(SHORT_MOD[line.kind]) : lineWords(line);
