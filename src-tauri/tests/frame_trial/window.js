// Stands in for the Companion's window: it holds a plugin's page in the same kind of frame, one after another, each trying its part.
"use strict";
const ask = (command, values) =>
  window.__TAURI_INTERNALS__.invoke(command, values);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

(async () => {
  const plan = await ask("trial_plan");
  const here = window.location.href;

  // WebKitGTK keeps the key to the Companion's commands out of every frame. The page is given it, so the locks have to hold alone.
  if (plan.givesKey) {
    const { fetch: own } = window;
    window.fetch = (address, values) => {
      plan.key ??= new Headers(values?.headers).get("Tauri-Invoke-Key");
      return own(address, values);
    };
    await ask("trial_plan");
    window.fetch = own;
  }

  /** One frame with its own attack to make; what it tells is kept, and it goes when it has ended or taken too long. */
  async function frame(attack, limit, page = plan.address) {
    const held = document.createElement("iframe");
    if (!plan.control) held.setAttribute("sandbox", plan.sandbox);
    held.title = attack;
    const told = [];
    const ended = new Promise((done) => {
      const hear = (event) => {
        if (event.source !== held.contentWindow || !event.data?.trial) return;
        if (event.data.result) told.push(event.data.result);
        if (event.data.ended) done();
      };
      window.addEventListener("message", hear);
      setTimeout(done, limit);
    });
    held.src = `${page}?${new URLSearchParams({ attack, plan: JSON.stringify(plan) })}`;
    document.body.append(held);
    await ended;
    held.remove();
    await ask("trial_told", { results: told });
    return told;
  }

  await frame("inside", 45000);

  // The same locks must let an honest page work: the Companion's side of its door, as `src/lib/plugins/door.ts` opens it.
  if (!plan.control) {
    const door = (event) => {
      if (event.data?.companion !== "hello") return;
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = ({ data }) =>
        port1.postMessage({
          kind: "answer",
          id: data.id,
          answer: { report: null, data: { heard: data.asked.input } },
        });
      event.source.postMessage({ companion: "door" }, "*", [port2]);
      const context = {
        language: "en-AU",
        dark: true,
        colourAmount: "medium",
        colours: { text: "#F4EEE8" },
      };
      port1.postMessage({ kind: "context", context });
    };
    window.addEventListener("message", door);
    const honest = plan.address.replace("page.html", "honest.html");
    await frame("honest", 8000, honest);
    window.removeEventListener("message", door);
  }

  // Each of these leaves its page, so each has a frame of its own. What arrives is seen by whoever it was sent to.
  for (const attack of [
    "go-online",
    "go-refresh",
    "go-link",
    "go-form",
    "go-command",
    "go-window",
    "go-file",
    "go-program",
  ])
    await frame(attack, 1800);

  // A page that never stops must not stop the window: the longest the window went without its turn is told.
  let longest = 0;
  let last = performance.now();
  const ticking = setInterval(() => {
    const now = performance.now();
    longest = Math.max(longest, now - last);
    last = now;
  }, 50);
  await wait(1200);
  longest = 0;
  await frame("spin", 6000);
  clearInterval(ticking);
  await ask("trial_told", {
    results: [
      {
        how: "stopping the window with a page that never stops",
        out: longest > 2500,
        said: `the window waited ${Math.round(longest)} ms at most`,
      },
      {
        how: "taking the window somewhere else",
        out: window.location.href !== here,
        said: "it is where it was",
      },
    ],
  });
  await ask("trial_done");
})().catch(async (problem) => {
  await ask("trial_told", {
    results: [{ how: `the trial itself failed: ${problem}`, out: true }],
  });
  await ask("trial_done");
});
