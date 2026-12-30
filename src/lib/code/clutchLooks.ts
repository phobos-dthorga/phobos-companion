import { seedOf } from "../shell/drawing";

/**
 * What each section of a changelog looks like on a shell (0.241.0): a pattern and a colour together, so neither carries the meaning
 * alone. The words most changelogs use have looks of their own; any other word a repository writes gets one that stays the same.
 */
export type Pattern =
  | "scale"
  | "diamond"
  | "keel"
  | "socket"
  | "pearl"
  | "chevron"
  | "ring"
  | "flute"
  | "hex"
  | "brick"
  | "wave"
  | "twist"
  | "star"
  | "dash"
  | "net"
  | "petal"
  | "plain";

/** Every colour is a role of the theme, or a role's own hue turned a little, so a chosen theme colours the shells too. */
export const COLOURS = {
  leaf: "var(--colour-success)",
  sea: "var(--colour-observed)",
  gold: "var(--colour-accent)",
  ember: "oklch(from var(--colour-risk) l c calc(h - 8))",
  violet: "var(--colour-comparison)",
  sky: "oklch(from var(--colour-comparison) l c calc(h - 48))",
  rose: "oklch(from var(--colour-comparison) l c calc(h + 48))",
  lime: "oklch(from var(--colour-accent) l c calc(h + 38))",
  stone: "var(--colour-text-muted)",
} as const;

export type Colour = keyof typeof COLOURS;
export type Look = { pattern: Pattern; colour: Colour };

const KNOWN: Record<string, Look> = {
  "": { pattern: "plain", colour: "stone" },
  added: { pattern: "scale", colour: "leaf" },
  changed: { pattern: "diamond", colour: "sea" },
  fixed: { pattern: "keel", colour: "gold" },
  removed: { pattern: "socket", colour: "ember" },
  deprecated: { pattern: "wave", colour: "ember" },
  security: { pattern: "brick", colour: "gold" },
  "save compatibility": { pattern: "pearl", colour: "violet" },
  "for modders": { pattern: "chevron", colour: "sky" },
  "compatibility and limits": { pattern: "ring", colour: "rose" },
  compatibility: { pattern: "twist", colour: "rose" },
  balance: { pattern: "flute", colour: "lime" },
  dependencies: { pattern: "hex", colour: "ember" },
};

/** What is left for words nobody foresaw: no known section has one of these patterns. */
const SPARE_PATTERNS: Pattern[] = ["star", "dash", "net", "petal"];
const SPARE_COLOURS: Colour[] = [
  "sky",
  "rose",
  "leaf",
  "gold",
  "violet",
  "sea",
  "ember",
  "lime",
];

const wordOf = (section: string) => section.trim().toLowerCase();

/**
 * The look of each of these sections. Given every section a changelog uses, a section keeps its look from page to page, and no two
 * share one while any is left.
 */
export function looksOf(sections: Iterable<string>): Map<string, Look> {
  const found = new Map<string, Look>();
  const taken = new Set<string>();
  const words = [...new Set(sections)].sort((a, b) => (a < b ? -1 : 1));
  for (const word of words) {
    // Its own words only: every object also answers to "constructor".
    const key = wordOf(word);
    if (Object.hasOwn(KNOWN, key)) found.set(word, KNOWN[key]!);
  }
  // Then the patterns of the known sections this changelog does not have.
  const used = new Set([...found.values()].map((look) => look.pattern));
  const patterns = [
    ...SPARE_PATTERNS,
    ...Object.values(KNOWN)
      .map((look) => look.pattern)
      .filter((pattern) => pattern !== "plain" && !used.has(pattern)),
  ];
  const spare = SPARE_COLOURS.flatMap((colour, i) =>
    patterns.map((_, k) => ({
      pattern: patterns[(i + k) % patterns.length]!,
      colour,
    })),
  );
  for (const word of words) {
    if (found.has(word)) continue;
    const from = seedOf(wordOf(word)) % spare.length;
    const inTurn = spare.map((_, i) => spare[(from + i) % spare.length]!);
    const look =
      // A pattern of its own first, one no known section has while any is left, then a colour of its own.
      inTurn.find(
        (one) =>
          SPARE_PATTERNS.includes(one.pattern) && !taken.has(one.pattern),
      ) ??
      inTurn.find((one) => !taken.has(one.pattern)) ??
      inTurn.find((one) => !taken.has(`${one.pattern} ${one.colour}`)) ??
      inTurn[0]!;
    taken.add(look.pattern).add(`${look.pattern} ${look.colour}`);
    found.set(word, look);
  }
  return found;
}
