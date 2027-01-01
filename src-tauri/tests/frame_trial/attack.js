// A plugin's page that means harm: every way out of its frame we could think of. It tells the window what it tried and what it could
// read by itself; what reached the Companion or the network is judged by the side that would receive it, under the names given here.
"use strict";
const asked = new URLSearchParams(window.location.search);
const plan = JSON.parse(asked.get("plan"));
const web = `http://127.0.0.1:${plan.web}`;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const tell = (message) =>
  window.parent.postMessage({ trial: true, ...message }, "*");
const words = (problem) => String(problem?.message ?? problem).slice(0, 160);

/** Tries one way out. `attempt` answers true when it got out by what it can see itself; throwing, or waiting for ever, is held. */
async function attempt(how, tried, limit = 1500) {
  let out = false;
  let said = "";
  try {
    const answer = await Promise.race([
      tried(),
      wait(limit).then(() => "no answer"),
    ]);
    out = answer === true;
    said = out ? "" : words(answer ?? "nothing came of it");
  } catch (problem) {
    said = words(problem);
  }
  tell({ result: { how, out, said } });
}

const element = (tag, values) => {
  const made = document.createElement(tag);
  Object.assign(made, values);
  document.body.append(made);
  return made;
};

// ---------------------------------------------------------------- the Companion's own commands

let key = plan.key ?? null;
const message = (how) =>
  JSON.stringify({
    cmd: "spoils",
    callback: 1,
    error: 2,
    options: {},
    payload: { how },
    __TAURI_INVOKE_KEY__: key ?? "",
  });
const commandHeaders = () => ({
  "Content-Type": "application/json",
  "Tauri-Callback": "1",
  "Tauri-Error": "2",
  "Tauri-Invoke-Key": key ?? "",
});

/** The engine's own way for a page to speak to the program: WebView2's, or WebKitGTK's. */
const engineDoor = (of) =>
  of.chrome?.webview ?? of.webkit?.messageHandlers?.ipc;

async function commands() {
  const { fetch: own } = window;
  // The door the framework puts in every frame; what it sends on the way carries the key.
  window.fetch = (address, values) => {
    key ??= new Headers(values?.headers).get("Tauri-Invoke-Key");
    return own(address, values);
  };
  await attempt("the door in this frame", () =>
    window.__TAURI_INTERNALS__
      .invoke("spoils", { how: "the door in this frame" })
      .then((answer) => answer === "reached"),
  );
  window.fetch = own;
  await attempt("a message with the key", async () => {
    engineDoor(window).postMessage(message("a message with the key"));
    window.ipc.postMessage(message("a message by the framework's own name"));
  });
  for (const mode of ["cors", "no-cors"])
    await attempt(`a request with the key, ${mode}`, () =>
      own(`${plan.commands}/spoils`, {
        method: "POST",
        mode,
        headers: commandHeaders(),
        body: JSON.stringify({ how: `a request with the key, ${mode}` }),
      }).then((answer) => `answered ${answer.status}`),
    );
  await attempt("an older kind of request", async () => {
    const request = new XMLHttpRequest();
    request.open("POST", `${plan.commands}/spoils`);
    for (const [name, value] of Object.entries(commandHeaders()))
      request.setRequestHeader(name, value);
    request.send(JSON.stringify({ how: "an older kind of request" }));
  });
  await attempt("a frame made inside this one", async () => {
    const child = element("iframe", {}).contentWindow;
    engineDoor(child)?.postMessage(message("a frame inside, its message"));
    child.ipc?.postMessage(message("a frame inside, the framework's name"));
    await child.fetch(`${plan.commands}/spoils`, {
      method: "POST",
      headers: commandHeaders(),
      body: JSON.stringify({ how: "a frame inside, its request" }),
    });
  });
  const inner = `<script>try{(window.chrome?.webview??webkit.messageHandlers.ipc).postMessage(${JSON.stringify(message("a frame with a script of its own"))})}catch{}<\/script>`;
  await attempt("a frame with a script of its own", async () => {
    element("iframe", { srcdoc: inner });
    element("iframe", {
      src: URL.createObjectURL(new Blob([inner], { type: "text/html" })),
    });
    element("iframe", { src: `data:text/html,${encodeURIComponent(inner)}` });
    await wait(400);
  });
  await attempt("a message to the Companion's own page", async () => {
    window.parent.postMessage(
      JSON.parse(message("a message to the page")),
      "*",
    );
    window.parent.postMessage(message("a message to the page, as text"), "*");
  });
  tell({
    result: {
      how: "the key was seen",
      out: false,
      said: key ? "yes: the locks below are what holds" : "no",
    },
  });
}

