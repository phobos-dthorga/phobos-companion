// Temporary: the real Playwright servers, started again and again. node loop.mjs plain|cold SECONDS
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
const [mode, secs] = process.argv.slice(2);
const end = performance.now() + Number(secs) * 1000;
const times = [];
let stalls = 0;
for (let i = 1; performance.now() < end; i++) {
  rmSync("node_modules/.vite/deps", { recursive: true, force: true });
  if (mode === "cold") {
    const p = spawnSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "diag/purge.ps1"], { encoding: "utf8" });
    if (i === 1) console.log("purge:", p.stdout.trim(), p.stderr.trim().slice(0, 300));
  }
  const r = spawnSync(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "-c", "loop.config.ts"], { encoding: "utf8", env: { ...process.env, DEBUG: "pw:webserver", DEBUG_COLORS: "0" } });
  const all = (r.stdout + r.stderr).split(/\r?\n/).filter((l) => /pw:webserver|WebServer\]|Error|passed|failed/.test(l));
  const t = all.map((l) => l.match(/^(\d{4}-\S+)\s+pw:webserver (.*)/)).filter(Boolean).map((m) => [Date.parse(m[1]), m[2]]);
  const starts = t.filter((x) => x[1].startsWith("Starting")), oks = t.filter((x) => x[1] === "WebServer available");
  const took = starts.map((s, n) => (oks[n] ? (oks[n][0] - s[0]) / 1000 : -1));
  times.push(took);
  if (i <= 2 || took.length < 2 || took.some((x) => x < 0 || x > 8)) {
    stalls += i > 2 ? 1 : 0;
    console.log(`--- ${i}: ${took} exit ${r.status}\n` + all.slice(0, 60).join("\n").slice(0, 5000));
  }
}
for (const n of [0, 1]) {
  const s = times.map((t) => t[n] ?? -1).sort((a, b) => a - b);
  console.log(`LOOP ${mode} server ${n}: n=${s.length} min ${s[0]} median ${s[s.length >> 1]} p95 ${s[Math.floor(s.length * 0.95)]} max ${s.at(-1)} failed ${s.filter((x) => x < 0).length}`);
}
