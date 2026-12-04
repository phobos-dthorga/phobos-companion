import { readFileSync } from "node:fs";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, useInstalledPolicy } from "./host";

export const FRAMES = "http://plugin-page.localhost";
const KINDS: Record<string, string> = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
};
const DOOR: Record<string, string> = {
  "companion.js": "src-tauri/src/plugin_frame_door.js",
  "companion.css": "src-tauri/src/plugin_frame_looks.css",
};

/** Opens the Companion with a plugin's real page files from `folder` behind its real door, under the installed program's policy. */
export async function openWithPluginPage(
  page: Page,
  folder: string,
  answers: Parameters<typeof mockHost>[1],
) {
  await useInstalledPolicy(page);
  await page.route(`${FRAMES}/**`, async (route) => {
    const name = route.request().url().split("/").at(-1) ?? "";
    const own = `${FRAMES}/0123/`;
    let body: Buffer;
    try {
      body = readFileSync(DOOR[name] ?? `${folder}/${name}`);
    } catch {
      return route.fulfill({ status: 404 });
    }
    await route.fulfill({
      body,
      contentType: `${KINDS[name.split(".").at(-1) ?? ""] ?? "application/octet-stream"}; charset=utf-8`,
      headers: {
        "content-security-policy": `default-src 'none'; script-src ${own}; style-src ${own} 'unsafe-inline'; img-src ${own} data: blob:; sandbox allow-scripts`,
      },
    });
  });
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    ...answers,
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "First Sample today",
  );
}
