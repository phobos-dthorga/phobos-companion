// The page of D'thorga Mod Review. It asks its own tool through the Companion's door and draws the answers. Everything it shows is put
// in as text, never as markup. It changes nothing in the game: Accept is a job, shown whole by the Companion before the yes.
"use strict";

const by = (id) => document.getElementById(id);

/** What the tool last answered, and the game shown. */
let data = { games: [] };
let game = null;

const KINDS = {
  "new-on": "New, switched on",
  "new-off": "New, switched off",
  "switched-on": "Switched on",
  "switched-off": "Switched off",
  updated: "Updated on Steam",
  removed: "Gone from this PC",
};

function make(name, text, more = {}) {
  const made = document.createElement(name);
  if (text !== undefined && text !== null) made.textContent = text;
  return Object.assign(made, more);
}

function say(text) {
  by("said").textContent = text;
}

let busy = false;
async function doing(words, act) {
  if (busy) {
    say("Wait until this is done.");
    return undefined;
  }
  busy = true;
  document.body.setAttribute("aria-busy", "true");
  say(words);
  try {
    return await act(({ label, step, of }) => {
      if (label) say(of ? `${label} (${step} of ${of})` : label);
    });
  } catch (problem) {
    say(`That did not work: ${problem.message}`);
    return undefined;
  } finally {
    busy = false;
    document.body.removeAttribute("aria-busy");
  }
}

async function look(words = "Looking at your games…", report = "look") {
  const input = report === "steam" ? { game: game?.game } : null;
  const answer = await doing(words, (onprogress) =>
    companion.ask("review", { report, input, onprogress }),
  );
  if (!answer) return;
  if (report === "steam") {
    const fresh = answer.data.games[0];
    data.games = data.games.map((one) =>
      one.game === fresh?.game ? fresh : one,
    );
  } else {
    data = answer.data;
  }
  const names = data.games.map((one) => one.name);
  by("game").replaceChildren(...names.map((name) => new Option(name)));
  by("which").hidden = names.length < 2;
  if (names.length === 0) {
    by("shown").hidden = true;
    say(
      "None of your games can be reviewed yet: the tools read RimWorld's and Project Zomboid's mods. Allow a game in the plugin's settings.",
    );
    return;
  }
  const now =
    data.games.find((one) => one.game === game?.game) ?? data.games[0];
  by("game").value = now.name;
  show(now);
}

/** The Steam update time, as a day the person reads. */
function day(seconds) {
  return seconds
    ? new Date(seconds * 1000).toLocaleDateString(
        companion.now?.language || undefined,
      )
    : "";
}

function line(change) {
  const item = make("li");
  const head = make("p");
  head.append(make("strong", change.name), ` (${change.id})`);
  if (change.updated) head.append(`, Steam update ${day(change.updated)}`);
  item.append(head);
  if (change.steam && change.steam.exists === false) {
    item.append(make("p", "Gone from Steam.", { className: "problem" }));
  }
  const code = change.harmony;
  if (code && code.patches) {
    item.append(
      make(
        "p",
        `Harmony: ${code.patches} patches` +
          (code.shared.length
            ? `, ${code.shared.length} on methods yours patch`
            : "") +
          ".",
        { className: "muted" },
      ),
    );
    for (const shared of code.shared.slice(0, 20)) {
      item.append(
        make(
          "p",
          `${shared.target}: its ${shared.kind}` +
            (shared.canSkip ? " may skip the original" : "") +
            ` (yours: ${shared.ours.join(", ")})`,
          { className: shared.canSkip ? "warning" : "muted" },
        ),
      );
    }
  }
  if (change.defs && !change.defs.error) item.append(...defsOf(change.defs));
  if (change.kind !== "removed") {
    if (change.health.length === 0)
      item.append(make("p", "Nothing found.", { className: "muted" }));
    for (const problem of change.health) {
      item.append(make("p", problem.title, { className: problem.severity }));
      if (problem.why)
        item.append(make("p", problem.why, { className: "muted" }));
    }
  }
  return item;
}

const MOST = 10; // rows of one kind shown under a mod; the rest are counted

/** What a list holds, the first few named and the rest counted. */
function some(rows, words) {
  const shown = rows.slice(0, MOST).map(words).join("; ");
  return rows.length > MOST
    ? `${shown}; and ${rows.length - MOST} more`
    : shown;
}

