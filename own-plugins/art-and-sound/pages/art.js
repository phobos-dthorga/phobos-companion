// The page of D'thorga Art and Sound. It asks its own tool through the Companion's door and draws the answers. Everything it shows is put
// in as text, never as markup. It starts nothing by itself: each job's plan is shown by the Companion, which hears the yes.
"use strict";

const by = (id) => document.getElementById(id);

/** What the tool last answered, and the repository shown. */
let data = { repositories: [], made: [], drafts: [], queue: [] };
let repository = null;
/** What the form is about besides the person's own words: a request left waiting, or one asked again. Null for a new one. */
let about = null;
/** Whether the whole request was changed by hand, so it is no longer put together from the words. */
let byHand = false;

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

/** Runs one thing at a time, says how far it is and what went wrong, and lets the buttons be pressed again after. */
let busy = false;
/** Whether a job of this plugin is at work, so the queue waits for it to end. */
let working = false;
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
    companion.ask("art", { report: "bench", onprogress }),
  );
  if (!answer) return;
  data = answer.data;
  const names = data.repositories.map((one) => one.name);
  const wanted = repository?.name;
  by("repository").replaceChildren(...names.map((name) => new Option(name)));
  by("which").hidden = names.length < 2;
  if (names.length === 0) {
    say(
      "None of your repositories says how its art is made yet. It needs a file config/art.json: a session can write it.",
    );
    return;
  }
  const now =
    data.repositories.find((one) => one.name === wanted) ??
    data.repositories.find((one) => one.allowed) ??
    data.repositories[0];
  by("repository").value = now.name;
  show(now);
}

function show(now) {
  const other = repository?.name !== now.name;
  repository = now;
  by("allow").hidden = now.allowed || Boolean(now.wrong);
  by("bench").hidden = !now.allowed || Boolean(now.wrong);
  if (now.wrong) {
    say(`${now.name}: ${now.wrong}`);
    return;
  }
  if (!now.allowed) {
    say("");
    by("allow-words").textContent =
      `${now.name} has an art program of its own: ${now.program}. It cuts pictures out, makes sounds and prepares the files that go in a mod. ` +
      "It runs on your computer as you, as it does when a session starts it. Allow it only for a repository you trust.";
    return;
  }
  drawReady();
  drawWaiting();
  drawMade();
  drawDrafts();
  drawQueue();
  drawForm(other);
  const ready = now.ready.filter((one) => one.can).length;
  const waiting = now.waiting.filter((one) => !one.why_not).length;
  say(
    `${ready === 1 ? "1 pick is" : `${ready} picks are`} ready to go in, and ${waiting === 1 ? "1 request waits" : `${waiting} requests wait`} to be made.`,
  );
}

// ---- ready to go in

function drawReady() {
  const { ready } = repository;
  by("ready").hidden = ready.length === 0;
  by("ready-list").replaceChildren(
    ...ready.map((one) => {
      const card = make("li");
      card.append(make("strong", one.title));
      if (one.shown)
        card.append(make("img", null, { src: one.shown, alt: "" }));
      card.append(
        make(
          "p",
          `You picked ${one.label}${one.words ? `: “${one.words}”` : ""}.`,
        ),
      );
      card.append(
        make("p", one.can ? `It becomes ${one.goes}` : one.why_not, {
          className: "muted",
        }),
      );
      if (one.can) {
        const row = make("div", null, { className: "row" });
        row.append(
          button("Put it in…", () => put([one.id]), `Put it in: ${one.title}…`),
        );
        card.append(row);
      }
      return card;
    }),
  );
  const can = ready.filter((one) => one.can);
  by("put-all").hidden = can.length < 2;
  by("put-all").textContent = `Put all ${can.length} in…`;
}

async function put(ids) {
  const began = await doing("Planning…", (onprogress) =>
    companion.plan("art", "put-in", {
      input: { repository: repository.name, ids },
      onprogress,
    }),
  );
  after(began, "It is being put in. The Companion shows how far it is.");
}

