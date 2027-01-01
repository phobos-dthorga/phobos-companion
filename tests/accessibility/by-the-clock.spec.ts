import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, noteMail, sampleHome } from "./host";
import type { Answer } from "./host";

/** Closing the window, and the note by e-mail (0.246.0): the first close, their panels in Settings, and Home's line. */

const NOW = new Date("2026-12-31T06:00:00Z");
const CONTROL_MIN_PX = 44;

const online = (on: boolean): Answer => ({
  result: {
    kinds: [
      {
        id: "gate-lights",
        contacts: "api.github.com",
        loss: "severe",
        on: true,
        chosen: false,
      },
      {
        id: "note-by-mail",
        contacts: "the mail server you chose",
        loss: "small",
        on,
        chosen: on,
      },
    ],
  },
});
const ACCOUNT = {
  provider: "gmail",
  server: "smtp.example.com",
  port: 465,
  login: "sender@example.com",
  from: "sender@example.com",
  to: "reader@example.com",
};
const READY = noteMail({ on: true, account: ACCOUNT, password: true });
const AT = NOW.getTime() / 1000 - 600;

async function start(page: Page, answers: Record<string, Answer> = {}) {
  await page.clock.setFixedTime(NOW);
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    online_status: online(true),
    ...answers,
  });
  await page.goto("/");
}

const goTo = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const tab = (page: Page, name: string) =>
  page.getByRole("tab", { name, exact: true }).click();
/** What a command was last asked with. */
const askedWith = (page: Page, command: string) =>
  page.evaluate(
    (name) =>
      (window as unknown as { askedWith: Record<string, unknown> }).askedWith[
        name
      ],
    command,
  );
const closeTheWindow = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { closeTheWindow: () => void }).closeTheWindow(),
  );

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.html)]),
  ).toEqual([]);
}

/** Pictures for a person to look at, only when asked for: `CLOCK_PICTURES=folder`. */
async function picture(page: Page, name: string) {
  const folder = process.env.CLOCK_PICTURES;
  if (folder)
    await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true });
}

