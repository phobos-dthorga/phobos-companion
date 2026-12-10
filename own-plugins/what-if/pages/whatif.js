// The page of D'thorga What If. It asks its own tool through the Companion's door and draws the answer as text and simple line
// charts. A run starts on a press, not on every slider move: each takes a few seconds. Its one change, Keep as mine, is a job the
// Companion shows as a plan for you to approve.
"use strict";

const by = (id) => document.getElementById(id);
const SVG = "http://www.w3.org/2000/svg";

function make(name, text, more = {}) {
  const made = document.createElement(name);
  if (text !== undefined && text !== null) made.textContent = text;
  return Object.assign(made, more);
}

function drawn(name, attributes = {}) {
  const made = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes))
    made.setAttribute(key, String(value));
  return made;
}

function say(text) {
  by("said").textContent = text;
}

const number = (value) =>
  value === null || value === undefined
    ? "-"
    : Number.isInteger(value)
      ? String(value)
      : String(Number(value.toPrecision(6)));
const percent = (value) =>
  value === null || value === undefined
    ? "-"
    : `${value >= 0 ? "+" : ""}${(value * 100).toFixed(1)}%`;

let repositories = [];
let current = null; // { repository, replay, words }
let rows = []; // the figures, as the tool gave them
let busy = false;

function chosen() {
  return current
    ? { repository: current.repository, replay: current.replay.name }
    : null;
}

async function working(text, action) {
  if (busy) return;
  busy = true;
  document.body.setAttribute("aria-busy", "true");
  for (const id of ["read", "run", "reset", "keep", "give-back", "replay"])
    by(id).disabled = true;
  say(text);
  try {
    await action();
  } catch (problem) {
    say(`That did not work: ${problem.message}`);
  } finally {
    busy = false;
    document.body.removeAttribute("aria-busy");
    for (const id of ["read", "run", "reset", "keep", "give-back", "replay"])
      by(id).disabled = false;
    showKeep();
  }
}

// ---- The past ----

function showPast(history, replay) {
  if (!history) {
    by("past").textContent =
      `Nothing read yet. Read the newest save to run ${replay.title} over its whole past.`;
    return;
  }
  const facts = history.facts.map(([label, value]) => `${label}: ${value}`);
  by("past").textContent =
    `${number(history.places)} ${replay.place}s over ${number(history.periods)} ${replay.period}s, ` +
    `${history.first} to ${history.last}, read ${(history.read || "").replace("T", " ").replace("+00:00", " UTC")}. ` +
    facts.join("; ");
}

// ---- Figures as sliders ----

function stepsOf(row) {
  const all = new Set([...row.steps, row.default, row.now]);
  return [...all].sort((a, b) => a - b);
}

function figureLine(row) {
  const steps = stepsOf(row);
  const item = make("div", undefined, { className: "figure" });
  const id = `figure-${row.name}`;
  const label = make("label", row.label, { htmlFor: id });
  const slider = make("input", undefined, {
    type: "range",
    id,
    min: 0,
    max: steps.length - 1,
    step: 1,
    value: steps.indexOf(row.now),
  });
  slider.dataset.name = row.name;
  // The slider says its own value (aria-valuetext), so the number beside it is for the eye only: an <output> would be a second,
  // live, announcement of every move.
  const out = make("span", number(row.now));
  out.setAttribute("aria-hidden", "true");
  const describe = () => {
    const value = steps[Number(slider.value)];
    const outside =
      value < row.steps[0] || value > row.steps[row.steps.length - 1];
    slider.setAttribute(
      "aria-valuetext",
      `${number(value)}${outside ? ", outside the range tried" : ""}`,
    );
    out.textContent = number(value);
    out.className = value !== row.now ? "value changed" : "value";
  };
  slider.addEventListener("input", describe);
  describe();
  const about = make(
    "p",
    `${row.about} The rule's own: ${number(row.default)}` +
      (row.own !== null && row.own !== undefined
        ? `; yours: ${number(row.own)}.`
        : "."),
    { className: "about muted" },
  );
  item.append(label, slider, out, about);
  slider.steps = steps;
  return item;
}