/** What is said once the person answered a plan: the Companion showed it, and this page only hears what the answer was. */
function after(began, words) {
  if (began === undefined) return;
  say(began ? words : "You said no, so nothing was done.");
}

// ---- waiting to be made

const MANY = (count, kind) =>
  `${count} ${kind === "sound" ? "sound" : "picture"}${count === 1 ? "" : "s"}`;

function maker(id) {
  return repository.makers.find((one) => one.id === id)?.title ?? id;
}

function drawWaiting() {
  const { waiting } = repository;
  by("waiting").hidden = waiting.length === 0;
  by("waiting-list").replaceChildren(
    ...waiting.map((one) => {
      const card = make("li");
      card.append(make("strong", one.title));
      if (one.why) card.append(make("p", one.why));
      card.append(
        make(
          "p",
          one.why_not ||
            (one.kind === "sound"
              ? `${MANY(one.tries, one.kind)} of ${one.seconds} seconds, made on your computer`
              : `${MANY(one.tries, one.kind)}, by ${maker(one.with)}`),
          { className: "muted" },
        ),
      );
      if (one.goes)
        card.append(
          make("p", `${one.replaces ? "In place of" : "As"} ${one.goes}`, {
            className: "muted",
          }),
        );
      if (!one.why_not) {
        // How many to make is set here, when it is planned, whatever the request says.
        const tries = triesField(
          one.tries,
          `How many of ${one.title} to choose from`,
        );
        const asked = () => ({
          ...fromWaiting(one),
          tries: Number(tries.querySelector("input").value),
        });
        const row = make("div", null, { className: "row" });
        row.append(
          tries,
          button("Plan it…", () => plan(asked()), `Plan it: ${one.title}…`),
          button(
            "Add to the queue",
            () => enqueue(asked()),
            `Add to the queue: ${one.title}`,
          ),
          button(
            "Change it first",
            () => open({ kind: "waiting", one }),
            `Change it first: ${one.title}`,
          ),
        );
        card.append(row);
      }
      return card;
    }),
  );
}

/** A request left waiting, asked as it stands. */
function fromWaiting(one) {
  const { key, title, kind, prompt, quality, go_by, seconds, tries } = one;
  return {
    key,
    title,
    kind,
    with: one.with,
    prompt,
    quality,
    go_by,
    seconds,
    tries,
  };
}

async function plan(ask) {
  const began = await doing("Planning…", (onprogress) =>
    companion.plan("art", "make", {
      input: { repository: repository.name, ask },
      onprogress,
    }),
  );
  after(
    began,
    "It is being made. The Companion shows how far it is, and the tries come to Picks.",
  );
  if (began) empty();
}

// ---- the queue

const MOST_TRIES = 8;

/** A box for how many tries, from 1 to 8, labelled for what it is of. Pressing a key changes nothing until it is left or Enter is pressed. */
function triesField(value, label, changed) {
  const field = make("label", "How many to choose from ", {
    className: "tries",
  });
  const input = make("input", null, {
    type: "number",
    min: 1,
    max: MOST_TRIES,
    value: value ?? 2,
  });
  input.setAttribute("aria-label", label);
  if (changed)
    input.addEventListener("change", () => {
      const tries = Math.max(1, Math.min(MOST_TRIES, Number(input.value) || 1));
      input.value = tries;
      changed(tries);
    });
  field.append(input);
  return field;
}

const queuedHere = () =>
  (data.queue ?? []).filter((one) => one.repository === repository.name);

