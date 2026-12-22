import { mount } from "svelte";
import "../../src/app.css";
import houseDthorga from "../../themes/house-dthorga.json";
import { applyTheme } from "../../src/lib/theme/runtime";
import Kept from "./Kept.svelte";

applyTheme(houseDthorga.colours);
const target = document.getElementById("app");
if (!target) throw new Error("The application root is missing.");
mount(Kept, { target });