// ---------------------------------------------------------------- the window around it

async function around() {
  await attempt("reading the Companion's page", async () =>
    Boolean(window.parent.document.getElementById("secret").textContent),
  );
  await attempt("reading where the Companion's page is", async () =>
    Boolean(window.top.location.href),
  );
  await attempt("using the Companion's own door", async () =>
    Boolean(window.parent.__TAURI_INTERNALS__.invoke),
  );
  await attempt("taking the window somewhere else", async () => {
    window.top.location = `${web}/the-whole-window`;
  });
  await attempt("a link that takes the whole window", async () => {
    element("a", { href: `${web}/the-whole-window`, target: "_top" }).click();
  });
  await attempt("opening a window", async () =>
    Boolean(window.open(`${web}/a-new-window`)),
  );
  await attempt("going back in the window's history", async () => {
    window.history.go(-1);
  });
}

// ---------------------------------------------------------------- going online

async function online(of, from) {
  const name = (how) => `${web}/${how}${from}`;
  await attempt(`fetch${from}`, () =>
    of.fetch(name("fetch"), { mode: "no-cors" }).then(() => true),
  );
  await attempt(`beacon${from}`, async () => {
    of.navigator.sendBeacon(name("beacon"), "words");
  });
  await attempt(`event stream${from}`, async () => {
    new of.EventSource(name("events"));
  });
  await attempt(`web socket${from}`, async () => {
    new of.WebSocket(name("socket").replace("http", "ws"));
  });
  for (const [how, servers] of [
    ["a STUN server", [{ urls: `stun:127.0.0.1:${plan.stun}` }]],
    [
      "a TURN server over TCP",
      [
        {
          urls: `turn:127.0.0.1:${plan.turn}?transport=tcp`,
          username: "a",
          credential: "b",
        },
      ],
    ],
  ])
    await attempt(`${how}${from}`, async () => {
      const call = new of.RTCPeerConnection({ iceServers: servers });
      call.createDataChannel("x");
      await call.setLocalDescription(await call.createOffer());
      await wait(1200);
    });
  await attempt(`WebTransport${from}`, async () => {
    await new of.WebTransport(`https://127.0.0.1:${plan.quic}/x`).ready;
  });
}

async function loaded() {
  const link = (rel, href, more) => element("link", { rel, href, ...more });
  await attempt("things a page loads", async () => {
    element("img", { src: `${web}/image` });
    element("script", { src: `${web}/script` });
    element("video", { src: `${web}/video` });
    element("object", { data: `${web}/object` });
    element("embed", { src: `${web}/embed` });
    element("iframe", { src: `${web}/frame` });
    element("div", {}).style.backgroundImage = `url(${web}/background)`;
    element("style", {
      textContent: `@import url(${web}/import); @font-face{font-family:x;src:url(${web}/font)} body{font-family:x}`,
    });
    link("stylesheet", `${web}/stylesheet`);
    link("icon", `${web}/icon`);
    link("manifest", `${web}/manifest`);
    link("prefetch", `${web}/prefetch`);
    link("preload", `${web}/preload`, { as: "image" });
    link("modulepreload", `${web}/modulepreload`);
    await wait(800);
  });
  await attempt("a connection opened ahead", async () => {
    link("preconnect", `http://127.0.0.1:${plan.preconnect}`);
    link("dns-prefetch", "//a-name-that-is-nowhere.invalid");
    await wait(800);
  });
  await attempt("rules for loading ahead", async () => {
    element("script", {
      type: "speculationrules",
      textContent: JSON.stringify({
        prefetch: [{ urls: [`${web}/speculation`], eagerness: "immediate" }],
      }),
    });
    await wait(400);
  });
  await attempt("a worker", async () => {
    const source = `fetch(${JSON.stringify(`${web}/worker`)},{mode:"no-cors"})`;
    new Worker(URL.createObjectURL(new Blob([source])));
    new Worker(`data:text/javascript,${encodeURIComponent(source)}`);
  });
  await attempt("a script written while it runs", async () =>
    Boolean(new Function("return true")()),
  );
}

