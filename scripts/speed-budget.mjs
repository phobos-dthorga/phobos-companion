// How large and how slow the window may get (0.253.0; phobos-rimworld's slice sp-s8), against config/speed-budget.json. Two steps of
// the gate: what is read at every start is the same on every machine, so going over is refused; how soon a page is ready is not, so a
// slow one is only noted ("advisory" in config/gate.json). Its parts are tested by scripts/speed-budget.test.ts.
//
//   node scripts/speed-budget.mjs start    after "vite build": the scripts and styles read at every start
//   node scripts/speed-budget.mjs pages    after the window audit: how soon its pages were ready
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const CONFIG = "config/speed-budget.json";
/** Written by tests/accessibility/page-ready.spec.ts, outside the folder Playwright empties. */
export const PAGES_FILE = "artifacts/page-ready.json";
/** What a raised number leaves for ordinary growth, and the whole figure it is rounded up to. */
const ROOM = 1.05;
const STEP = 5_000;

const KINDS = [
  ["scripts", "script"],
  ["styles", "style"],
];

/** 2855548 as "2,856 kB". */
const kB = (bytes) => `${Math.round(bytes / 1000).toLocaleString("en-AU")} kB`;
const found = (text, pattern) => [...text.matchAll(pattern)].map((m) => m[1]);

/**
 * The built files read at every start: those index.html names, the piece its script then fetches (`main.ts` imports `start`), that
 * piece's styles, and all they import at once. What a page imports when it needs it is no part of the start.
 */
export function startFiles(dist) {
  const text = (name) => readFileSync(join(dist, "assets", name), "utf8");
  const first = found(
    readFileSync(join(dist, "index.html"), "utf8"),
    /(?:src|href)="\/?assets\/([^"]+\.(?:js|css))"/g,
  );
  const files = new Set();
  const take = (name) => {
    if (files.has(name)) return;
    files.add(name);
    if (!name.endsWith(".js")) return;
    for (const next of found(
      text(name),
      /(?:from|import)\s*"\.\/([^"]+\.js)"/g,
    ))
      take(next);
  };
  first.forEach(take);
  for (const entry of first.filter((name) => name.endsWith(".js"))) {
    const body = text(entry);
    found(body, /import\("\.\/([^"]+\.js)"\)/g).forEach(take);
    found(body, /"assets\/([^"]+\.css)"/g).forEach(take);
  }
  if (!files.size || [...files].every((name) => first.includes(name)))
    throw new Error(
      `${join(dist, "index.html")} no longer names a script that fetches the window: how the window is built changed, so mend startFiles in scripts/speed-budget.mjs.`,
    );
  return [...files].map((name) => ({
    name,
    bytes: statSync(join(dist, "assets", name)).size,
  }));
}

/** What the start reads against its budget: the lines to print, and whether it is over. */
export function startReport(files, budget) {
  const lines = [];
  let over = false;
  for (const [kind, word] of KINDS) {
    const of = files.filter(
      ({ name }) => name.endsWith(".css") === (kind === "styles"),
    );
    const bytes = of.reduce((sum, file) => sum + file.bytes, 0);
    const most = budget[kind];
    if (bytes <= most) {
      lines.push(
        `The window reads ${kB(bytes)} of ${word} at every start (${bytes} bytes), ${kB(most - bytes)} under its budget.`,
      );
      continue;
    }
    over = true;
    const next = Math.ceil((bytes * ROOM) / STEP) * STEP;
    lines.push(
      `The window reads ${kB(bytes)} of ${word} at every start (${bytes} bytes), ${kB(bytes - most)} over its budget of ${kB(most)}.`,
      `  Files: ${of.map((file) => `${file.name} ${kB(file.bytes)}`).join(", ")}.`,
      `  If this change brought in a library or something large that one page uses, load it when it is first needed (await import), as charts and diagrams are.`,
      `  If it is the growth of ordinary work, set start.${kind} to ${next} in ${CONFIG}, in this commit, and say why in its message.`,
    );
  }
  return { lines, over };
}

/** How soon pages were ready against what is usual: a page over its number, or one with no number yet, is said. */
export function pagesReport(times, budget) {
  const lines = [];
  let slow = false;
  for (const [page, ms] of Object.entries(times)) {
    const most = budget[page];
    if (most !== undefined && ms <= most) {
      lines.push(`${page}: ready in ${ms} ms, within ${most} ms.`);
      continue;
    }
    slow = true;
    lines.push(
      most === undefined
        ? `${page}: ready in ${ms} ms; it has no number in ${CONFIG} yet.`
        : `${page}: ready in ${ms} ms, over ${most} ms. A busy PC does this too: run the window audit again, and if it stays, look at what this change made the page do before it shows.`,
    );
  }
  return { lines, slow };
}

function main([which]) {
  const budget = JSON.parse(readFileSync(join(ROOT, CONFIG), "utf8"));
  if (which === "start") {
    const dist = join(ROOT, "dist");
    if (!existsSync(join(dist, "index.html")))
      throw new Error(
        "There is no built window to measure. Build it first: node node_modules/vite/bin/vite.js build",
      );
    const { lines, over } = startReport(startFiles(dist), budget.start);
    console.log(lines.join("\n"));
    return over ? 1 : 0;
  }
  if (which === "pages") {
    const file = join(ROOT, PAGES_FILE);
    if (!existsSync(file)) {
      console.log("No page times yet: the window audit writes them.");
      return 0;
    }
    const { lines, slow } = pagesReport(
      JSON.parse(readFileSync(file, "utf8")),
      budget.pagesReadyMs,
    );
    console.log(lines.join("\n"));
    return slow ? 1 : 0;
  }
  console.error("usage: node scripts/speed-budget.mjs start|pages");
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (failure) {
    console.error(failure.message);
    process.exitCode = 2;
  }
}
