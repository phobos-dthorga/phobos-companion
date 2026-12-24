// Temporary: a real Rust relink, then the window servers at once, with the disks' own figures beside each start.
import { spawn, spawnSync } from "node:child_process";
import { utimesSync, readFileSync, rmSync } from "node:fs";
const end = performance.now() + Number(process.argv[2]) * 1000;
const cargo = () => spawnSync("cargo", ["test", "--locked", "--", "nothing-has-this-name"], { cwd: "src-tauri", encoding: "utf8" });
let t = performance.now(); let c = cargo(); console.log("first build", ((performance.now() - t) / 1000).toFixed(0), "s exit", c.status);
const all = [];
for (let i = 1; i === 1 || performance.now() < end; i++) {
  if (i > 1) { const n = new Date(); utimesSync("src-tauri/core/src/lib.rs", n, n); utimesSync("src-tauri/src/lib.rs", n, n); }
  t = performance.now(); if (i > 1) c = cargo(); const built = ((performance.now() - t) / 1000).toFixed(0);
  if (i % 2 === 0) spawnSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "diag/purge.ps1"]);
  rmSync("disk.csv", { force: true });
  const p = spawn("typeperf", ["\\LogicalDisk(*)\\Avg. Disk sec/Read", "\\LogicalDisk(*)\\Avg. Disk sec/Write", "\\LogicalDisk(*)\\Current Disk Queue Length", "\\LogicalDisk(*)\\Disk Bytes/sec", "-si", "1", "-f", "CSV", "-o", "disk.csv", "-y"], { stdio: "ignore" });
  const r = spawnSync(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "-c", "loop.config.ts"], { encoding: "utf8", env: { ...process.env, DEBUG: "pw:webserver", DEBUG_COLORS: "0" } });
  p.kill();
  const e = (r.stdout + r.stderr).split(/\r?\n/).map((l) => l.match(/^(\d{4}-\S+)\s+pw:webserver (.*)/)).filter(Boolean).map((m) => [Date.parse(m[1]), m[2]]);
  const s = e.filter((x) => x[1].startsWith("Starting")), o = e.filter((x) => x[1] === "WebServer available");
  const took = s.map((x, n) => (o[n] ? (o[n][0] - x[0]) / 1000 : -1)); all.push(took[0]);
  let worst = "";
  try {
    const [h, ...rows] = readFileSync("disk.csv", "utf8").trim().split(/\r?\n/).map((l) => l.replaceAll('"', "").split(","));
    worst = h.map((n, k) => [n.replace(/^\\\\[^\\]+\\/, ""), Math.max(...rows.map((x) => +x[k] || 0))]).slice(1).filter((x) => /[CD]:/.test(x[0]) && !/_Total/.test(x[0])).map((x) => `${x[0].replace("LogicalDisk", "")}=${x[1].toPrecision(3)}`).join(" ");
  } catch {}
  console.log(`AFTER ${i}${i % 2 ? "" : " purged"}: built ${built} s (exit ${c.status}); servers ${took}; ${worst}`);
}
all.sort((a, b) => a - b); console.log(`SUM n=${all.length} median ${all[all.length >> 1]} max ${all.at(-1)} failed ${all.filter((x) => x < 0).length}`);
