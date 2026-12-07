// The page of D'thorga VehicleRaid Lists. It holds a draft preset, asks its own tool to check it and show the file, and has Export
// planned as a job, shown whole by the Companion before the yes. Prerequisites are added by the tool, never here. Everything shown is
// put in as text, never as markup.
"use strict";

const by = (id) => document.getElementById(id);

/** What the tool offered: factions, vehicles by PawnKind, the four lists, preset files and repositories. */
let offered = {
  factions: [],
  vehicles: [],
  lists: [],
  presets: [],
  repositories: [],
};
let kinds = new Map();
/** The draft, in the tool's shape: factions, each with lists of entries and budgets. */
let preset = { factions: [] };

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

/** A labelled field that writes its value back into the draft. */
function field(title, kind, value, put, more = {}) {
  const label = make("label", undefined, {
    className: kind === "checkbox" ? "tick" : "",
  });
  // An input's `list` can only be set as an attribute.
  const { list, ...rest } = more;
  const input = make("input", undefined, { type: kind, ...rest });
  if (list) input.setAttribute("list", list);
  if (kind === "checkbox") input.checked = Boolean(value);
  else input.value = value ?? "";
  input.addEventListener("change", () =>
    put(
      kind === "checkbox"
        ? input.checked
        : kind === "number"
          ? Number(input.value) || 0
          : input.value.trim(),
    ),
  );
  if (kind === "checkbox") label.append(input, title);
  else label.append(title, input);
  return label;
}

function button(text, act) {
  const made = make("button", text, { type: "button" });
  made.addEventListener("click", act);
  return made;
}

function newEntry(list) {
  const first = offered.vehicles[0];
  const entry = {
    vehicleKindDefName: first ? first.kind : "",
    enabled: true,
    combatPowerOverride: 0,
    minRaidPoints: 0,
    maxRaidPoints: 0,
    fuelPercent: 60,
    loadouts: [],
  };
  if (list === "raids")
    Object.assign(entry, {
      helicopterMode: false,
      airVehicleType: "Helicopter",
    });
  return entry;
}

function loadoutPart(entry, keys, number) {
  const vehicle = kinds.get(entry.vehicleKindDefName);
  const set = make("fieldset");
  set.append(make("legend", `Loadout ${number}`));
  const nodes = make("div", undefined, { className: "nodes" });
  for (const node of vehicle?.nodes ?? []) {
    nodes.append(
      field(
        node.label === node.key ? node.key : `${node.label} (${node.key})`,
        "checkbox",
        keys.includes(node.key),
        (on) => {
          const at = keys.indexOf(node.key);
          if (on && at < 0) keys.push(node.key);
          if (!on && at >= 0) keys.splice(at, 1);
        },
      ),
    );
  }
  for (const key of keys.filter(
    (k) => !vehicle?.nodes.some((n) => n.key === k),
  ))
    nodes.append(
      make("span", `${key} (not in its tree)`, { className: "problem" }),
    );
  set.append(nodes);
  set.append(
    button(`Remove loadout ${number}`, () => {
      entry.loadouts.splice(number - 1, 1);
      draw();
    }),
  );
  return set;
}

function entryPart(faction, list, entry, at) {
  const part = make("div", undefined, { className: "entry" });
  const row = make("div", undefined, { className: "row" });
  const pick = make("select");
  for (const v of offered.vehicles)
    pick.append(new Option(`${v.label} (${v.mod})`, v.kind));
  if (!kinds.has(entry.vehicleKindDefName))
    pick.append(
      new Option(
        `${entry.vehicleKindDefName} (not in your mod list)`,
        entry.vehicleKindDefName,
      ),
    );
  pick.value = entry.vehicleKindDefName;
  pick.addEventListener("change", () => {
    entry.vehicleKindDefName = pick.value;
    entry.loadouts = [];
    draw();
  });
  const vehicleLabel = make("label", "Vehicle");
  vehicleLabel.append(pick);
  row.append(
    vehicleLabel,
    field("On", "checkbox", entry.enabled, (v) => (entry.enabled = v)),
    field(
      "Points (0 = estimate)",
      "number",
      entry.combatPowerOverride,
      (v) => (entry.combatPowerOverride = v),
      { min: 0 },
    ),
    field(
      "Smallest raid",
      "number",
      entry.minRaidPoints,
      (v) => (entry.minRaidPoints = v),
      { min: 0 },
    ),
    field(
      "Largest raid (0 = none)",
      "number",
      entry.maxRaidPoints,
      (v) => (entry.maxRaidPoints = v),
      { min: 0 },
    ),
    field(
      "Fuel %",
      "number",
      entry.fuelPercent,
      (v) => (entry.fuelPercent = v),
      { min: 0, max: 100 },
    ),
  );
  if (list === "raids") {
    row.append(
      field(
        "Flies in",
        "checkbox",
        entry.helicopterMode,
        (v) => (entry.helicopterMode = v),
      ),
    );
    const air = make("select");
    air.append(new Option("Helicopter"), new Option("Airplane"));
    air.value = entry.airVehicleType || "Helicopter";
    air.addEventListener("change", () => (entry.airVehicleType = air.value));
    const airLabel = make("label", "Flies as");
    airLabel.append(air);
    row.append(airLabel);
  }
  part.append(row);
  const vehicle = kinds.get(entry.vehicleKindDefName);
  if (vehicle && vehicle.nodes.length === 0)
    part.append(
      make("p", "This vehicle has no upgrade tree.", { className: "muted" }),
    );
  entry.loadouts.forEach((keys, i) =>
    part.append(loadoutPart(entry, keys, i + 1)),
  );
  const buttons = make("div", undefined, { className: "row" });
  if (vehicle?.nodes.length)
    buttons.append(
      button("Add a loadout", () => {
        entry.loadouts.push([]);
        draw();
      }),
    );
  buttons.append(
    button("Remove this vehicle", () => {
      faction.lists[list].splice(at, 1);
      draw();
    }),
  );
  part.append(buttons);
  return part;
}

