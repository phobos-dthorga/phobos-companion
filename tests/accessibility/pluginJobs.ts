/** A plugin's job as the host tells of it (0.139.0). Invented. */
const now = () => Math.floor(Date.now() / 1000);

export const samplePlan = (change: Record<string, unknown> = {}) => ({
  token: "b".repeat(32),
  plugin: "org.example.weather",
  name: "Weather",
  version: "1.1.0",
  title: "Write down what takes the room",
  does: ["Draw four pictures of rain.", "Write which rain is which."],
  minutes: 30,
  online: true,
  files: [
    { repository: "first-mods", path: "art/rain.png", replaces: false },
    { repository: "first-mods", path: "docs/rain.md", replaces: true },
  ],
  picks: [{ repository: "first-mods", title: "Which rain?" }],
  cost: { most: "1.50", currency: "USD" },
  until: now() + 1800,
  ...change,
});

export const sampleJob = (change: Record<string, unknown> = {}) => ({
  id: "b".repeat(32),
  plugin: "org.example.weather",
  name: "Weather",
  version: "1.1.0",
  title: "Draw the rain",
  how: "done",
  started: now() - 600,
  ended: now() - 60,
  minutes: 30,
  does: ["Draw four pictures of rain.", "Write which rain is which."],
  why: null as string | null,
  files: [
    {
      repository: "first-mods",
      path: "art/rain.png",
      replaced: false,
      put: "c".repeat(64) as string | null,
      left: null as string | null,
    },
    {
      repository: "first-mods",
      path: "docs/rain.md",
      replaced: true,
      put: null,
      left: "it changed since the plan",
    },
  ],
  extra: 1,
  picks: [{ repository: "first-mods", title: "Which rain?" }],
  unpicked: [] as string[],
  cost: { most: "1.50", currency: "USD" },
  spent: "0.80" as string | null,
  said: ["Four pictures of rain."],
  progress: null,
  undo: true,
  ...change,
});
