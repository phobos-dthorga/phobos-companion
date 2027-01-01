import "./lib/shell/began";
import "./app.css";
import houseDthorga from "../themes/house-dthorga.json";
import { takeLanguage } from "./lib/i18n/opening";
import { applyColourAmount, keptColourAmount } from "./lib/theme/colourAmount";
import { applyTheme, rememberedTheme } from "./lib/theme/runtime";
import { themeFirst } from "./lib/theme/inUse.svelte";
import { applyTextSize, keptTextSize } from "./lib/theme/textSize";
import { takeUp } from "./lib/unfinished/unfinished.svelte";

// House D'thorga underneath everything, then the theme in use last time, so the window draws in it at once (0.33.0); the host's
// answer then confirms it, or sets the one it holds.
applyTheme(houseDthorga.colours);
const remembered = rememberedTheme();
if (remembered) applyTheme(remembered);
// How much colour (0.126.0): as last time, or Medium, before the first frame.
applyColourAmount(keptColourAmount());
// Text size (0.168.0): as last time, or 100 %, before the first frame.
applyTextSize(keptTextSize());
// Then the language (0.141.0), and only then everything else, so a word or a date written as a page is read is already in it. Beside it,
// where the last window was left and what was half written in it (0.248.0), so the first page drawn is that one; and the theme, where it
// may change as the window opens (0.254.0).
void Promise.all([takeLanguage(), takeUp(), themeFirst()]).then(
  () => import("./start"),
);
