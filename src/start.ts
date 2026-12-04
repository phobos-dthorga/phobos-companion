import { mount } from "svelte";
import App from "./App.svelte";
import { useTheme } from "./lib/theme/runtime";
import { readCodeColours, readThemes } from "./lib/theme/desktopClient";
import { useCodeColours } from "./lib/code/codeColours";
import { loadChat } from "./lib/chat/state.svelte";
import { keepInstalledNew, loadInstalled } from "./lib/plugins/added.svelte";
import { loadJobs } from "./lib/plugins/jobs.svelte";
import { loadPlugins } from "./lib/plugins/state.svelte";

const target = document.getElementById("app");

if (!target) throw new Error("The application root is missing.");

mount(App, { target });
void readThemes().then((answer) => {
  if (answer.state === "ready") useTheme(answer.status.active.colours);
});
// Code colours brought in from a VS Code theme (0.77.0): the theme's own until the host answers.
void readCodeColours().then((answer) => {
  if (answer.state === "ready") useCodeColours(answer.status.active);
});
// Which plugins are on (0.133.0): as last time until the host answers.
void loadPlugins();
// Plugins added from a file (0.134.0): their Guide entries join once the host answers.
void loadInstalled();
// What plugins' jobs did, and any still at work when only the window was loaded again (0.139.0).
void loadJobs();
// The public list of plugins, about once a day while one is installed (0.136.0).
keepInstalledNew();
// Whether the Chat page shows (0.74.0): hidden, or as last time, until the host answers.
void loadChat();
