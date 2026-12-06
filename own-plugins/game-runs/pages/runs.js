// The page of D'thorga Game Runs. It asks its own tool through the Companion's door and draws the answers. Everything it shows is put
// in as text, never as markup. It starts no game: Accept, Flag and Put in docs are jobs, shown whole by the Companion before the yes.
"use strict";

const by = (id) => document.getElementById(id);

/** What the tool last answered, the repository shown, its screens kind, and the screen open in the comparison. */
let data = { repositories: [] };
let repository = null;
let kind = null;
let open = null;
const chosen = new Set();

const CHANGED = [
  "new",
  "changed, code changed",
  "changed, code did not",
  "passed over",
  "not taken",
];
const WORDS = {
  new: "New: nothing accepted yet",
  same: "As accepted",
  "changed, code changed": "Changed, and its code changed",
  "changed, code did not": "Changed, but its code did not",
  "passed over": "Passed over",
  "not taken": "Not taken",
};

function make(name, text, more = {}) {
  const made = document.createElement(name);
  if (text !== undefined && text !== null) made.textContent = text;
  return Object.assign(made, more);
}

function button(text, press, label) {
  const made = make("button", text, { type: "button" });
  if (label) made.setAttribute("aria-label", label);
  made.addEventListener("click", press);
  return made;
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

async function look(words = "Looking at your repositories…") {
  const answer = await doing(words, (onprogress) =>
    companion.ask("runs", { report: "look", onprogress }),
  );
  if (!answer) return;
  data = answer.data;
  const names = data.repositories.map((one) => one.name);
  by("repository").replaceChildren(...names.map((name) => new Option(name)));
  by("which").hidden = names.length < 2;
  if (names.length === 0) {
    by("shown").hidden = true;
    say(
      "None of your repositories lists game runs yet. It needs a file config/game-runs.json: a session can write it.",
    );
    return;
  }
  const now =
    data.repositories.find((one) => one.name === repository?.name) ??
    data.repositories[0];
  by("repository").value = now.name;
  show(now);
}

/** A time as the person reads one, in their own time zone. */
function when(text) {
  const at = new Date(text);
  return Number.isNaN(at.getTime())
    ? text
    : at.toLocaleString(companion.now?.language || undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
}

function percent(share) {
  return share === null || share === undefined
    ? ""
    : `${(share * 100).toFixed(share < 0.01 ? 2 : 1)}% of it differs`;
}

function show(now) {
  repository = now;
  by("shown").hidden = false;
  if (now.wrong) {
    say(`${now.name} can't be read: ${now.wrong}`);
  } else {
    const found = now.runs.reduce((sum, run) => sum + run.findings.length, 0);
    say(
      found
        ? `${now.name}: the game found ${found} problem(s) of ours.`
        : `${now.name}: nothing of ours was found.`,
    );
  }
  by("runs").replaceChildren(
    ...now.runs.map((run) => {
      const item = make("li");
      item.append(
        make(
          "p",
          `${run.kind}, with ${run.mods === "ours" ? "our mods alone" : "your whole list"}: ${run.state} (${run.why})`,
        ),
        make(
          "p",
          run.finished
            ? `Last run ${when(run.finished)}: ${run.findings.length} finding(s), ${run.otherErrors} error(s) of other mods, ${run.loaded ?? "?"} mods loaded.`
            : "It has never run.",
          { className: "muted" },
        ),
      );
      for (const finding of run.findings.slice(0, 10)) {
        item.append(
          make(
            "p",
            `${finding.level} ×${finding.count}: ${finding.headline}${finding.mods.length ? ` [${finding.mods.join(", ")}]` : ""}`,
          ),
        );
      }
      return item;
    }),
  );
  kind = now.kinds[0] ?? null;
  by("screens-part").hidden = !kind;
  if (kind) drawScreens();
}

function drawScreens() {
  const counts = {};
  for (const screen of kind.screens)
    counts[screen.state] = (counts[screen.state] ?? 0) + 1;
  by("screens-about").textContent = kind.finished
    ? `Last taken ${when(kind.finished)}, on a copy of ${kind.save || "no save"}${kind.loaded ? "" : " (it did NOT load)"}. ` +
      Object.entries(counts)
        .map(
          ([state, count]) =>
            `${count} ${(WORDS[state] ?? state).toLowerCase()}`,
        )
        .join(", ") +
      "."
    : "No pictures yet: the screens run has not run.";
  const onlyChanged = by("only-changed").checked;
  const shown = kind.screens.filter(
    (screen) => !onlyChanged || CHANGED.includes(screen.state) || screen.flag,
  );
  by("screens").replaceChildren(
    ...shown.map((screen) => {
      const item = make("li", undefined, {
        className:
          screen.state === "changed, code did not" || screen.flag ? "odd" : "",
      });
      const box = make("input", undefined, {
        type: "checkbox",
        checked: chosen.has(screen.key),
        disabled: !screen.hasPicture,
      });
      box.addEventListener("change", () =>
        box.checked ? chosen.add(screen.key) : chosen.delete(screen.key),
      );
      const label = make("label");
      label.append(box, document.createTextNode(` ${screen.title}`));
      item.append(
        label,
        make("p", WORDS[screen.state] ?? screen.state, { className: "state" }),
      );
      if (screen.difference)
        item.append(
          make("p", percent(screen.difference), { className: "muted" }),
        );
      if (screen.why)
        item.append(make("p", screen.why, { className: "muted" }));
      if (screen.flag)
        item.append(
          make(
            "p",
            `Flagged${screen.flag.words ? `: ${screen.flag.words}` : ""}`,
          ),
        );
      if (screen.hasPicture || screen.hasAccepted)
        item.append(
          button("Look", () => compare(screen), `Look at ${screen.title}`),
        );
      return item;
    }),
  );
  if (shown.length === 0)
    by("screens").append(make("li", "Every screen is as you accepted it."));
}

async function picture(screen, which) {
  const answer = await companion.ask("runs", {
    report: "picture",
    input: {
      repository: repository.name,
      kind: kind.kind,
      key: screen.key,
      which,
    },
  });
  return answer?.data?.shown ?? null;
}

let flicked = false;
async function compare(screen) {
  open = screen;
  flicked = false;
  by("compare-title").textContent = screen.title;
  by("compare-about").textContent = [
    WORDS[screen.state] ?? screen.state,
    percent(screen.difference),
  ]
    .filter(Boolean)
    .join(". ");
  by("flag-words").value = screen.flag?.words ?? "";
  const pictures = await doing("Fetching its pictures…", async () => ({
    now: screen.hasPicture ? await picture(screen, "now") : null,
    accepted: screen.hasAccepted ? await picture(screen, "accepted") : null,
  }));
  if (!pictures) return;
  say("");
  open.pictures = pictures;
  by("left").src = pictures.now ?? pictures.accepted ?? "";
  by("left").alt = `${screen.title}, ${pictures.now ? "last run" : "accepted"}`;
  by("left-caption").textContent = pictures.now ? "Last run" : "Accepted";
  by("right").src = pictures.accepted ?? "";
  by("right").alt = `${screen.title}, accepted`;
  by("right-figure").hidden = !pictures.now || !pictures.accepted;
  by("flick").hidden = !pictures.now || !pictures.accepted;
  by("flag").disabled = !screen.hasPicture;
  by("compare").showModal();
}

function flick() {
  if (!open?.pictures?.now || !open.pictures.accepted) return;
  flicked = !flicked;
  by("left").src = flicked ? open.pictures.accepted : open.pictures.now;
  by("left-caption").textContent = flicked ? "Accepted" : "Last run";
  by("flick").textContent = flicked
    ? "Show the last run"
    : "Show the accepted one";
}

async function job(name, input, words) {
  const planned = await doing(words, () =>
    companion.plan("runs", name, { input }),
  );
  if (planned) await look("Looking again…");
  else if (planned === null) say("Nothing was changed.");
}

by("repository").addEventListener("change", () => {
  const now = data.repositories.find(
    (one) => one.name === by("repository").value,
  );
  chosen.clear();
  if (now) show(now);
});
by("only-changed").addEventListener("change", () => kind && drawScreens());
by("refresh").addEventListener("click", () => look("Looking again…"));
by("accept-chosen").addEventListener("click", () => {
  if (chosen.size === 0) return say("Tick the screens to accept first.");
  job(
    "review",
    { repository: repository.name, kind: kind.kind, accept: [...chosen] },
    "Planning…",
  ).then(() => chosen.clear());
});
by("publish").addEventListener("click", () =>
  job("publish", { repository: repository.name, kind: kind.kind }, "Planning…"),
);
by("flick").addEventListener("click", flick);
by("close").addEventListener("click", () => by("compare").close());
by("flag").addEventListener("click", () => {
  const screen = open;
  by("compare").close();
  job(
    "review",
    {
      repository: repository.name,
      kind: kind.kind,
      flags: [{ key: screen.key, words: by("flag-words").value }],
    },
    "Planning…",
  );
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && by("compare").open) {
    event.preventDefault();
    by("compare").close();
  }
});

companion.ready.then(() => look());