test("the first close asks, a dialog put away leaves the window open, and an answer is sent once", async ({
  page,
}) => {
  await start(page);
  await closeTheWindow(page);
  const dialog = page.getByRole("dialog", {
    name: "Stay by the clock, or close altogether?",
  });
  await expect(dialog).toBeVisible();
  await picture(page, "first-close");
  await audit(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(await askedWith(page, "answer_closing")).toEqual({ stays: null });
  await closeTheWindow(page);
  await dialog.getByRole("button", { name: "Stay by the clock" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await askedWith(page, "answer_closing")).toEqual({ stays: true });
});

test("Settings says what closing does, and whether the program starts when you log in", async ({
  page,
}) => {
  await start(page, {
    choose_closing: { result: { stays: false, withSystem: false } },
    choose_with_system: { result: { stays: false, withSystem: true } },
  });
  await goTo(page, "Settings");
  await tab(page, "Games");
  const closing = page.getByRole("group", {
    name: "When you close the window",
  });
  await expect(
    closing.getByRole("button", { name: "Stay by the clock" }),
  ).toHaveAttribute("aria-pressed", "true");
  await closing.getByRole("button", { name: "Close it altogether" }).click();
  await expect(
    page.getByText("Kept: closing the window ends the Companion."),
  ).toBeVisible();
  const starts = page.getByRole("group", { name: "Start when you log in" });
  await starts.getByRole("button", { name: "On", exact: true }).click();
  await expect(
    page.getByText("Kept: the Companion starts when you log in."),
  ).toBeVisible();
  await picture(page, "closing-panel");
  await audit(page);
});

test("where the program can't start with the system, nothing offers it", async ({
  page,
}) => {
  await start(page, {
    closing_status: { result: { stays: true, withSystem: null } },
  });
  await goTo(page, "Settings");
  await tab(page, "Games");
  await expect(
    page.getByRole("group", { name: "When you close the window" }),
  ).toBeVisible();
  await expect(page.getByText("Start when you log in")).toHaveCount(0);
});

test("a note by e-mail is set up in three steps: who sends, who receives, and a try", async ({
  page,
}) => {
  await start(page, {
    note_mail_status: { result: noteMail({ on: true }) },
    note_mail_set_up: { result: READY },
    note_mail_send_now: {
      result: { ...READY, last: { at: AT, count: 3 } },
    },
    note_mail_remove: { result: noteMail({ on: true }) },
  });
  await goTo(page, "Settings");
  await tab(page, "Going online");
  const panel = page.getByRole("region", {
    name: "A note by e-mail",
    exact: true,
  });
  await expect(panel.getByRole("heading", { level: 3 })).toHaveText([
    /1\. Who sends it\s+Not done yet\./,
    /2\. Who receives it\s+Not done yet\./,
    /3\. Try it\s+Not done yet\./,
    "Quiet hours",
  ]);
  await expect(
    panel.getByRole("button", { name: "Outlook", exact: true }),
  ).toBeDisabled();
  const send = panel.getByRole("button", { name: "Send me one now" });
  await expect(send).toBeDisabled();
  for (const box of await panel.getByRole("textbox").all())
    expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(
      CONTROL_MIN_PX,
    );
  await picture(page, "note-empty");
  await audit(page);

  await panel.getByLabel("Its address").fill(ACCOUNT.from);
  await panel.getByLabel("The password made for this").fill("sample words");
  await panel.getByLabel("The address on your phone").fill(ACCOUNT.to);
  await panel.getByRole("button", { name: "Keep these" }).click();
  await expect(panel.getByText("Kept. Now send one to try it.")).toBeVisible();
  expect(await askedWith(page, "note_mail_set_up")).toMatchObject({
    account: { provider: "gmail", from: ACCOUNT.from, to: ACCOUNT.to },
    password: "sample words",
  });
  await expect(panel.getByLabel("The password made for this")).toHaveValue("");

  await send.click();
  await expect(panel.getByText("Sent. Did it reach your phone")).toBeVisible();
  await expect(panel.getByText(/Last sent .*: 3 things\./)).toBeVisible();
  await picture(page, "note-sent");
  await audit(page);

  await panel
    .getByRole("button", { name: "Remove the account and its password" })
    .click();
  await panel.getByRole("button", { name: "Remove them" }).click();
  await expect(panel.getByText("Removed from this PC.")).toBeVisible();
  await expect(panel.getByLabel("Its address")).toHaveValue("");
});

test("another server is named by hand, and the quiet hours are chosen from whole hours", async ({
  page,
}) => {
  await start(page, {
    note_mail_status: { result: READY },
    note_mail_quiet: { result: READY },
  });
  await goTo(page, "Settings");
  await tab(page, "Going online");
  const panel = page.getByRole("region", {
    name: "A note by e-mail",
    exact: true,
  });
  await panel.getByRole("button", { name: "Another", exact: true }).click();
  await expect(panel.getByLabel("Its mail server")).toBeVisible();
  // What is in the boxes is not kept yet, so nothing is sent with it.
  await expect(
    panel.getByRole("button", { name: "Send me one now" }),
  ).toBeDisabled();
  await expect(panel.getByText("Press Keep these first.")).toBeVisible();
  await audit(page);
  await panel.getByLabel("From", { exact: true }).selectOption("1260");
  await expect
    .poll(() => askedWith(page, "note_mail_quiet"))
    .toEqual({ quiet: { on: true, from: 1260, until: 480 } });
});

test("a note that was refused is said on Home, which leads to its panel", async ({
  page,
}) => {
  const refused = {
    ...READY,
    refused: { at: AT, why: "login" as const, detail: "535 a sample reason" },
  };
  await start(page, { note_mail_status: { result: refused } });
  await expect(page.getByText("The note by e-mail did not go")).toBeVisible();
  await expect(
    page.getByText("The mail server did not accept the name or the password."),
  ).toBeVisible();
  await audit(page);
  await page.getByRole("button", { name: "Open its settings" }).click();
  await expect(page.getByText("535 a sample reason")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "A note by e-mail" }).last(),
  ).toBeInViewport();
});
