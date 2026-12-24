import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/accessibility",
  outputDir: "artifacts/playwright",
  reporter: [["line"]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  },
  // Each server is named and its words shown, so a start that fails says which of the two had answered.
  webServer: [
    {
      name: "built pages",
      stdout: "pipe",
      command:
        "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort",
      url: "http://127.0.0.1:4173",
      reuseExistingServer: false,
      timeout: 30_000,
    },
    // The pages kept alive side by side, for the page rules' check (tests/kept); never part of the program.
    {
      name: "kept pages",
      stdout: "pipe",
      command:
        "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4174 --strictPort",
      url: "http://127.0.0.1:4174/tests/kept/",
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
