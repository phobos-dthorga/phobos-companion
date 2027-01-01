import { mount } from "svelte";
import App from "./App.svelte";
import { themeForThisWindow } from "./lib/theme/inUse.svelte";
import { loadChat } from "./lib/chat/state.svelte";
import { keepInstalledNew, loadInstalled } from "./lib/plugins/added.svelte";
import { loadJobs } from "./lib/plugins/jobs.svelte";
import { loadPlugins } from "./lib/plugins/state.svelte";

const target = document.getElementById("app");

if (!target) throw new Error("The application root is missing.");

mount(App, { target });
// The theme in use, then its code colours: the last theme, and the theme's own code colours, until the host answers.
void themeForThisWindow();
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