function sliders() {
  return [...by("figures").querySelectorAll("input[type=range]")];
}

function changes() {
  const found = {};
  for (const slider of sliders()) {
    const row = rows.find((r) => r.name === slider.dataset.name);
    const value = slider.steps[Number(slider.value)];
    if (row && value !== row.now) found[row.name] = value;
  }
  return found;
}

function showFigures() {
  const offered = rows.filter((r) => r.offered);
  by("figures").replaceChildren(
    ...(offered.length
      ? offered.map(figureLine)
      : [make("p", "This replay offers no figures to change.")]),
  );
}

function showKeep() {
  const replay = current && current.replay;
  by("keep-part").hidden = !replay || !replay.keeps;
  if (!replay) return;
  const mine = rows.filter((r) => r.own !== null && r.own !== undefined);
  by("kept-now").textContent = mine.length
    ? `Yours now: ${mine.map((r) => `${r.label} ${number(r.own)}`).join(", ")}. They reach your game at your next install.`
    : "You keep no figure of your own: the rule's own are used.";
  by("give-back").hidden = !mine.length;
  by("keep").disabled = busy || !Object.keys(changes()).length;
}

// ---- Charts ----

const ROLES = ["observed", "comparison", "risk", "success", "accent"];

function lineChart(title, description, labels, series, unit = "") {
  const width = 720;
  const height = 220;
  const left = 56;
  const right = 12;
  const top = 12;
  const bottom = 28;
  const values = series.flatMap((s) =>
    s.values.filter((v) => v !== null && v !== undefined),
  );
  let least = Math.min(0, ...values);
  let most = Math.max(...values, least + 1);
  if (least === most) most = least + 1;
  const x = (i) =>
    left + ((width - left - right) * i) / Math.max(1, labels.length - 1);
  const y = (v) =>
    top + (height - top - bottom) * (1 - (v - least) / (most - least));
  const figure = make("figure", undefined, { className: "chart" });
  const svg = drawn("svg", {
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": `${title}. ${description}`,
  });
  const muted = "var(--colour-text-muted)";
  svg.append(
    drawn("line", {
      x1: left,
      x2: width - right,
      y1: y(0),
      y2: y(0),
      stroke: "var(--colour-line)",
    }),
  );
  for (const [v, text] of [
    [most, `${number(Math.round(most * 10) / 10)}${unit}`],
    [least, `${number(Math.round(least * 10) / 10)}${unit}`],
  ]) {
    const label = drawn("text", {
      x: left - 6,
      y: y(v) + 4,
      "text-anchor": "end",
      "font-size": 12,
      fill: muted,
    });
    label.textContent = text;
    svg.append(label);
  }
  for (const [i, anchor] of [
    [0, "start"],
    [labels.length - 1, "end"],
  ]) {
    const label = drawn("text", {
      x: x(i),
      y: height - 8,
      "text-anchor": anchor,
      "font-size": 12,
      fill: muted,
    });
    label.textContent = labels[i] || "";
    svg.append(label);
  }
  const legend = make("ul", undefined, { className: "legend" });
  series.forEach((s) => {
    const colour = `var(--colour-${s.role})`;
    let path = "";
    s.values.forEach((v, i) => {
      if (v === null || v === undefined) return;
      path += `${path && s.values[i - 1] !== null && s.values[i - 1] !== undefined ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
    });
    svg.append(
      drawn("path", {
        d: path,
        fill: "none",
        stroke: colour,
        "stroke-width": 2,
        "stroke-dasharray": s.dashed ? "6 4" : "none",
      }),
    );
    const key = make("li", undefined, {
      className: s.dashed ? "dashed" : "",
    });
    key.style.color = colour;
    const mark = make("span");
    mark.setAttribute("aria-hidden", "true");
    const words = make("span", s.name);
    words.style.cssText = "border:0;width:auto;color:var(--colour-text)";
    key.append(mark, words);
    legend.append(key);
  });
  figure.append(make("figcaption", title), svg, legend);
  return figure;
}

// ---- Results ----

function table(headings, lines, numeric = []) {
  const made = make("table");
  const head = make("tr");
  headings.forEach((h, i) =>
    head.append(
      make("th", h, {
        scope: "col",
        className: numeric.includes(i) ? "number" : "",
      }),
    ),
  );
  const thead = make("thead");
  thead.append(head);
  made.append(thead);
  const body = made.appendChild(make("tbody"));
  for (const line of lines) {
    const row = make("tr");
    line.forEach((cell, i) => {
      if (cell instanceof Node) {
        const holder = make("td");
        holder.append(cell);
        row.append(holder);
      } else
        row.append(
          make("td", cell, { className: numeric.includes(i) ? "number" : "" }),
        );
    });
    body.append(row);
  }
  return made;
}

function showResults(data) {
  const words = data.words;
  const states = data.states;
  const warnings = data.outside.map((o) =>
    make(
      "p",
      `${o.name} at ${number(o.value)} is outside the range tried (${number(o.least)} to ${number(o.most)}): nobody knows how the rule behaves there.`,
      { className: "warning" },
    ),
  );
  by("warnings").replaceChildren(...warnings);
  by("summary").replaceChildren(
    make(
      "p",
      `${number(data.turnedPlaces)} ${words.place}s were in another state in at least one ${words.period}.`,
    ),
    table(
      [
        "Run",
        ...states.map((s) => `${s}, of ${words.place}-${words.period}s`),
        `Never left ${states[0]}`,
        `Changes of state a ${words.place}`,
      ],
      [
        ["In use now", data.kept],
        ["Changed", data.changed],
      ].map(([name, s]) => [
        name,
        ...s.shares.map((v) => `${(v * 100).toFixed(1)}%`),
        `${s.still} of ${s.places}`,
        s.flips.toFixed(1),
      ]),
      [1, 2, 3, 4, 5, 6],
    ),
  );
  const labels = data.periods.map((p) => p.period);
  const charts = [];
  states.slice(1).forEach((state, k) => {
    charts.push(
      lineChart(
        `${words.place[0].toUpperCase()}${words.place.slice(1)}s in ${state}`,
        `How many ${words.place}s were in ${state} each ${words.period}, at the figures in use (solid) and changed (dashed). The table below gives each ${words.period}'s numbers.`,
        labels,
        [
          {
            name: "In use now",
            role: ROLES[(2 * k) % ROLES.length],
            values: data.periods.map((p) => p.kept[k + 1]),
          },
          {
            name: "Changed",
            role: ROLES[(2 * k + 1) % ROLES.length],
            values: data.periods.map((p) => p.changed[k + 1]),
            dashed: true,
          },
        ],
      ),
    );
  });
  charts.push(
    lineChart(
      `The ${words.whole} against its trend`,
      `How far the ${words.whole}'s output was above or below its trend each ${words.period}, in percent, at the figures in use (solid) and changed (dashed).`,
      labels,
      [
        {
          name: "In use now",
          role: "observed",
          values: data.periods.map((p) =>
            p.gapKept === null ? null : p.gapKept * 100,
          ),
        },
        {
          name: "Changed",
          role: "comparison",
          values: data.periods.map((p) =>
            p.gapChanged === null ? null : p.gapChanged * 100,
          ),
          dashed: true,
        },
      ],
      "%",
    ),
  );
  by("charts").replaceChildren(...charts);
  const name = (k) => (k === null || k === undefined ? "-" : states[k]);
  const lines = data.periods.map((p) => {
    let turned = "-";
    if (p.turned.length) {
      const more = make("details");
      more.append(make("summary", `${p.turned.length} turned`));
      more.append(
        make(
          "p",
          p.turned
            .map(
              (t) => `${t.name} (${t.group}): ${name(t.from)} to ${name(t.to)}`,
            )
            .join("; "),
        ),
      );
      turned = more;
    }
    return [
      p.period,
      ...states
        .slice(1)
        .map((_, k) => `${p.kept[k + 1]} / ${p.changed[k + 1]}`),
      name(p.wholeKept),
      name(p.wholeChanged),
      `${percent(p.gapKept)} / ${percent(p.gapChanged)}`,
      turned,
    ];
  });
  by("periods").replaceChildren(
    make(
      "h3",
      `${words.period[0].toUpperCase()}${words.period.slice(1)} by ${words.period}`,
    ),
    table(
      [
        words.period,
        ...states.slice(1).map((s) => `${s}, in use / changed`),
        `The ${words.whole}, in use`,
        `The ${words.whole}, changed`,
        "Against its trend, in use / changed",
        `${words.place}s that turned`,
      ],
      lines.reverse(),
    ),
  );
  by("results").hidden = false;
}

