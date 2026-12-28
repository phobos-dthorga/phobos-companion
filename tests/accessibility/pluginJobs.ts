/** A plugin's job as the host tells of it (0.139.0). Invented. */
const now = () => Math.floor(Date.now() / 1000);

/** What a plan would ask AI services for (0.142.0): words of a local model, a picture that goes by two, and a sound. Invented. */
export const sampleRequests = () => [
  {
    id: "names",
    makes: "words",
    instruction: "Answer with one name a line.",
    prompt: "Name four kinds of rain.\n\tShort, please.",
    most_tokens: 200,
    tries: 1,
    service: "Ollama",
    model: "sample-model:8b",
    price: { kind: "free" },
  },
  {
    id: "rain",
    makes: "picture",
    with: "openai/sample-picture",
    prompt: "Rain on a tin roof.",
    width: 1024,
    height: 1024,
    quality: "medium",
    go_by: [
      { repository: "first-mods", path: "art/roof.png" },
      { own: "style.png" },
    ],
    tries: 2,
    service: "OpenAI",
    model: "Sample Picture",
    price: { kind: "most", each: 60_000, measured: false },
  },
  {
    id: "patter",
    makes: "sound",
    with: "elevenlabs/sample-sounds",
    prompt: "Rain patters.",
    seconds: 2.5,
    loop: true,
    tries: 1,
    service: "ElevenLabs",
    model: "Sample Sounds",
    price: { kind: "most", each: 6_250, measured: true },
  },
];

export const sampleAsking = () => ({
  most: 126_250,
  month: 480_000,
  prices_read: "2026-12-04",
});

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
  requests: [] as ReturnType<typeof sampleRequests>,
  asking: null as ReturnType<typeof sampleAsking> | null,
  finishes: false,
  until: now() + 1800,
  ...change,
});

/** What a job made and could not offer (0.233.0). Invented. */
export const sampleUnoffered = (change: Record<string, unknown> = {}) => ({
  repository: "first-mods",
  id: "cloud",
  title: "Which cloud?",
  why: "the place it would go, Textures/Clouds: what is there is a folder, not a plain file",
  tries: [
    { label: "Tall", path: "C:/Sample/plugins/weather/picks/1.png" },
    { label: "Flat", path: "C:/Sample/plugins/weather/picks/2.png" },
  ],
  since: false,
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
  unoffered: [] as Record<string, unknown>[],
  tell: false,
  cost: { most: "1.50", currency: "USD" },
  spent: "0.80" as string | null,
  asked: [] as Record<string, unknown>[],
  answers: null as string | null,
  finish: false,
  said: ["Four pictures of rain."],
  progress: null,
  undo: true,
  ...change,
});