function drawQueue() {
  const here = queuedHere();
  by("queue").hidden = here.length === 0;
  by("queue-list").replaceChildren(
    ...here.map((one, index) => {
      const { title, kind, seconds } = one.ask;
      const line = make("li");
      line.append(
        make(
          "p",
          `${index + 1}. ${title}: ${kind === "sound" ? `sounds of ${seconds} seconds, made on your computer` : `pictures, by ${maker(one.ask.with)}`}`,
        ),
      );
      const row = make("div", null, { className: "row" });
      row.append(
        triesField(
          one.ask.tries,
          `How many of ${title} to choose from`,
          (tries) => changeQueue({ id: one.id, tries }),
        ),
      );
      if (index > 0)
        row.append(
          button(
            "Sooner",
            () => changeQueue({ id: one.id, move: -1 }),
            `Make ${title} sooner`,
          ),
        );
      if (index < here.length - 1)
        row.append(
          button(
            "Later",
            () => changeQueue({ id: one.id, move: 1 }),
            `Make ${title} later`,
          ),
        );
      row.append(
        button(
          "Take it out",
          () => changeQueue({ forget: one.id }),
          `Take it out of the queue: ${title}`,
        ),
      );
      line.append(row);
      return line;
    }),
  );
  by("plan-queue").textContent =
    here.length === 1 ? "Plan it…" : `Plan all ${here.length}…`;
  by("plan-queue").disabled = working;
  by("queue-waits").hidden = !working;
}

async function changeQueue(input, words) {
  const answer = await doing("Changing the queue…", () =>
    companion.ask("art", { report: "queue", input }),
  );
  if (!answer) return false;
  data.queue = answer.data.queue;
  drawQueue();
  const count = queuedHere().length;
  say(
    words ??
      (count === 0
        ? "The queue is empty."
        : `${count === 1 ? "1 waits" : `${count} wait`} in the queue.`),
  );
  return true;
}

/** Puts a request at the end of the queue, unless it is there already. */
async function enqueue(ask) {
  const there = queuedHere().find((one) =>
    ask.key ? one.ask.key === ask.key : one.ask.title === ask.title,
  );
  if (there) {
    say(`${ask.title} is in the queue already. Change its tries there.`);
    return false;
  }
  const count = queuedHere().length + 1;
  return changeQueue(
    { add: { repository: repository.name, ask } },
    `Added. ${count === 1 ? "1 waits" : `${count} wait`} in the queue.`,
  );
}

async function planQueue() {
  const asks = queuedHere().map((one) => ({ ...one.ask, queued: one.id }));
  if (asks.length === 0) return;
  const began = await doing("Planning…", (onprogress) =>
    companion.plan("art", "make", {
      input: { repository: repository.name, asks },
      onprogress,
    }),
  );
  after(
    began,
    asks.length === 1
      ? "It is being made. The Companion shows how far it is, and the tries come to Picks."
      : `The ${asks.length} are being made, one after the other. The Companion shows how far it is, and each one's tries come to Picks.`,
  );
}

// ---- asking for your own

const styleNow = () =>
  repository.styles.find(
    (one) => one.id === by("style-list").querySelector("input:checked")?.value,
  );
const kindNow = () => about?.ask.kind ?? styleNow()?.kind ?? "picture";
const placesNow = () =>
  repository.places.filter((one) => one.kind === kindNow());
const placeNow = () =>
  by("where-place").checked && !about
    ? placesNow().find((one) => one.title === by("place").value)
    : undefined;

/** The form as a repository needs it. Its words stay when only the list was looked at again. */
function drawForm(other) {
  if (!other) return;
  by("style-list").replaceChildren(
    ...repository.styles.map((one, index) => {
      const label = make("label");
      const choice = make("input", null, {
        type: "radio",
        name: "style",
        value: one.id,
        checked: index === 0,
      });
      choice.addEventListener("change", () => chosen());
      label.append(choice, make("span", one.title));
      if (one.help)
        label.append(make("span", one.help, { className: "muted" }));
      return label;
    }),
  );
  by("set").replaceChildren(
    ...repository.sets.map((one) => new Option(one.title, one.id)),
  );
  by("with").replaceChildren(
    ...repository.makers.map((one) => new Option(one.title, one.id)),
  );
  empty();
}

/** A style was chosen: its own settings are put in, and what it doesn't need is put away. */
function chosen() {
  const style = styleNow();
  by("style-waits").hidden = !style?.waits || Boolean(about);
  by("style-waits").textContent = style?.waits ?? "";
  by("asking").hidden = Boolean(style?.waits) && !about;
  if (!about && style) {
    by("with").value = style.with ?? repository.makers[0]?.id ?? "";
    by("quality").value = style.quality ?? "medium";
    by("seconds").value = style.seconds ?? 3;
    by("tries").value = style.tries ?? 2;
  }
  by("places").replaceChildren(
    ...placesNow().map((one) => new Option(one.title, one.title)),
  );
  arrange();
}

