// The example plugin's own page. It asks its own tool through the Companion's door, and draws the answer. Everything it shows is put in
// as text, never as markup, since a repository may be called anything.
"use strict";

const by = (id) => document.getElementById(id);
const MB = 1024 * 1024;

function size(bytes) {
  const words = new Intl.NumberFormat(companion.now.language, {
    maximumFractionDigits: bytes < 10 * MB ? 1 : 0,
  });
  return `${words.format(bytes / MB)} MB`;
}

/** One line of a list: its name (a button where pressing it does something), a bar and its size. */
function line(one, largest, press) {
  const made = document.createElement("li");
  const name = document.createElement(press ? "button" : "span");
  name.textContent = one.name;
  if (press) {
    name.type = "button";
    name.addEventListener("click", press);
  }
  const bar = document.createElement("span");
  bar.className = "bar";
  bar.style.width = `${(100 * one.bytes) / Math.max(1, largest)}%`;
  const words = document.createElement("span");
  words.className = "size";
  words.textContent = size(one.bytes);
  made.append(name, bar, words);
  return made;
}

function draw(list, things, press) {
  const largest = things[0]?.bytes ?? 0;
  by(list).replaceChildren(
    ...things.map((one) => line(one, largest, press && (() => press(one)))),
  );
}

async function measure() {
  by("measure").disabled = true;
  by("said").textContent = "Measuring…";
  try {
    const { data } = await companion.ask("sizes", {
      onprogress: ({ label, step, of }) => {
        by("said").textContent = `${label} (${step} of ${of})`;
      },
    });
    draw("repositories", data.repositories, lookInside);
    by("repositories").hidden = false;
    by("said").textContent =
      "Largest first. Press one to see what takes the room in it.";
  } catch (problem) {
    by("said").textContent = `That did not work: ${problem.message}`;
  }
  by("measure").disabled = false;
}

/** The repository looked into, which is the one written about. */
let shown = null;

async function lookInside({ name }) {
  by("said").textContent = `Looking inside ${name}…`;
  try {
    const { data } = await companion.ask("sizes", {
      report: "inside",
      input: { repository: name },
    });
    by("inside-title").textContent = `Inside ${data.name}`;
    draw("parts", data.parts);
    shown = data.name;
    by("inside").hidden = false;
    by("inside-title").focus();
    by("said").textContent = "Largest first.";
  } catch (problem) {
    by("said").textContent = `That did not work: ${problem.message}`;
  }
}

/** Asks for the job's plan. The Companion shows it, and the answer is given there: this page only hears what it was. */
async function writeDown() {
  by("write").disabled = true;
  by("said").textContent = "Planning…";
  try {
    const began = await companion.plan("sizes", "write", {
      input: { repository: shown },
    });
    by("said").textContent = began
      ? "It is being written. The Companion shows how far it is."
      : "You said no, so nothing was written.";
  } catch (problem) {
    by("said").textContent = `That did not work: ${problem.message}`;
  }
  by("write").disabled = false;
}

by("measure").addEventListener("click", measure);
by("write").addEventListener("click", writeDown);