// ---- Presses ----

async function loadReplay() {
  const [repository, name] = by("replay").value.split("\u0000");
  const repo = repositories.find((r) => r.name === repository);
  const replay = repo && repo.replays.find((r) => r.name === name);
  if (!replay) return;
  current = { repository, replay };
  by("results").hidden = true;
  showPast(replay.history, replay);
  await working(`Reading ${replay.title}'s figures…`, async () => {
    const answer = await companion.ask("whatif", {
      report: "figures",
      input: chosen(),
    });
    rows = answer.data.figures;
    showFigures();
    say(
      replay.history
        ? "Move a slider, then press Run with these figures."
        : "Read the newest save first: it takes a little while.",
    );
  });
}

async function readSave() {
  await working("Reading the newest save's whole past…", async () => {
    const answer = await companion.ask("whatif", {
      report: "read",
      input: chosen(),
    });
    current.replay.history = answer.data.history;
    showPast(answer.data.history, current.replay);
    say("Read. Move a slider, then press Run with these figures.");
  });
}

async function run() {
  if (!current.replay.history) {
    say("Read the newest save first.");
    return;
  }
  await working("Running the rule twice over the past…", async () => {
    const answer = await companion.ask("whatif", {
      report: "compare",
      input: { ...chosen(), set: changes() },
    });
    showResults(answer.data);
    say(
      `Done: ${number(answer.data.turnedPlaces)} ${answer.data.words.place}s turned.`,
    );
  });
}