function arrange() {
  const sound = kindNow() === "sound";
  const place = by("where-place").checked;
  by("with-label").hidden = sound;
  by("quality-label").hidden = sound || !by("with").value.startsWith("openai/");
  by("seconds-label").hidden = !sound;
  by("where").hidden = Boolean(about);
  by("place-part").hidden = !place;
  by("new-part").hidden = place;
  by("set-label").hidden = sound;
  by("new-help").textContent = sound
    ? "You can hear the tries and pick one. A session then says what plays it."
    : "Nothing in the game shows a new picture until something uses it, which a session does. One in place of another shows at once.";
  by("words-label").firstChild.textContent = sound
    ? "What it sounds like, in your words "
    : "What it looks like, in your words ";
  by("words-help").textContent = sound
    ? "Say what makes it, how loud and how high it is, and what must not be heard."
    : "Plain shapes work best: its outline, what it is made of, its parts and colours.";
  by("styles").hidden = Boolean(about);
  by("words-label").hidden = Boolean(about);
  by("wrong-label").hidden = about?.kind !== "again";
  by("title").readOnly = Boolean(about);
  by("clear").hidden = !about;
  by("keep").hidden = Boolean(about);
  together();
}

/** The pictures that go with the request, each with what it is for. */
function goingBy() {
  if (kindNow() === "sound") return [];
  if (about) return about.ask.go_by ?? [];
  const found = [...(styleNow()?.go_by ?? [])];
  const place = placeNow();
  if (place && by("send-it").checked)
    found.push({
      path: place.path,
      role: "the picture that is in the game now, which the new one replaces: keep what it is and how it is seen, and change only what is said here",
    });
  return found;
}

/** The whole request from the style's words and the person's, unless they changed it by hand. */
function together() {
  by("reword").hidden = !byHand || Boolean(about);
  const going = goingBy();
  by("sent").hidden = going.length === 0;
  by("sent-list").replaceChildren(
    ...going.map((one) => make("li", `${one.path}: ${one.role}`)),
  );
  if (byHand) return;
  if (about) {
    const wrong = by("wrong").value.trim();
    by("prompt").value =
      about.ask.prompt +
      (about.kind === "again" && wrong
        ? `\n\nThis is another try. The last ones were wrong in this way, so put it right: ${wrong}`
        : "");
    return;
  }
  const style = styleNow();
  const words = by("words").value.trim();
  if (!style || !words) {
    by("prompt").value = "";
    return;
  }
  const roles = going
    .map((one, index) => `Image ${index + 1} is ${one.role}.`)
    .join(" ");
  by("prompt").value =
    `${style.before ?? ""}${words}${roles ? `\n\n${roles}` : ""}${style.after ?? ""}`.replaceAll(
      "{seconds}",
      by("seconds").value,
    );
}

/** The picture in place now, shown beside its name so it is the right one. */
let shownPlace = null;
async function showPlace() {
  const place = placeNow();
  by("send-label").hidden = !place || place.kind === "sound";
  by("place-shown").hidden = !place;
  if (!place) {
    shownPlace = null;
    together();
    return;
  }
  by("place-words").textContent =
    place.kind === "sound"
      ? place.path
      : `${place.path}, ${place.width} by ${place.height} pixels`;
  if (shownPlace !== place.path) {
    shownPlace = place.path;
    by("place-picture").hidden = true;
    if (place.kind !== "sound") {
      try {
        const { data: found } = await companion.ask("art", {
          report: "picture",
          input: { repository: repository.name, path: place.path },
        });
        if (found.shown && shownPlace === place.path) {
          by("place-picture").src = found.shown;
          by("place-picture").hidden = false;
        }
      } catch {
        // Its name and place still say which it is.
      }
    }
  }
  together();
}