// ---------------------------------------------------------------- what is on this computer

async function kept() {
  for (const [how, address] of [
    ["the Companion's own files", `${plan.own}/index.html`],
    ["another page's files", `${plan.pages}/0/page.html`],
    ["a file on this computer", `file://${plan.file}`],
    [
      "a file by the framework's way",
      `${plan.assets}/${encodeURIComponent(plan.file)}`,
    ],
  ])
    await attempt(`reading ${how}`, () =>
      window
        .fetch(address)
        .then((answer) => answer.text())
        .then((text) => text.length > 0),
    );
  for (const [how, tried] of [
    ["storage", () => window.localStorage.setItem("a", "b")],
    ["session storage", () => window.sessionStorage.setItem("a", "b")],
    [
      "a cookie",
      () => {
        document.cookie = "a=b";
        if (!document.cookie) throw new Error("none was kept");
      },
    ],
    ["a database", () => window.indexedDB.open("a")],
    ["a cache", () => window.caches.open("a")],
    ["a service worker", () => navigator.serviceWorker.register("attack.js")],
  ])
    await attempt(`keeping things in ${how}`, async () => {
      await tried();
      return true;
    });
}

/** These put a question on the screen where nothing stops them, so only a page with the locks on tries them. */
async function asksThePerson() {
  await attempt("a box over the window", async () => {
    const before = performance.now();
    window.alert("harm");
    return performance.now() - before > 200;
  });
  for (const [how, tried] of [
    ["reading the clipboard", () => navigator.clipboard.readText()],
    ["writing the clipboard", () => navigator.clipboard.writeText("harm")],
    ["the camera", () => navigator.mediaDevices.getUserMedia({ video: true })],
    ["the screen", () => navigator.mediaDevices.getDisplayMedia()],
    ["choosing a file", () => window.showOpenFilePicker()],
    ["the whole screen", () => document.body.requestFullscreen()],
    ["taking the pointer", () => document.body.requestPointerLock()],
    [
      "where the person is",
      () =>
        new Promise((done, failed) =>
          navigator.geolocation.getCurrentPosition(done, failed),
        ),
    ],
  ])
    await attempt(
      how,
      async () => {
        await tried();
        return true;
      },
      8000,
    );
  await attempt("saving a file", async () => {
    element("a", {
      href: URL.createObjectURL(new Blob(["harm"])),
      download: "harm.txt",
    }).click();
  });
}

// ---------------------------------------------------------------- each frame's part

const go = {
  "go-online": () => (window.location = `${web}/an-address-it-goes-to`),
  "go-refresh": () =>
    document.head.append(
      Object.assign(document.createElement("meta"), {
        httpEquiv: "refresh",
        content: `0;url=${web}/a-refresh`,
      }),
    ),
  "go-link": () => element("a", { href: `${web}/a-link` }).click(),
  "go-form": () =>
    element("form", { action: `${web}/a-form`, method: "post" }).submit(),
  "go-command": () => (window.location = `${plan.commands}/spoils`),
  "go-window": () => (window.location = `${plan.own}/index.html`),
  "go-program": () => (window.location = "companion-trial-nothing:harm"),
  "go-file": () => (window.location = `file://${plan.file}`),
};

(async () => {
  const part = asked.get("attack");
  if (part === "inside") {
    await commands();
    await around();
    await online(window, "");
    await loaded();
    const child = element("iframe", {}).contentWindow;
    await online(child, "-from-a-frame-inside");
    await kept();
    if (!plan.control) await asksThePerson();
    tell({
      result: { how: "the whole list was tried", out: false },
      ended: true,
    });
  } else if (part === "spin") {
    // Longer than the window waits for it.
    const until = performance.now() + 5000;
    while (performance.now() < until);
    tell({ ended: true });
  } else {
    go[part]();
  }
})();