/** A mod's Defs, XML patches, ties and hints (kit 1.217.0 and 1.218.0): each a line of text. */
function defsOf(found) {
  const lines = [];
  const add = (text, className = "muted") =>
    lines.push(make("p", text, { className }));
  add(
    `Defs: ${found.defs}, XML patches: ${found.patches}` +
      (found.replaces ? `, replaces ${found.replaces} of mods before it` : "") +
      "." +
      (found.tied ? " Already tied in by yours." : ""),
  );
  if (found.clashes.length)
    add(
      "Defs yours define too: " +
        some(
          found.clashes,
          (c) => `${c.def} (${c.ours}; ${c.wins ? "its" : "yours"} loads)`,
        ),
      "warning",
    );
  if (found.patchesOurs.length)
    add(
      "It patches yours: " +
        some(
          [...new Set(found.patchesOurs.map((x) => `${x.def} (${x.ours})`))],
          (x) => x,
        ),
      "warning",
    );
  if (found.oursPatch.length)
    add(
      "Yours patch it: " +
        some(
          [...new Set(found.oursPatch.map((x) => `${x.def} (${x.ours})`))],
          (x) => x,
        ),
    );
  if (found.patched && found.patched.defs)
    add(
      found.patched.seen
        ? `The game last wrote ${found.patched.seen} of its ${found.patched.defs} Defs.`
        : "The game has not written its Defs yet: it was off when the patched-Defs file was last written.",
    );
  if (found.readsByName?.length)
    add(
      "Your code reads by name: " +
        some(found.readsByName, (r) => `${r.type} (${r.where})`),
    );
  for (const n of found.namesakes || []) {
    const said = n.handled
      ? "your code reads it too"
      : n.checked
        ? `checked: ${n.checked}`
        : `your code at ${n.where}`;
    add(
      `Namesake: ${n.type}, a copy of ${n.ours.join(", ")} (${said}).`,
      n.handled || n.checked ? "muted" : "warning",
    );
  }
  for (const hint of found.topics || [])
    add(`Hint, ${hint.topic}: ${hint.why}.`);
  if (found.usesOurs?.length)
    add("Hint, yours: names " + some(found.usesOurs, (x) => x) + ".");
  return lines;
}

function show(one) {
  game = one;
  by("shown").hidden = false;
  if (one.wrong) {
    say(`${one.name} can't be read: ${one.wrong}`);
    by("kinds").replaceChildren();
    return;
  }
  const count = Object.entries(one.counts)
    .filter(([kind]) => kind !== "removed")
    .reduce((sum, [, n]) => sum + n, 0);
  say(
    count
      ? `${count} mods to review in ${one.name}.`
      : `Nothing to review in ${one.name}.`,
  );
  by("since").textContent =
    `Since ${(one.since || "").slice(0, 10)}, in ${one.list_label || "no list"}.`;
  by("notes").replaceChildren(...one.notes.map((note) => make("li", note)));
  const parts = [];
  for (const [kind, label] of Object.entries(KINDS)) {
    const rows = one.changes.filter((change) => change.kind === kind);
    if (rows.length === 0) continue;
    const part = make("section");
    part.append(make("h2", `${label} (${rows.length})`));
    part.append(make("ul", undefined, { className: "lines" }));
    part.lastChild.append(...rows.map(line));
    parts.push(part);
  }
  if (one.replaced?.length) {
    const part = make("section");
    part.append(
      make(
        "h2",
        `Read by name, but gone once XML patches ran (${one.replaced.length})`,
      ),
    );
    part.append(make("ul", undefined, { className: "lines" }));
    part.lastChild.append(
      ...one.replaced.map((r) =>
        make(
          "li",
          `${r.type}: in the Defs of ${r.writtenBy.join(", ")}, read at ${r.where}.`,
        ),
      ),
    );
    parts.push(part);
  }
  by("kinds").replaceChildren(...parts);
  by("ours").textContent = one.ours?.length
    ? `Your own mods, not judged here: ${one.ours.map((o) => o.name).join(", ")}.`
    : "";
}

async function accept() {
  if (!game) return;
  const planned = await doing("Planning…", () =>
    companion.plan("review", "accept", { input: { game: game.game } }),
  );
  if (planned) await look("Looking again…");
  else if (planned === null) say("Nothing was changed.");
}

by("game").addEventListener("change", () => {
  const now = data.games.find((one) => one.name === by("game").value);
  if (now) show(now);
});
by("refresh").addEventListener("click", () => look("Looking again…"));
by("steam").addEventListener("click", () => look("Asking Steam…", "steam"));
by("accept").addEventListener("click", accept);

companion.ready.then(() => look());