function reset() {
  for (const slider of sliders()) {
    const row = rows.find((r) => r.name === slider.dataset.name);
    slider.value = slider.steps.indexOf(row.now);
    slider.dispatchEvent(new Event("input"));
  }
  showKeep();
}

async function keep(input, text) {
  await working(text, async () => {
    const planned = await companion.plan("whatif", "keep", {
      input: { ...chosen(), ...input },
    });
    if (!planned) {
      say("Nothing was changed.");
      return;
    }
    const answer = await companion.ask("whatif", {
      report: "figures",
      input: chosen(),
    });
    rows = answer.data.figures;
    showFigures();
    say("Kept. They reach your game at your next install.");
  });
}

async function start() {
  await working("Looking for repositories that offer a replay…", async () => {
    const answer = await companion.ask("whatif", { report: "look" });
    repositories = answer.data.repositories;
    const options = [];
    for (const repo of repositories)
      for (const replay of repo.replays)
        options.push(
          make("option", `${repo.name}: ${replay.title}`, {
            value: `${repo.name}\u0000${replay.name}`,
          }),
        );
    by("replay").replaceChildren(...options);
    by("shown").hidden = !options.length;
    say(
      options.length
        ? "Choose a replay."
        : "No repository you allowed offers a replay (a config/replays.json), so there is nothing to change here.",
    );
  });
  if (by("replay").options.length) await loadReplay();
}

by("replay").addEventListener("change", loadReplay);
by("read").addEventListener("click", readSave);
by("run").addEventListener("click", run);
by("reset").addEventListener("click", reset);
by("figures").addEventListener("input", showKeep);
by("keep").addEventListener("click", () =>
  keep({ set: changes() }, "Planning to keep these figures as yours…"),
);
by("give-back").addEventListener("click", () =>
  keep(
    {
      remove: rows
        .filter((r) => r.own !== null && r.own !== undefined)
        .map((r) => r.name),
    },
    "Planning to give your figures back to the rule…",
  ),
);
companion.ready.then(start);
