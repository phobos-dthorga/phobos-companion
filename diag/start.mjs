// Temporary: how long each window server takes to answer, first and later, and what else is busy meanwhile.
import { spawn, execFileSync } from "node:child_process";
import http from "node:http";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LIST =
  "Get-Process | % { \"$($_.Id)|$($_.ProcessName)|$([math]::Round($_.TotalProcessorTime.TotalSeconds,1))|$([math]::Round($_.WorkingSet64/1MB))\" }; $o=Get-CimInstance Win32_OperatingSystem; \"0|FREE_MB|0|$([math]::Round($o.FreePhysicalMemory/1024))\"";
const snap = () => {
  try {
    const out = execFileSync("powershell", ["-NoProfile", "-Command", LIST], {
      encoding: "utf8",
    });
    return new Map(
      out
        .trim()
        .split(/\r?\n/)
        .map((l) => {
          const [i, n, c, m] = l.split("|");
          return [i + n, { n, c: +c || 0, m: +m }];
        }),
    );
  } catch (e) {
    console.log("snap failed", e.message);
    return new Map();
  }
};
const get = (port, path) =>
  new Promise((r) => {
    const q = http.get(
      { host: "127.0.0.1", port, path, headers: { Accept: "*/*" } },
      (s) => {
        s.resume();
        r(s.statusCode);
      },
    );
    q.on("error", () => r(0));
  });
async function one(name, args, port, path) {
  const t0 = performance.now(),
    at = () => ((performance.now() - t0) / 1000).toFixed(2);
  const p = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "pipe"] });
  const notes = [];
  for (const s of [p.stdout, p.stderr])
    s.on("data", (d) => {
      const l = d.toString().replace(/\x1b\[[0-9;]*m/g, "").trim();
      if (l) notes.push(at() + " " + l.split("\n")[0].slice(0, 120));
    });
  let c = 0;
  while (c !== 200 && performance.now() - t0 < 120000) {
    c = await get(port, path);
    if (c !== 200) await wait(50);
  }
  console.log(`START ${name}: ${c} at ${at()} s; ${notes.slice(0, 3).join(" / ")}`);
  if (name.startsWith("kept")) await wait(4000);
  p.kill();
  await wait(500);
}
const vite = "node_modules/vite/bin/vite.js";
const s0 = performance.now();
execFileSync(process.execPath, ["-e", "0"]);
console.log("START bare node:", ((performance.now() - s0) / 1000).toFixed(2));
const a = snap();
const s1 = performance.now();
for (let i = 1; i <= 3; i++) {
  await one("preview " + i, [vite, "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], 4173, "/");
  await one("kept " + i, [vite, "--host", "127.0.0.1", "--port", "4174", "--strictPort"], 4174, "/tests/kept/");
}
const b = snap();
console.log(`BUSY over ${((performance.now() - s1) / 1000).toFixed(0)} s:`);
[...b]
  .map(([k, v]) => ({ ...v, d: v.c - (a.get(k)?.c ?? 0) }))
  .sort((x, y) => y.d - x.d)
  .slice(0, 12)
  .forEach((v) => console.log(`  ${v.n} cpu+${v.d.toFixed(1)}s mem ${v.m}MB`));
console.log("  free MB before/after", a.get("0FREE_MB")?.m, b.get("0FREE_MB")?.m);