function factionPart(faction, at) {
  const part = make("section", undefined, { className: "faction" });
  part.append(make("h2", `Faction: ${faction.faction || "(choose one)"}`));
  const row = make("div", undefined, { className: "row" });
  row.append(
    field(
      "Faction (its defName)",
      "text",
      faction.faction,
      (v) => {
        faction.faction = v;
        draw();
      },
      { list: "faction-names", spellcheck: false },
    ),
    button("Remove this faction", () => {
      preset.factions.splice(at, 1);
      draw();
    }),
  );
  part.append(row);
  for (const list of offered.lists) {
    const entries = (faction.lists[list.name] ??= []);
    const sub = make("div");
    sub.append(make("h3", `${list.title} (${entries.length})`));
    if (list.budget) {
      const budget = (faction.budgets[list.name] ??= {
        points: 0,
        manual: false,
      });
      const b = make("div", undefined, { className: "row" });
      b.append(
        field(
          "Budget points",
          "number",
          budget.points,
          (v) => (budget.points = v),
          { min: 0 },
        ),
        field(
          "Use this budget",
          "checkbox",
          budget.manual,
          (v) => (budget.manual = v),
        ),
      );
      sub.append(b);
    }
    entries.forEach((entry, i) =>
      sub.append(entryPart(faction, list.name, entry, i)),
    );
    sub.append(
      button(`Add a vehicle to ${list.title}`, () => {
        entries.push(newEntry(list.name));
        draw();
      }),
    );
    part.append(sub);
  }
  return part;
}

function draw() {
  by("factions").replaceChildren(...preset.factions.map(factionPart));
}

/** A budget the person never set is left out of the file. */
function sent() {
  return {
    ...preset,
    factions: preset.factions.map((f) => ({
      ...f,
      budgets: Object.fromEntries(
        Object.entries(f.budgets || {}).filter(([, b]) => b.manual || b.points),
      ),
    })),
  };
}

async function look() {
  const answer = await doing("Reading your mod list…", (onprogress) =>
    companion.ask("lists", { report: "look", onprogress }),
  );
  if (!answer) return;
  offered = answer.data;
  kinds = new Map(offered.vehicles.map((v) => [v.kind, v]));
  by("faction-names").replaceChildren(
    ...offered.factions.map((f) => new Option(`${f.label} (${f.mod})`, f.def)),
  );
  by("from").replaceChildren(
    new Option("A new list", ""),
    ...offered.presets.map(
      (p, i) =>
        new Option(
          `${p.repository}: ${p.path}${p.wrong ? " (can't be read)" : ""}`,
          String(i),
        ),
    ),
  );
  by("repository").replaceChildren(
    ...offered.repositories.map((name) => new Option(name)),
  );
  if (!by("path").value) by("path").value = "NaturalRaidPresets/MyVehicles.xml";
  by("shown").hidden = false;
  say(
    `${offered.factions.length} factions and ${offered.vehicles.length} vehicles in your mod list. ` +
      (offered.notes || []).join(" "),
  );
  draw();
}

function open() {
  const chosen = offered.presets[Number(by("from").value)];
  if (by("from").value === "" || !chosen) {
    preset = { factions: [] };
    say("A new list.");
  } else if (chosen.wrong) {
    say(`That file can't be read: ${chosen.wrong}`);
    return;
  } else {
    preset = structuredClone(chosen.preset);
    by("repository").value = chosen.repository;
    by("path").value = chosen.path;
    say(`Opened ${chosen.path}.`);
  }
  draw();
}

async function preview() {
  const answer = await doing("Checking…", () =>
    companion.ask("lists", { report: "preview", input: { preset: sent() } }),
  );
  if (!answer) return;
  preset = answer.data.preset;
  draw();
  const lines = [
    ...answer.data.problems.map((p) => make("li", p, { className: "problem" })),
    ...answer.data.added.map((a) => make("li", a)),
  ];
  by("problems").replaceChildren(...lines);
  by("xml").textContent = answer.data.xml;
  by("xml").hidden = false;
  say(
    answer.data.problems.length
      ? `${answer.data.problems.length} thing(s) look wrong.`
      : "Nothing looks wrong.",
  );
}

async function exportFile() {
  if (!by("repository").value) {
    say("Allow a repository in the plugin's settings to export into it.");
    return;
  }
  const planned = await doing("Planning…", () =>
    companion.plan("lists", "export", {
      input: {
        repository: by("repository").value,
        path: by("path").value,
        preset: sent(),
      },
    }),
  );
  if (planned) say("Exported.");
  else if (planned === null) say("Nothing was written.");
}

by("open").addEventListener("click", open);
by("faction-add").addEventListener("click", () => {
  preset.factions.push({ faction: "", lists: {}, budgets: {}, extra: [] });
  draw();
});
by("preview").addEventListener("click", preview);
by("export").addEventListener("click", exportFile);

companion.ready.then(() => look());
