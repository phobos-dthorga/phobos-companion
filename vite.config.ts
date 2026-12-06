import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The version shown in the window's footer and on About (0.25.0): package.json's, which a test keeps equal to the host's.
const { version } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf-8"),
) as { version: string };

export default defineConfig({
  plugins: [svelte()],
  define: { __COMPANION_VERSION__: JSON.stringify(version) },
  resolve: {
    alias: {
      // Mermaid's optional "elk" layout needs elkjs, which is EPL-2.0 or GPL-3.0 (0.154.0): the Companion carries nothing under
      // a copyleft licence, so a stand-in that refuses in words takes its place and elkjs never enters the build.
      "elkjs/lib/elk.bundled.js": fileURLToPath(
        new URL("./src/lib/diagrams/noElk.ts", import.meta.url),
      ),
    },
  },
  test: {
    exclude: [
      "tests/accessibility/**",
      "node_modules/**",
      "dist/**",
      "external/**",
    ],
  },
  clearScreen: false,
  // The code viewer's highlighter runs in a worker that fetches each grammar on first use (0.76.0), so the worker is built as a
  // module, which can be split into files.
  worker: { format: "es" },
  build: {
    // ECharts is one file of about 560 kB (190 kB compressed), loaded only when a report has a chart, from this PC; Mermaid's
    // core (0.154.0) about 680 kB, loaded only when a page has a diagram.
    chunkSizeWarningLimit: 700,
  },
  server: {
    host: "127.0.0.1",
    port: 1420,
    strictPort: true,
  },
});
