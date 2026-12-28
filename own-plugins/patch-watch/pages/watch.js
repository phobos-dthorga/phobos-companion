// The page of D'thorga Patch Watch. It asks its own tool through the Companion's door and draws the answer as text. Its one change, Mark as read, is a job
// the Companion shows as a plan for you to approve.
"use strict";

const by = (id) => document.getElementById(id);

const SAID = {
  waiting: "Waiting",
  "sign-found": "A sign appeared",
  updated: "Updated since last checked",
  "not-installed": "Not on this PC",
};
const CLASS = {
  "sign-found": "warning",
  updated: "warning",
  "not-installed": "muted",
};

function make(name, text, more = {}) {
  const made = document.createElement(name);
  if (text !== undefined && text !== null) made.textContent = text;
  return Object.assign(made, more);
}

function say(text) {
  by("said").textContent = text;
}

async function mark(repository, w) {
  if (busy) return;
  say(`Planning to mark ${w.name}'s watch as read…`);
  try {
    const planned = await companion.plan("watch", "mark", {
      input: { repository, id: w.id },
    });
    if (planned) {
      say("Marked as read.");
      await look();
    } else say("Nothing was changed.");
  } catch (problem) {
    say(`That did not work: ${problem.message}`);
  }
}

function line(w, repository) {
  const item = make("li");
  const head = make("p");
  head.append(make("strong", w.name), `: ${SAID[w.state] || w.state}`);
  item.append(head);
  item.append(make("p", `Waits for: ${w.waitsFor}`));
  if (w.retiresAs)
    item.append(
      make("p", `Then becomes: ${w.retiresAs}`, { className: "muted" }),
    );
  item.append(make("p", `Ours: ${w.ours}`, { className: "muted" }));
  item.append(
    make(
      "p",
      `Checked ${w.checked}` +
        (w.changed ? `; the mod last changed ${w.changed}` : "") +
        ".",
      {
        className: CLASS[w.state] || "muted",
      },
    ),
  );
  for (const s of w.signs || []) {
    if (s.found.length)
      item.append(
        make(
          "p",
          `Sign, ${s.kind} with "${s.contains}": ${s.found.join(", ")}`,
          { className: "warning" },
        ),
      );
  }
  if (w.state === "sign-found" || w.state === "updated") {
    const button = make("button", "Mark as read", { type: "button" });
    button.setAttribute(
      "aria-label",
      `Mark as read: ${w.name}'s watch, ${w.waitsFor}`,
    );
    button.addEventListener("click", () => mark(repository, w));
    item.append(button);
  }
  return item;
}

let busy = false;
async function look() {
  if (busy) return;
  busy = true;
  document.body.setAttribute("aria-busy", "true");
  say("Reading your watches…");
  try {
    const answer = await companion.ask("watch", { report: "look" });
    const repos = answer.data.repositories;
    const parts = [];
    let count = 0;
    let read = 0;
    for (const repo of repos) {
      if (!repo.watches.length && !repo.wrong) continue;
      const part = make("section");
      part.append(make("h2", repo.name));
      if (repo.wrong)
        part.append(make("p", repo.wrong, { className: "problem" }));
      const list = make("ul", undefined, { className: "lines" });
      list.append(...repo.watches.map((w) => line(w, repo.name)));
      part.append(list);
      parts.push(part);
      count += repo.watches.length;
      read += repo.watches.filter(
        (w) => w.state === "sign-found" || w.state === "updated",
      ).length;
    }
    by("repositories").replaceChildren(...parts);
    by("shown").hidden = false;
    say(
      count === 0
        ? "No repository you allowed has a config/patch-watch.json yet."
        : read
          ? `${read} of ${count} watched patches to read.`
          : `${count} watched patches, all waiting.`,
    );
  } catch (problem) {
    say(`That did not work: ${problem.message}`);
  } finally {
    busy = false;
    document.body.removeAttribute("aria-busy");
  }
}

by("refresh").addEventListener("click", look);
companion.ready.then(look);
