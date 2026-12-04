import { mount } from "svelte";
import App from "./App.svelte";
import "./app.css";
import { applyTheme, rememberedTheme, useTheme } from "./lib/theme/runtime";
import { readCodeColours, readThemes } from "./lib/theme/desktopClient";
import { applyColourAmount, keptColourAmount } from "./lib/theme/colourAmount";
import { useCodeColours } from "./lib/code/codeColours";
import houseDthorga from "../themes/house-dthorga.json";
import { loadChat } from "./lib/chat/state.svelte";
import { keepInstalledNew, loadInstalled } from "./lib/plugins/added.svelte";
import { loadJobs } from "./lib/plugins/jobs.svelte";
import { loadPlugins } from "./lib/plugins/state.svelte";

const target = document.getElementById("app");

if (!target) throw new Error("The application root is missing.");

// House D'thorga underneath everything, then the theme in use last time, so the window draws in it at once (0.33.0); the host's
// answer then confirms it, or sets the one it holds.
applyTheme(houseDthorga.colours);
const remembered = rememberedTheme();
if (remembered) applyTheme(remembered);
// How much colour (0.126.0): as last time, or Medium, before the first frame.
applyColourAmount(keptColourAmount());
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
