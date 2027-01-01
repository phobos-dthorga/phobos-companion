import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  accountOf,
  forgetAccount,
  known,
  lineOf,
  loadAccount,
  loadLines,
} from "./known.svelte";
import { keptLines, readAccount, readLines } from "./desktopClient";
import type { Account, Line, Lines, Thing } from "./types";

vi.mock("./desktopClient", () => ({
  keptLines: vi.fn(async () => null),
  readLines: vi.fn(),
  readAccount: vi.fn(),
}));

const line = (words: string): Line => ({
  id: "JS1",
  kind: "version-in-game",
  words,
  values: {},
  sure: "exact",
  tone: "good",
});
const lines = (words: string): Lines => ({
  read: "",
  things: [{ changelog: "A.md", version: "1.0.0", line: line(words) }],
  limits: [],
});
const account = (words: string, isLine = true): Account => ({
  read: "",
  statements: [{ ...line(words), source: "", read: "", to: [], line: isLine }],
});
const version: Thing = {
  kind: "versions",
  repository: "r",
  changelog: "A.md",
  version: "1.0.0",
};

beforeEach(() => {
  known.lines = {};
  known.accounts = {};
  known.changed = 0;
  vi.mocked(keptLines).mockResolvedValue(null);
});

describe("a page's lines", () => {
  it("are the last kept at once, then fresh", async () => {
    vi.mocked(keptLines).mockResolvedValue({
      reading: { state: "ready", lines: lines("old") },
      at: "",
      olderKit: false,
      slow: true,
    });
    let answer = (_: { state: "ready"; lines: Lines }) => {};
    vi.mocked(readLines).mockReturnValue(
      new Promise((resolve) => (answer = resolve)),
    );
    const loading = loadLines("g", "versions", "r");
    await vi.waitFor(() => expect(lineOf("g", version)?.words).toBe("old"));
    answer({ state: "ready", lines: lines("fresh") });
    await loading;
    expect(lineOf("g", version)?.words).toBe("fresh");
    expect(lineOf("g", { ...version, version: "2.0.0" })).toBeNull();
  });

  it("stay as they were when a reading fails, and an older answer never lands over a newer", async () => {
    const answers: ((lines: Lines) => void)[] = [];
    vi.mocked(readLines).mockImplementation(
      () =>
        new Promise((resolve) =>
          answers.push((found) => resolve({ state: "ready", lines: found })),
        ),
    );
    const first = loadLines("g", "versions", "r");
    await vi.waitFor(() => expect(answers).toHaveLength(1));
    const second = loadLines("g", "versions", "r");
    await vi.waitFor(() => expect(answers).toHaveLength(2));
    answers[1](lines("newer"));
    answers[0](lines("older"));
    await Promise.all([first, second]);
    expect(lineOf("g", version)?.words).toBe("newer");
    vi.mocked(readLines).mockResolvedValue({
      state: "failed",
      failure: { code: "tool-failed", detail: "" } as never,
    });
    await loadLines("g", "versions", "r");
    expect(lineOf("g", version)?.words).toBe("newer");
  });
});

describe("the account of one thing", () => {
  it("gives the line once it is read, since only it follows the code", async () => {
    vi.mocked(readAccount).mockResolvedValue({
      state: "ready",
      account: account("its code changed"),
    });
    expect(lineOf("g", version, line("the page's"))?.words).toBe("the page's");
    await loadAccount("g", version);
    expect(lineOf("g", version, line("the page's"))?.words).toBe(
      "its code changed",
    );
    vi.mocked(readAccount).mockResolvedValue({
      state: "ready",
      account: account("nothing worth a line", false),
    });
    await loadAccount("g", version);
    expect(lineOf("g", version, line("the page's"))).toBeNull();
  });

  it("stays while it is read again, and beside a failure", async () => {
    vi.mocked(readAccount).mockResolvedValue({
      state: "ready",
      account: account("first"),
    });
    await loadAccount("g", version);
    vi.mocked(readAccount).mockResolvedValue({
      state: "failed",
      failure: { code: "tool-failed", detail: "gone" } as never,
    });
    const again = loadAccount("g", version);
    expect(accountOf("g", version)).toMatchObject({ reading: true });
    await again;
    const held = accountOf("g", version);
    expect(held?.failure).not.toBeNull();
    expect(held?.account?.statements?.[0].words).toBe("first");
  });

  it("is let go after a verdict, and an answer from before it never lands", async () => {
    let answer = (_: { state: "ready"; account: Account }) => {};
    vi.mocked(readAccount).mockReturnValue(
      new Promise((resolve) => (answer = resolve)),
    );
    const loading = loadAccount("g", version);
    forgetAccount("g", version);
    answer({ state: "ready", account: account("before the verdict") });
    await loading;
    expect(accountOf("g", version)).toBeNull();
    expect(known.changed).toBe(1);
  });

  it("is kept for the last forty looked at", async () => {
    vi.mocked(readAccount).mockResolvedValue({
      state: "ready",
      account: account("x"),
    });
    for (let n = 0; n < 45; n++)
      await loadAccount("g", { kind: "rows", repository: "r", id: String(n) });
    expect(Object.keys(known.accounts)).toHaveLength(40);
    expect(
      accountOf("g", { kind: "rows", repository: "r", id: "44" }),
    ).not.toBeNull();
  });
});