function askNow() {
  const common = {
    title: by("title").value.trim(),
    kind: kindNow(),
    with: by("with").value,
    quality: by("quality").value,
    seconds: Number(by("seconds").value),
    tries: Number(by("tries").value),
    prompt: by("prompt").value.trim(),
    go_by: goingBy(),
  };
  if (about?.kind === "waiting") return { ...common, key: about.ask.key };
  if (about) return { ...common, again: about.name };
  const style = styleNow();
  return {
    ...common,
    style: style.id,
    words: by("words").value,
    width: style.width,
    height: style.height,
    pixels: style.pixels,
    loop: Boolean(style.loop),
    ...(by("where-place").checked
      ? { place: placeNow()?.id }
      : { set: by("set").value }),
  };
}

function wrongWith(ask) {
  if (!ask.title) return ["title", "Say what it is called."];
  if (!about && by("where-place").checked && !ask.place)
    return ["place", "Choose the one it goes in place of, from the list."];
  if (about?.kind === "again" && !by("wrong").value.trim() && !byHand)
    return ["wrong", "Say what was wrong with the last ones."];
  if (!ask.prompt)
    return [about ? "prompt" : "words", "Say what it is, in your words."];
  return null;
}

/** Opens the form on a request there is: one left waiting, or one asked for again. */
function open(next) {
  // What was asked before was perhaps in the queue: asked again, it is another request.
  const { queued: _, ...ask } =
    next.kind === "waiting" ? fromWaiting(next.one) : next.one.ask;
  about = { kind: next.kind, ask, name: next.one.name };
  byHand = false;
  by("own-title").textContent =
    next.kind === "waiting" ? "Change it first" : "Ask again";
  by("own-about").hidden = false;
  by("own-about").textContent =
    next.kind === "waiting"
      ? next.one.why
      : "The new tries come to Picks under the same name.";
  by("wrong-help").textContent =
    next.kind === "again" && next.one.round > 1
      ? "It was asked again once already. One more correction seldom helps: start afresh with other words, or with another picture to go by."
      : "";
  by("title").value = ask.title;
  by("with").value = ask.with ?? "";
  by("quality").value = ask.quality ?? "medium";
  by("seconds").value = ask.seconds ?? 3;
  by("tries").value = ask.tries ?? 2;
  by("wrong").value = "";
  by("whole").open = next.kind === "waiting";
  chosen();
  by("own-title").focus();
  by("own-title").scrollIntoView({ block: "start" });
}

function empty() {
  about = null;
  byHand = false;
  by("own-title").textContent = "Ask for your own";
  by("own-about").hidden = true;
  for (const id of ["title", "words", "wrong", "place", "prompt"])
    by(id).value = "";
  by("send-it").checked = false;
  by("whole").open = false;
  by("place-shown").hidden = true;
  by("send-label").hidden = true;
  chosen();
}

// ---- drafts

function drawDrafts() {
  const here = data.drafts.filter((one) => one.repository === repository.name);
  by("drafts").hidden = here.length === 0;
  by("draft-list").replaceChildren(
    ...here.map((one) => {
      const line = make("li");
      line.append(
        make("p", one.ask.title),
        button(
          "Go on with it",
          () => goOn(one.ask),
          `Go on with it: ${one.ask.title}`,
        ),
        button(
          "Let it go",
          () => keep({ repository: repository.name, forget: one.ask.title }),
          `Let it go: ${one.ask.title}`,
        ),
      );
      return line;
    }),
  );
}

function goOn(ask) {
  empty();
  for (const choice of by("style-list").querySelectorAll("input"))
    choice.checked = choice.value === ask.style;
  chosen();
  by("title").value = ask.title;
  by("words").value = ask.words ?? "";
  by("with").value = ask.with;
  by("quality").value = ask.quality;
  by("seconds").value = ask.seconds;
  by("tries").value = ask.tries;
  by(ask.set ? "where-new" : "where-place").checked = true;
  if (ask.set) by("set").value = ask.set;
  by("place").value =
    repository.places.find((one) => one.id === ask.place)?.title ?? "";
  by("send-it").checked = (ask.go_by ?? []).some(
    (one) => one.path === placeNow()?.path,
  );
  arrange();
  if (ask.prompt !== by("prompt").value.trim() && ask.prompt) {
    by("prompt").value = ask.prompt;
    byHand = true;
  }
  void showPlace();
  by("title").focus();
}

