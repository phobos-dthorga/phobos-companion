// The door between a plugin's own page and D'thorga Companion (docs/plugins.md, "A page of its own"). A page loads it first:
//
//   <script src="companion.js"></script>
//
// and has `companion`:
//   companion.ready                 a promise of what the Companion tells (`companion.now` after that)
//   companion.onchange(hear)        hears it again when the game shown or the theme changes
//   companion.ask(command, more)    runs a report of the page's own plugin; a promise of its { report, data }
//                                   more: { report, top, input, onprogress }
//
// The theme's colours are set on the page as --colour-text and the rest before `ready` is kept. Escape, unless the page uses it,
// gives the keyboard back to the Companion.
"use strict";

(() => {
  const waiting = new Map();
  const hearers = new Set();
  let port = null;
  let next = 1;
  let now = null;
  let settle;
  const ready = new Promise((done) => {
    settle = done;
  });

  function told(context) {
    const root = document.documentElement;
    root.lang = context.language;
    root.dataset.colour = context.colourAmount;
    root.style.colorScheme = context.dark ? "dark" : "light";
    for (const [role, colour] of Object.entries(context.colours))
      root.style.setProperty(`--colour-${role.replaceAll("_", "-")}`, colour);
    const first = now === null;
    now = Object.freeze(context);
    if (first) settle(now);
    else for (const hearer of hearers) hearer(now);
  }

  function hear({ data }) {
    if (data.kind === "context") {
      told(data.context);
      return;
    }
    const asked = waiting.get(data.id);
    if (!asked) return;
    if (data.kind === "progress") {
      asked.onprogress?.(data.progress);
      return;
    }
    waiting.delete(data.id);
    if (data.kind === "answer") asked.done(data.answer);
    else asked.failed(new Error(data.why));
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window.parent || event.data?.companion !== "door")
      return;
    port?.close();
    [port] = event.ports;
    port.onmessage = hear;
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented)
      port?.postMessage({ kind: "leave" });
  });

  const companion = {
    ready,
    get now() {
      return now;
    },
    onchange(hearer) {
      hearers.add(hearer);
      return () => hearers.delete(hearer);
    },
    async ask(command, more = {}) {
      await ready;
      return new Promise((done, failed) => {
        const id = next++;
        waiting.set(id, { done, failed, onprogress: more.onprogress });
        port.postMessage({
          kind: "ask",
          id,
          asked: {
            command,
            report: more.report ?? null,
            top: more.top ?? null,
            input: more.input ?? null,
          },
        });
      });
    },
  };
  Object.defineProperty(window, "companion", {
    value: Object.freeze(companion),
  });
  window.parent.postMessage({ companion: "hello", format: 1 }, "*");
})();