async function keep(input) {
  const answer = await doing("Keeping it…", () =>
    companion.ask("art", { report: "keep", input }),
  );
  if (!answer) return;
  data.drafts = answer.data.drafts;
  drawDrafts();
  say(input.draft ? "Kept. It is under Kept for later." : "Let go.");
  if (input.draft) empty();
}

// ---- what was made

function drawMade() {
  const here = data.made.filter((one) => one.repository === repository.name);
  by("made").hidden = here.length === 0;
  const seen = new Set();
  by("made-list").replaceChildren(
    ...here.map((one) => {
      const line = make("li");
      const when = new Intl.DateTimeFormat(companion.now.language, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(one.when));
      line.append(
        make("p", `${one.title}: ${MANY(one.tries, one.kind)}, ${when}`),
      );
      // Only the newest round of a thing is asked again, with all its words.
      if (!seen.has(one.pick))
        line.append(
          button(
            "Ask again",
            () => open({ kind: "again", one }),
            `Ask again for ${one.title}`,
          ),
        );
      seen.add(one.pick);
      return line;
    }),
  );
}

// ---- what is pressed

by("repository").addEventListener("change", () => {
  show(data.repositories.find((one) => one.name === by("repository").value));
});
by("allow-yes").addEventListener("click", async () => {
  const { name, program } = repository;
  const answer = await doing("Allowing it…", () =>
    companion.ask("art", {
      report: "allow",
      input: { repository: name, program },
    }),
  );
  if (answer) await look(`Asking ${name}'s art program what there is…`);
});
by("put-all").addEventListener("click", () =>
  put(repository.ready.filter((one) => one.can).map((one) => one.id)),
);
for (const id of ["where-place", "where-new"])
  by(id).addEventListener("change", () => {
    arrange();
    void showPlace();
  });
by("place").addEventListener("input", () => void showPlace());
by("with").addEventListener("change", arrange);
for (const id of ["words", "wrong", "seconds", "send-it"])
  by(id).addEventListener("input", together);
by("prompt").addEventListener("input", () => {
  byHand = true;
  by("reword").hidden = Boolean(about);
});
by("reword").addEventListener("click", () => {
  byHand = false;
  together();
  by("prompt").focus();
});
by("clear").addEventListener("click", () => {
  empty();
  by("title").focus();
});
by("keep").addEventListener("click", () => {
  const ask = askNow();
  if (!ask.title) {
    say("Say what it is called, and it can be kept.");
    by("title").focus();
    return;
  }
  void keep({ draft: { repository: repository.name, ask } });
});
/** The request the form holds, once nothing is missing; otherwise it says what is, and puts the cursor there. */
function formAsk() {
  const ask = askNow();
  const wrong = wrongWith(ask);
  if (!wrong) return ask;
  say(wrong[1]);
  if (wrong[0] === "prompt") by("whole").open = true;
  by(wrong[0]).focus();
  return null;
}
by("plan").addEventListener("click", () => {
  const ask = formAsk();
  if (ask) void plan(ask);
});
by("enqueue").addEventListener("click", async () => {
  const ask = formAsk();
  if (ask && (await enqueue(ask))) {
    empty();
    by("queue-title").scrollIntoView({ block: "nearest" });
  }
});
by("plan-queue").addEventListener("click", () => void planQueue());

// Once a job of this plugin has ended, what is ready and what waits may be other than before.
companion.onchange(({ jobs }) => {
  const now = jobs.some((one) => one.how === "running");
  const ended = working && !now;
  working = now;
  if (ended) void look("Looking again…");
  else if (repository?.allowed) drawQueue();
});
companion.ready.then(() => look());
